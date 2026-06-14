import { createInflateRaw } from "node:zlib";

export const MAX_TEXT_UPLOAD_BYTES = 20 * 1024 * 1024;

export type TextUploadErrorCode =
  | "FILE_REQUIRED"
  | "FILE_INVALID"
  | "EMPTY_TEXT"
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_FILE_TYPE";

export type TextUploadResult =
  | {
      ok: true;
      fileName: string;
      text: string;
      extension: SupportedTextUploadExtension;
    }
  | {
      ok: false;
      code: TextUploadErrorCode;
      message: string;
      status: 400 | 413 | 415;
    };

const DANGEROUS_FILE_EXTENSION_SEGMENTS = new Set([
  "exe",
  "bat",
  "cmd",
  "ps1",
  "sh",
  "js",
  "mjs",
  "cjs",
  "vbs",
  "scr",
  "com",
  "msi"
]);

const ALLOWED_MIME_TYPES = {
  txt: new Set(["text/plain"]),
  md: new Set(["text/markdown", "text/plain"]),
  json: new Set(["application/json"]),
  pdf: new Set(["application/pdf"]),
  epub: new Set(["application/epub+zip"])
} as const;

type SupportedTextUploadExtension = keyof typeof ALLOWED_MIME_TYPES;

function uploadError(
  code: TextUploadErrorCode,
  message: string,
  status: 400 | 413 | 415 = 400
): TextUploadResult {
  return {
    ok: false,
    code,
    message,
    status
  };
}

function hasUnsafeName(value: string) {
  return (
    value.trim().length === 0 ||
    /[\u0000-\u001f\u007f]/.test(value) ||
    /[\\/]/.test(value) ||
    value.includes(":") ||
    value.includes("..")
  );
}

function hasDangerousExtensionSegment(value: string) {
  return value
    .toLowerCase()
    .split(".")
    .slice(1)
    .some((segment) => DANGEROUS_FILE_EXTENSION_SEGMENTS.has(segment));
}

function getExtension(fileName: string) {
  const lastDotIndex = fileName.lastIndexOf(".");

  if (lastDotIndex <= 0 || lastDotIndex === fileName.length - 1) {
    return null;
  }

  return fileName.slice(lastDotIndex + 1).toLowerCase();
}

function isAllowedExtension(value: string | null): value is SupportedTextUploadExtension {
  return value === "txt" || value === "md" || value === "json" || value === "pdf" || value === "epub";
}

function hasBinaryControlCharacters(value: string) {
  return /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
}

function decodeUtf8Bytes(bytes: Uint8Array) {

  if (bytes.includes(0)) {
    return uploadError("FILE_INVALID", "File contains NUL bytes.");
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return uploadError("FILE_INVALID", "File must be valid UTF-8.");
  }
}

function decodePdfLiteral(value: string) {
  return value
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\b/g, "\b")
    .replace(/\\f/g, "\f")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

function extractPdfText(bytes: Uint8Array) {
  const source = Buffer.from(bytes).toString("latin1");
  const matches = source.match(/\((?:\\.|[^\\()])*\)\s*Tj/g) ?? [];
  const text = matches
    .map((match) => match.replace(/\s*Tj$/, "").slice(1, -1))
    .map(decodePdfLiteral)
    .join("\n");

  if (text.trim().length > 0) {
    return text;
  }

  return source.replace(/[^\x09\x0a\x0d\x20-\x7e]+/g, " ");
}

function stripXml(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function isEpubTextEntry(name: string) {
  return /\.(xhtml|html|htm|xml|opf|ncx)$/i.test(name);
}

function isZipLike(bytes: Uint8Array) {
  return bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function inflateRawBounded(compressed: Uint8Array, maxOutputBytes: number): Promise<Uint8Array | TextUploadResult> {
  if (maxOutputBytes <= 0 && compressed.byteLength > 0) {
    return Promise.resolve(
      uploadError("FILE_TOO_LARGE", "EPUB decompressed text exceeds the 20 MB text upload limit.", 413)
    );
  }

  return new Promise((resolve) => {
    const inflater = createInflateRaw();
    const chunks: Buffer[] = [];
    let outputBytes = 0;
    let settled = false;

    const settle = (result: Uint8Array | TextUploadResult) => {
      if (settled) {
        return;
      }

      settled = true;
      resolve(result);
    };

    inflater.on("data", (chunk: Buffer) => {
      outputBytes += chunk.byteLength;

      if (outputBytes > maxOutputBytes) {
        settle(uploadError("FILE_TOO_LARGE", "EPUB decompressed text exceeds the 20 MB text upload limit.", 413));
        inflater.destroy();
        return;
      }

      chunks.push(chunk);
    });

    inflater.on("error", () => {
      settle(uploadError("FILE_INVALID", "EPUB archive contains invalid compressed data."));
    });

    inflater.on("end", () => {
      settle(Buffer.concat(chunks, outputBytes));
    });

    inflater.end(compressed);
  });
}

async function readZipEntries(bytes: Uint8Array) {
  const entries: Array<{ name: string; data: Uint8Array }> = [];
  let offset = 0;
  let decompressedBytes = 0;

  while (offset + 30 <= bytes.length) {
    const view = new DataView(bytes.buffer, bytes.byteOffset + offset, bytes.byteLength - offset);

    if (view.getUint32(0, true) !== 0x04034b50) {
      break;
    }

    const flags = view.getUint16(6, true);
    const method = view.getUint16(8, true);
    const compressedSize = view.getUint32(18, true);
    const fileNameLength = view.getUint16(26, true);
    const extraLength = view.getUint16(28, true);
    const dataOffset = offset + 30 + fileNameLength + extraLength;
    const nextOffset = dataOffset + compressedSize;

    if (flags & 0x08 || dataOffset > bytes.length || nextOffset > bytes.length) {
      return uploadError("FILE_INVALID", "EPUB archive is malformed.");
    }

    const name = new TextDecoder().decode(bytes.slice(offset + 30, offset + 30 + fileNameLength));
    const compressed = bytes.slice(dataOffset, nextOffset);

    if (!isEpubTextEntry(name)) {
      offset = nextOffset;
      continue;
    }

    if (method === 0) {
      decompressedBytes += compressed.byteLength;
      if (decompressedBytes > MAX_TEXT_UPLOAD_BYTES) {
        return uploadError("FILE_TOO_LARGE", "EPUB decompressed text exceeds the 20 MB text upload limit.", 413);
      }

      entries.push({ name, data: compressed });
    } else if (method === 8) {
      const inflated = await inflateRawBounded(compressed, MAX_TEXT_UPLOAD_BYTES - decompressedBytes);
      if (!(inflated instanceof Uint8Array)) {
        return inflated;
      }

      decompressedBytes += inflated.byteLength;
      entries.push({ name, data: inflated });
    }

    offset = nextOffset;
  }

  return entries;
}

async function extractEpubText(bytes: Uint8Array) {
  const entries = await readZipEntries(bytes);

  if (!Array.isArray(entries)) {
    return entries;
  }

  if (entries.length === 0) {
    if (isZipLike(bytes)) {
      return uploadError("FILE_INVALID", "EPUB archive did not contain extractable text entries.");
    }

    const decoded = decodeUtf8Bytes(bytes);
    return typeof decoded === "string" ? decoded : decoded;
  }

  const decoder = new TextDecoder("utf-8", { fatal: false });
  return entries
    .map((entry) => stripXml(decoder.decode(entry.data)))
    .filter(Boolean)
    .join("\n\n");
}

async function extractText(file: File, extension: SupportedTextUploadExtension) {
  const bytes = new Uint8Array(await file.arrayBuffer());

  if (extension === "pdf") {
    return extractPdfText(bytes);
  }

  if (extension === "epub") {
    return await extractEpubText(bytes);
  }

  return decodeUtf8Bytes(bytes);
}

function normalizeExtractedText(text: string, extension: SupportedTextUploadExtension) {
  if (hasBinaryControlCharacters(text)) {
    return uploadError("FILE_INVALID", "File contains binary control characters.");
  }

  if (extension !== "json") {
    return text;
  }

  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return uploadError("FILE_INVALID", "JSON upload must parse successfully.");
  }
}

export async function extractTextUploadFromFormData(formData: FormData): Promise<TextUploadResult> {
  const files = formData.getAll("file");

  if (files.length === 0) {
    return uploadError("FILE_REQUIRED", "A file field is required.");
  }

  if (files.length !== 1 || !(files[0] instanceof File)) {
    return uploadError("FILE_INVALID", "Exactly one file upload is required.");
  }

  const file = files[0];
  const fileName = file.name;

  if (hasUnsafeName(fileName) || hasDangerousExtensionSegment(fileName)) {
    return uploadError("FILE_INVALID", "File name is not allowed.");
  }

  const extension = getExtension(fileName);

  if (!isAllowedExtension(extension)) {
    return uploadError("UNSUPPORTED_FILE_TYPE", "Only TXT, MD, JSON, PDF, and EPUB uploads are supported.", 415);
  }

  const mimeType = file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES[extension].has(mimeType)) {
    return uploadError("FILE_INVALID", "File MIME type does not match its extension.");
  }

  if (file.size > MAX_TEXT_UPLOAD_BYTES) {
    return uploadError("FILE_TOO_LARGE", "File exceeds the 20 MB text upload limit.", 413);
  }

  const decoded = await extractText(file, extension);
  if (typeof decoded !== "string") {
    return decoded;
  }

  const normalized = normalizeExtractedText(decoded, extension);
  if (typeof normalized !== "string") {
    return normalized;
  }

  if (normalized.trim().length === 0) {
    return uploadError("EMPTY_TEXT", "File did not contain extractable text.");
  }

  return {
    ok: true,
    fileName,
    extension,
    text: normalized
  };
}

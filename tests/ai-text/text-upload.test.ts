import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";

import {
  MAX_TEXT_UPLOAD_BYTES,
  extractTextUploadFromFormData
} from "../../src/lib/files/text-upload";

function formWithFile(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return formData;
}

function file(name: string, content: BlobPart, type: string) {
  return new File([content], name, { type });
}

function zipEntry(name: string, method: 0 | 8, payload: Uint8Array) {
  const nameBytes = new TextEncoder().encode(name);
  const header = Buffer.alloc(30);

  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0, 6);
  header.writeUInt16LE(method, 8);
  header.writeUInt32LE(0, 14);
  header.writeUInt32LE(payload.byteLength, 18);
  header.writeUInt32LE(method === 0 ? payload.byteLength : 0, 22);
  header.writeUInt16LE(nameBytes.byteLength, 26);
  header.writeUInt16LE(0, 28);

  const payloadBytes = new Uint8Array(payload);
  return new Blob([header, nameBytes, payloadBytes.buffer]);
}

describe("text upload extraction", () => {
  it("extracts TXT, MD, and normalized JSON text", async () => {
    await expect(
      extractTextUploadFromFormData(formWithFile(file("notes.txt", "Plain notes", "text/plain")))
    ).resolves.toMatchObject({
      ok: true,
      text: "Plain notes",
      fileName: "notes.txt"
    });

    await expect(
      extractTextUploadFromFormData(formWithFile(file("guide.md", "# Guide", "text/markdown")))
    ).resolves.toMatchObject({
      ok: true,
      text: "# Guide",
      fileName: "guide.md"
    });

    const result = await extractTextUploadFromFormData(
      formWithFile(file("deck.json", "{\"topic\":\"Docker\"}", "application/json"))
    );

    expect(result).toMatchObject({
      ok: true,
      text: "{\n  \"topic\": \"Docker\"\n}",
      fileName: "deck.json"
    });
  });

  it("supports PDF and EPUB text extraction", async () => {
    await expect(
      extractTextUploadFromFormData(
        formWithFile(file("book.pdf", "%PDF-1.7\n(Portable deployment notes) Tj", "application/pdf"))
      )
    ).resolves.toMatchObject({
      ok: true,
      extension: "pdf",
      text: expect.stringContaining("Portable deployment notes")
    });

    await expect(
      extractTextUploadFromFormData(
        formWithFile(file("book.epub", "EPUB text fallback for deployment notes", "application/epub+zip"))
      )
    ).resolves.toMatchObject({
      ok: true,
      extension: "epub",
      text: expect.stringContaining("EPUB text fallback")
    });
  });

  it("rejects unsafe filenames and invalid MIME extension pairs", async () => {
    for (const upload of [
      file("../notes.txt", "data", "text/plain"),
      file("folder\\notes.md", "data", "text/markdown"),
      file("notes.exe.txt", "data", "text/plain"),
      file("notes.txt.exe", "data", "application/octet-stream"),
      file("deck.json", "{\"ok\":true}", "text/plain"),
      file("notes.txt", "data", "application/json")
    ]) {
      await expect(extractTextUploadFromFormData(formWithFile(upload))).resolves.toMatchObject({
        ok: false,
        code: "FILE_INVALID"
      });
    }
  });

  it("rejects oversize, invalid UTF-8, NUL bytes, malformed JSON, and empty text", async () => {
    await expect(
      extractTextUploadFromFormData(formWithFile(file("big.txt", new Uint8Array(MAX_TEXT_UPLOAD_BYTES + 1), "text/plain")))
    ).resolves.toMatchObject({
      ok: false,
      code: "FILE_TOO_LARGE",
      status: 413
    });

    await expect(
      extractTextUploadFromFormData(
        formWithFile(file("bad.txt", new Uint8Array([0xc3, 0x28]), "text/plain"))
      )
    ).resolves.toMatchObject({
      ok: false,
      code: "FILE_INVALID"
    });

    await expect(
      extractTextUploadFromFormData(formWithFile(file("nul.txt", "hello\u0000world", "text/plain")))
    ).resolves.toMatchObject({
      ok: false,
      code: "FILE_INVALID"
    });

    await expect(
      extractTextUploadFromFormData(formWithFile(file("broken.json", "{", "application/json")))
    ).resolves.toMatchObject({
      ok: false,
      code: "FILE_INVALID"
    });

    await expect(
      extractTextUploadFromFormData(formWithFile(file("empty.md", "  \n\t", "text/markdown")))
    ).resolves.toMatchObject({
      ok: false,
      code: "EMPTY_TEXT",
      status: 400
    });
  });

  it("rejects compressed EPUB entries that exceed the decompressed text budget", async () => {
    const compressed = deflateRawSync(Buffer.alloc(MAX_TEXT_UPLOAD_BYTES + 1, "a"));
    const upload = file(
      "bomb.epub",
      zipEntry("OPS/chapter.xhtml", 8, compressed),
      "application/epub+zip"
    );

    await expect(extractTextUploadFromFormData(formWithFile(upload))).resolves.toMatchObject({
      ok: false,
      code: "FILE_TOO_LARGE",
      status: 413
    });
  });

  it("rejects EPUB entries with invalid deflate data", async () => {
    const upload = file(
      "broken.epub",
      zipEntry("OPS/chapter.xhtml", 8, new Uint8Array([0x01, 0x02, 0x03, 0x04])),
      "application/epub+zip"
    );

    await expect(extractTextUploadFromFormData(formWithFile(upload))).resolves.toMatchObject({
      ok: false,
      code: "FILE_INVALID",
      status: 400
    });
  });

  it("requires exactly one FormData file field", async () => {
    await expect(extractTextUploadFromFormData(new FormData())).resolves.toMatchObject({
      ok: false,
      code: "FILE_REQUIRED"
    });

    const formData = formWithFile(file("one.txt", "one", "text/plain"));
    formData.append("file", file("two.txt", "two", "text/plain"));

    await expect(extractTextUploadFromFormData(formData)).resolves.toMatchObject({
      ok: false,
      code: "FILE_INVALID"
    });
  });
});

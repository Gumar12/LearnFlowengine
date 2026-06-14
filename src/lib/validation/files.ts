import { z } from "zod";

export const MAX_DECK_IMPORT_FILE_BYTES = 20 * 1024 * 1024;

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

function hasDangerousExtensionSegmentBeforeJson(value: string): boolean {
  const normalizedName = value.toLowerCase();
  if (!normalizedName.endsWith(".json")) {
    return false;
  }

  const nameBeforeJson = normalizedName.slice(0, -".json".length);
  return nameBeforeJson
    .split(".")
    .slice(1)
    .some((segment) => DANGEROUS_FILE_EXTENSION_SEGMENTS.has(segment));
}

const deckImportFileNameSchema = z
  .string()
  .refine((value) => value.trim().length > 0, {
    message: "file name is required"
  })
  .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
    message: "file name contains control characters"
  })
  .refine((value) => !/[\\/]/.test(value), {
    message: "file name must be a basename"
  })
  .refine((value) => !value.includes(":") && !value.includes(".."), {
    message: "file name must not contain path traversal"
  })
  .refine((value) => value.length > ".json".length && value.endsWith(".json"), {
    message: "file name must end with .json"
  })
  .refine((value) => !hasDangerousExtensionSegmentBeforeJson(value), {
    message: "file name must not contain executable extension segments"
  });

export const deckImportFileMetadataSchema = z
  .object({
    name: deckImportFileNameSchema,
    size: z.number().finite().int().min(1).max(MAX_DECK_IMPORT_FILE_BYTES),
    type: z.literal("application/json")
  })
  .strict();

export type DeckImportFileMetadata = z.infer<typeof deckImportFileMetadataSchema>;

export function validateDeckImportFileMetadata(input: unknown): DeckImportFileMetadata {
  return deckImportFileMetadataSchema.parse(input);
}

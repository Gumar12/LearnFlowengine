import { describe, expect, it } from "vitest";

import {
  MAX_DECK_IMPORT_FILE_BYTES,
  deckImportFileMetadataSchema,
  validateDeckImportFileMetadata
} from "../../src/lib/validation/files";

const validMetadata = {
  name: "deck.json",
  size: 1024,
  type: "application/json"
};

describe("deck import file metadata validation", () => {
  it("accepts valid JSON metadata at normal and max size", () => {
    expect(validateDeckImportFileMetadata(validMetadata)).toEqual(validMetadata);

    expect(
      deckImportFileMetadataSchema.safeParse({
        ...validMetadata,
        size: MAX_DECK_IMPORT_FILE_BYTES
      }).success
    ).toBe(true);
  });

  it("rejects metadata over the 20 MB import limit", () => {
    expect(
      deckImportFileMetadataSchema.safeParse({
        ...validMetadata,
        size: MAX_DECK_IMPORT_FILE_BYTES + 1
      }).success
    ).toBe(false);
  });

  it("rejects unsupported MIME types and extensions", () => {
    for (const metadata of [
      { ...validMetadata, type: "text/plain" },
      { ...validMetadata, type: "" },
      { ...validMetadata, type: undefined },
      { ...validMetadata, name: "deck.txt" },
      { ...validMetadata, name: "deck" }
    ]) {
      expect(deckImportFileMetadataSchema.safeParse(metadata).success).toBe(false);
    }
  });

  it("rejects empty names and zero-size or non-finite sizes", () => {
    for (const metadata of [
      { ...validMetadata, name: "" },
      { ...validMetadata, name: "   " },
      { ...validMetadata, size: 0 },
      { ...validMetadata, size: -1 },
      { ...validMetadata, size: 1.5 },
      { ...validMetadata, size: Number.NaN },
      { ...validMetadata, size: Number.POSITIVE_INFINITY },
      { ...validMetadata, size: Number.NEGATIVE_INFINITY }
    ]) {
      expect(deckImportFileMetadataSchema.safeParse(metadata).success).toBe(false);
    }
  });

  it("rejects path traversal, separators, control chars, and json executable extensions", () => {
    for (const name of [
      "../deck.json",
      "..\\deck.json",
      "folder/deck.json",
      "folder\\deck.json",
      "C:\\deck.json",
      "deck\u0000.json",
      "deck\u001f.json",
      "deck.json.exe",
      "deck.exe.json",
      "deck.bat.json",
      "deck.cmd.json",
      "deck.ps1.json",
      "deck.ExE.json"
    ]) {
      expect(deckImportFileMetadataSchema.safeParse({ ...validMetadata, name }).success).toBe(false);
    }
  });
});

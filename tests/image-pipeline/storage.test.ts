import { beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn().mockResolvedValue({});

vi.mock("server-only", () => ({}));
vi.mock("@aws-sdk/client-s3", () => ({
  PutObjectCommand: vi.fn().mockImplementation((input) => ({ input })),
  S3Client: vi.fn().mockImplementation(() => ({ send }))
}));
vi.mock("../../src/lib/env", () => ({
  env: {
    STORAGE_ENDPOINT: "https://storage.example",
    STORAGE_ACCESS_KEY_ID: "access-key",
    STORAGE_SECRET_ACCESS_KEY: "secret-key",
    STORAGE_BUCKET: "images"
  }
}));

function imageResponse(body: BodyInit, init: ResponseInit = {}) {
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "image/png",
      ...init.headers
    },
    ...init
  });
}

describe("image storage downloads", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    send.mockResolvedValue({});
  });

  it.each([
    "https://localhost/image.png",
    "https://127.0.0.1/image.png",
    "https://10.0.0.5/image.png",
    "https://example.com/image.png"
  ])("rejects non-Fal provider image URL %s before fetching", async (url) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { uploadProviderImage } = await import("../../src/lib/storage/images");

    await expect(uploadProviderImage("card-1", { url, contentType: "image/png" })).rejects.toThrow(
      "Provider image URL is not allowed."
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("uses manual redirects and rejects redirected provider downloads", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: {
          location: "https://localhost/internal.png"
        }
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const { uploadProviderImage } = await import("../../src/lib/storage/images");

    await expect(
      uploadProviderImage("card-1", { url: "https://fal.media/files/card-1.png", contentType: "image/png" })
    ).rejects.toThrow("Provider image redirects are not allowed.");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://fal.media/files/card-1.png",
      expect.objectContaining({ redirect: "manual" })
    );
    expect(send).not.toHaveBeenCalled();
  });

  it("streams provider image downloads and rejects once the byte limit is exceeded", async () => {
    let reads = 0;
    const chunk = new Uint8Array(1024 * 1024);
    const response = {
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "image/png" }),
      body: {
        getReader: () => ({
          read: async () => {
            reads += 1;
            return { done: false, value: chunk };
          },
          releaseLock: vi.fn()
        })
      },
      arrayBuffer: vi.fn().mockRejectedValue(new Error("arrayBuffer should not be used"))
    } as unknown as Response;
    const fetchMock = vi.fn().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetchMock);

    const { uploadProviderImage } = await import("../../src/lib/storage/images");

    await expect(
      uploadProviderImage("card-1", { url: "https://media.fal.media/files/card-1.png", contentType: "image/png" })
    ).rejects.toThrow("Provider image is too large.");
    expect(response.arrayBuffer).not.toHaveBeenCalled();
    expect(reads).toBe(11);
    expect(send).not.toHaveBeenCalled();
  });

  it("uploads allowed Fal media images to permanent storage", async () => {
    const fetchMock = vi.fn().mockResolvedValue(imageResponse(new Uint8Array([1, 2, 3])));
    vi.stubGlobal("fetch", fetchMock);

    const { uploadProviderImage } = await import("../../src/lib/storage/images");
    const result = await uploadProviderImage("card-1", {
      url: "https://fal.media/files/card-1.png",
      contentType: "image/png"
    });

    expect(result).toBe("https://storage.example/images/card-images/card-1.png");
    expect(send).toHaveBeenCalledTimes(1);
  });
});

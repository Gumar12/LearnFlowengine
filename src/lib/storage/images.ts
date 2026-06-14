import "server-only";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import { env } from "../env";

const DOWNLOAD_TIMEOUT_MS = 30_000;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const ALLOWED_PROVIDER_HOST = "fal.media";

export class ImageStorageError extends Error {
  constructor(message = "Image storage upload failed.") {
    super(message);
    this.name = "ImageStorageError";
  }
}

type ProviderImage = {
  url: string;
  contentType?: string;
};

function requireStorageConfig() {
  const {
    STORAGE_ENDPOINT,
    STORAGE_ACCESS_KEY_ID,
    STORAGE_SECRET_ACCESS_KEY,
    STORAGE_BUCKET
  } = env;

  if (!STORAGE_ENDPOINT || !STORAGE_ACCESS_KEY_ID || !STORAGE_SECRET_ACCESS_KEY || !STORAGE_BUCKET) {
    throw new ImageStorageError("Image storage is not configured.");
  }

  return {
    endpoint: STORAGE_ENDPOINT,
    accessKeyId: STORAGE_ACCESS_KEY_ID,
    secretAccessKey: STORAGE_SECRET_ACCESS_KEY,
    bucket: STORAGE_BUCKET
  };
}

function isAllowedProviderUrl(url: string) {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  return (
    parsed.protocol === "https:" &&
    (parsed.hostname === ALLOWED_PROVIDER_HOST || parsed.hostname.endsWith(`.${ALLOWED_PROVIDER_HOST}`))
  );
}

function assertAllowedProviderUrl(url: string) {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    throw new ImageStorageError("Provider image URL is invalid.");
  }

  if (parsed.protocol !== "https:") {
    throw new ImageStorageError("Provider image URL must use HTTPS.");
  }

  if (!isAllowedProviderUrl(url)) {
    throw new ImageStorageError("Provider image URL is not allowed.");
  }
}

async function readImageBody(response: Response, controller: AbortController) {
  if (!response.body) {
    throw new ImageStorageError("Provider image download failed.");
  }

  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      if (!value) {
        continue;
      }

      totalBytes += value.byteLength;
      if (totalBytes > MAX_IMAGE_BYTES) {
        controller.abort();
        throw new ImageStorageError("Provider image is too large.");
      }

      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }

  if (totalBytes === 0) {
    throw new ImageStorageError("Provider image size is invalid.");
  }

  return Buffer.concat(chunks, totalBytes);
}

function assertFinalProviderUrl(response: Response) {
  if (response.url && !isAllowedProviderUrl(response.url)) {
    throw new ImageStorageError("Provider image URL is not allowed.");
  }
}

async function fetchImage(url: string) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal, redirect: "manual" });
    assertFinalProviderUrl(response);

    if (response.status >= 300 && response.status < 400) {
      throw new ImageStorageError("Provider image redirects are not allowed.");
    }

    if (!response.ok) {
      throw new ImageStorageError("Provider image download failed.");
    }

    const contentType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (!contentType || !ALLOWED_IMAGE_TYPES.has(contentType)) {
      throw new ImageStorageError("Provider image content type is not supported.");
    }

    const contentLength = Number(response.headers.get("content-length") ?? "0");
    if (contentLength > MAX_IMAGE_BYTES) {
      throw new ImageStorageError("Provider image is too large.");
    }

    const body = await readImageBody(response, controller);

    return { body, contentType };
  } catch (error) {
    if (error instanceof ImageStorageError) {
      throw error;
    }

    throw new ImageStorageError("Provider image download failed.");
  } finally {
    clearTimeout(timeoutId);
  }
}

function buildObjectKey(cardId: string, contentType: string) {
  const extension = contentType === "image/jpeg" ? "jpg" : contentType.split("/")[1] ?? "png";
  return `card-images/${cardId}.${extension}`;
}

function buildPermanentUrl(endpoint: string, bucket: string, key: string) {
  return `${endpoint.replace(/\/+$/, "")}/${bucket}/${key}`;
}

export async function uploadProviderImage(cardId: string, image: ProviderImage) {
  assertAllowedProviderUrl(image.url);

  const config = requireStorageConfig();
  const downloaded = await fetchImage(image.url);
  const key = buildObjectKey(cardId, downloaded.contentType);
  const client = new S3Client({
    endpoint: config.endpoint,
    region: "auto",
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey
    }
  });

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: downloaded.body,
        ContentType: downloaded.contentType
      })
    );
  } catch {
    throw new ImageStorageError();
  }

  return buildPermanentUrl(config.endpoint, config.bucket, key);
}

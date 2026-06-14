#!/usr/bin/env node

import { fileURLToPath } from "node:url";
import path from "node:path";

import { createJiti } from "jiti";

function isExpectedStartupError(error) {
  return error instanceof Error && error.message === "REDIS_URL is required to start the image worker.";
}

function redactSecrets(text) {
  return text
    .replace(/(redis:\/\/[^:\s]+:)[^@\s]+(@)/gi, "$1<redacted>$2")
    .replace(/([?&](?:api[_-]?key|token|secret|password|access[_-]?token)=)[^&\s]+/gi, "$1<redacted>")
    .replace(
      /((?:REDIS_URL|DATABASE_URL|OPENAI_API_KEY|FAL_KEY|TOKEN|SECRET|PASSWORD)\s*[:=]\s*)[^\s]+/gi,
      "$1<redacted>"
    );
}

function formatUnexpectedStartupError(error) {
  if (error instanceof Error) {
    return redactSecrets(error.stack ?? `${error.name}: ${error.message}`);
  }

  return redactSecrets(String(error));
}

function formatRuntimeWorkerError(error) {
  if (error instanceof Error) {
    return redactSecrets(`${error.name}: ${error.message}`);
  }

  return redactSecrets(String(error));
}

async function shutdown(worker, signal) {
  console.log(`Image worker received ${signal}; closing.`);
  await worker.close();
  process.exit(0);
}

async function startImageWorker() {
  const serverOnlyPath = fileURLToPath(import.meta.resolve("server-only"));
  const serverOnlyEmpty = path.join(path.dirname(serverOnlyPath), "empty.js");
  const jiti = createJiti(import.meta.url, {
    alias: {
      "server-only": serverOnlyEmpty
    }
  });

  const { createImageWorker, IMAGE_QUEUE_NAME } = jiti("./worker.ts");
  const worker = createImageWorker();

  console.log(`Image worker started for queue "${IMAGE_QUEUE_NAME}".`);

  worker.on("completed", (job) => {
    console.log(`Image job ${job.id ?? job.name} completed.`);
  });

  worker.on("failed", (job, error) => {
    console.error(
      `Image job ${job?.id ?? job?.name ?? "unknown"} failed: ${formatRuntimeWorkerError(error)}`
    );
  });

  worker.on("error", (error) => {
    console.error(`Image worker error: ${formatRuntimeWorkerError(error)}`);
  });

  process.once("SIGINT", () => {
    void shutdown(worker, "SIGINT");
  });

  process.once("SIGTERM", () => {
    void shutdown(worker, "SIGTERM");
  });
}

startImageWorker().catch((error) => {
  process.exitCode = 1;

  if (isExpectedStartupError(error)) {
    console.error(`Image worker failed to start: ${error.message}`);
    return;
  }

  console.error("Image worker failed to start unexpectedly:");
  console.error(formatUnexpectedStartupError(error));
});

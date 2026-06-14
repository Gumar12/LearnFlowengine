import { readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

const workerEntrypointPath = path.join(process.cwd(), "src/lib/ai/images/run-worker.mjs");
const packageJsonPath = path.join(process.cwd(), "package.json");

describe("image worker entrypoint", () => {
  it("exposes a package script that starts the checked-in image worker entrypoint", async () => {
    const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8")) as {
      dependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };

    expect(packageJson.scripts?.["worker:images"]).toBeDefined();
    expect(packageJson.scripts?.["worker:images"]).toContain("src/lib/ai/images/run-worker.mjs");
  });

  it("declares jiti as a direct runtime dependency for the worker entrypoint", async () => {
    const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8")) as {
      dependencies?: Record<string, string>;
    };

    expect(packageJson.dependencies?.jiti).toEqual(expect.any(String));
  });

  it("starts the BullMQ image worker factory for the shared image queue", async () => {
    const entrypoint = await readFile(workerEntrypointPath, "utf8");

    expect(entrypoint).toContain("createImageWorker");
    expect(entrypoint).toContain("IMAGE_QUEUE_NAME");
    expect(entrypoint).toContain("createImageWorker()");
  });

  it("handles expected startup configuration errors without an uncaught stack trace", async () => {
    const entrypoint = await readFile(workerEntrypointPath, "utf8");

    expect(entrypoint).toContain("isExpectedStartupError");
    expect(entrypoint).toContain("startImageWorker().catch");
    expect(entrypoint).toContain("process.exitCode = 1");
    expect(entrypoint).toContain("Image worker failed to start:");
  });

  it("redacts runtime worker failures before logging them", async () => {
    const entrypoint = await readFile(workerEntrypointPath, "utf8");

    expect(entrypoint).toContain("formatRuntimeWorkerError");
    expect(entrypoint).toContain("formatRuntimeWorkerError(error)");
    expect(entrypoint).toContain("<redacted>");
    expect(entrypoint).not.toContain('failed:`, error');
    expect(entrypoint).not.toContain('"Image worker error:", error');
  });
});

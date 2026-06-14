import { beforeEach, describe, expect, it, vi } from "vitest";

describe("image job queue", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("uses the no-Redis local fallback and deduplicates card ids", async () => {
    const processImageJob = vi.fn().mockResolvedValue({ status: "READY" });

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/env", () => ({ env: {} }));
    vi.doMock("../../src/lib/ai/images/jobs", () => ({ processImageJob }));

    const { enqueueImageJobs } = await import("../../src/lib/ai/images/queue");
    const result = await enqueueImageJobs(["card-1", "card-1", "card-2"], "user-1");

    expect(result).toEqual({ queued: 2, mode: "local" });
    await vi.waitFor(() => expect(processImageJob).toHaveBeenCalledTimes(2));
    expect(processImageJob).toHaveBeenCalledWith("card-1", "user-1");
    expect(processImageJob).toHaveBeenCalledWith("card-2", "user-1");
  });

  it("uses BullMQ job ids when REDIS_URL exists", async () => {
    const add = vi.fn().mockResolvedValue(undefined);
    const Queue = vi.fn().mockImplementation(() => ({ add }));

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/env", () => ({ env: { REDIS_URL: "redis://localhost:6379" } }));
    vi.doMock("bullmq", () => ({ Queue }));

    const { enqueueImageJobs } = await import("../../src/lib/ai/images/queue");
    const result = await enqueueImageJobs(["card-1", "card-1", "card-2"], "user-1");

    expect(result).toEqual({ queued: 2, mode: "bullmq" });
    expect(Queue).toHaveBeenCalledWith("learnflow-images", {
      connection: { url: "redis://localhost:6379" }
    });
    expect(add).toHaveBeenNthCalledWith(
      1,
      "generate-card-image",
      { cardId: "card-1", userId: "user-1" },
      expect.objectContaining({ jobId: "image:card-1" })
    );
    expect(add).toHaveBeenNthCalledWith(
      2,
      "generate-card-image",
      { cardId: "card-2", userId: "user-1" },
      expect.objectContaining({ jobId: "image:card-2" })
    );
  });

  it("wires a BullMQ worker processor to process image jobs without requiring Redis in tests", async () => {
    let processor: ((job: { data: { cardId: string; userId: string } }) => Promise<unknown>) | undefined;
    const Worker = vi.fn().mockImplementation((queueName, workerProcessor, options) => {
      processor = workerProcessor;
      return { queueName, options };
    });
    const processImageJob = vi.fn().mockResolvedValue({ status: "READY" });

    vi.doMock("server-only", () => ({}));
    vi.doMock("../../src/lib/env", () => ({ env: { REDIS_URL: "redis://localhost:6379" } }));
    vi.doMock("bullmq", () => ({ Worker }));
    vi.doMock("../../src/lib/ai/images/jobs", () => ({ processImageJob }));

    const { createImageWorker } = await import("../../src/lib/ai/images/worker");
    const worker = createImageWorker();

    expect(worker).toEqual({
      queueName: "learnflow-images",
      options: { connection: { url: "redis://localhost:6379" } }
    });
    expect(Worker).toHaveBeenCalledWith(
      "learnflow-images",
      expect.any(Function),
      { connection: { url: "redis://localhost:6379" } }
    );

    await expect(processor?.({ data: { cardId: "card-1", userId: "user-1" } })).resolves.toEqual({
      status: "READY"
    });
    expect(processImageJob).toHaveBeenCalledWith("card-1", "user-1");
  });
});

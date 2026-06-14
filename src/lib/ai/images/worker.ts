import "server-only";

import { Worker } from "bullmq";

import { env } from "../../env";
import { processImageJob } from "./jobs";

export const IMAGE_QUEUE_NAME = "learnflow-images";

type ImageWorkerJob = {
  data: {
    cardId: string;
    userId: string;
  };
};

export function createImageWorker() {
  if (!env.REDIS_URL) {
    throw new Error("REDIS_URL is required to start the image worker.");
  }

  return new Worker(
    IMAGE_QUEUE_NAME,
    async (job: ImageWorkerJob) => processImageJob(job.data.cardId, job.data.userId),
    {
      connection: { url: env.REDIS_URL }
    }
  );
}

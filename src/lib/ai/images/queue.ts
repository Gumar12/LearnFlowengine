import "server-only";

import { Queue } from "bullmq";

import { env } from "../../env";
import { processImageJob } from "./jobs";

const QUEUE_NAME = "learnflow-images";
const JOB_NAME = "generate-card-image";
const LOCAL_CONCURRENCY = 2;

type QueueMode = "bullmq" | "local";

type EnqueueResult = {
  queued: number;
  mode: QueueMode;
};

type LocalJob = {
  cardId: string;
  userId: string;
};

const localJobs: LocalJob[] = [];
const localJobIds = new Set<string>();
let activeLocalJobs = 0;
let imageQueue: Queue | null = null;

function uniqueCardIds(cardIds: string[]) {
  return [...new Set(cardIds.filter((cardId) => cardId.trim().length > 0))];
}

function getBullQueue() {
  if (!imageQueue) {
    imageQueue = new Queue(QUEUE_NAME, {
      connection: { url: env.REDIS_URL }
    });
  }

  return imageQueue;
}

function runLocalQueue() {
  while (activeLocalJobs < LOCAL_CONCURRENCY && localJobs.length > 0) {
    const job = localJobs.shift();
    if (!job) {
      return;
    }

    const jobId = `${job.userId}:${job.cardId}`;
    activeLocalJobs += 1;
    void processImageJob(job.cardId, job.userId)
      .catch(() => undefined)
      .finally(() => {
        activeLocalJobs -= 1;
        localJobIds.delete(jobId);
        runLocalQueue();
      });
  }
}

async function enqueueLocal(cardIds: string[], userId: string): Promise<EnqueueResult> {
  let queued = 0;

  for (const cardId of cardIds) {
    const jobId = `${userId}:${cardId}`;
    if (localJobIds.has(jobId)) {
      continue;
    }

    localJobIds.add(jobId);
    localJobs.push({ cardId, userId });
    queued += 1;
  }

  runLocalQueue();

  return { queued, mode: "local" };
}

async function enqueueBullMq(cardIds: string[], userId: string): Promise<EnqueueResult> {
  const queue = getBullQueue();

  await Promise.all(
    cardIds.map((cardId) =>
      queue.add(
        JOB_NAME,
        { cardId, userId },
        {
          jobId: `image:${cardId}`,
          attempts: 1,
          removeOnComplete: true,
          removeOnFail: 100
        }
      )
    )
  );

  return { queued: cardIds.length, mode: "bullmq" };
}

export async function enqueueImageJobs(cardIds: string[], userId: string): Promise<EnqueueResult> {
  const dedupedCardIds = uniqueCardIds(cardIds);

  if (dedupedCardIds.length === 0) {
    return { queued: 0, mode: env.REDIS_URL ? "bullmq" : "local" };
  }

  if (env.REDIS_URL) {
    return enqueueBullMq(dedupedCardIds, userId);
  }

  return enqueueLocal(dedupedCardIds, userId);
}

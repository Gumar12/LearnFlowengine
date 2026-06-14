import "server-only";

import { callDeepSeekJson, type DeepSeekJsonPrompt } from "./deepseek";
import { buildProfilePrompt } from "./prompts";
import { AIInvalidJsonError, learningProfileSchema, type LearningProfile } from "./schemas";

export const PROFILE_SOURCE_CHAR_LIMIT = 5000;

type ProfileDependencies = {
  callDeepSeekJson?: (prompt: DeepSeekJsonPrompt) => Promise<unknown>;
};

export async function createLearningProfile(
  sourceText: string,
  dependencies: ProfileDependencies = {}
): Promise<LearningProfile> {
  const prompt = buildProfilePrompt(sourceText.slice(0, PROFILE_SOURCE_CHAR_LIMIT));
  const rawProfile = await (dependencies.callDeepSeekJson ?? callDeepSeekJson)(prompt);
  const parsedProfile = learningProfileSchema.safeParse(rawProfile);

  if (!parsedProfile.success) {
    throw new AIInvalidJsonError("AI response did not match the learning profile schema.");
  }

  return parsedProfile.data;
}

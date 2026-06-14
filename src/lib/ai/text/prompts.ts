import type { GenerateDeckRouteRequest, LearningProfile } from "./schemas";

export function buildProfilePrompt(sourceText: string) {
  return {
    system:
      "You are an expert learning designer. Return only strict JSON describing the learner profile. Do not include markdown.",
    user: JSON.stringify({
      task: "Analyze this source text and produce a learning profile.",
      outputShape: {
        topic: "string",
        level: "beginner | intermediate | advanced",
        expert_prompt: "string"
      },
      sourceText
    }),
    temperature: 0.1,
    maxTokens: 1200
  };
}

export function buildGenerateDeckPrompt(input: GenerateDeckRouteRequest & { profile: LearningProfile }) {
  return {
    system:
      "You are an expert instructional designer for developer training. Return only strict JSON for a 10-card deck using the supported card schemas.",
    user: JSON.stringify({
      task: "Generate one polished LearnFlow deck.",
      constraints: [
        "Return exactly 10 cards.",
        "Use at least 3 different card types.",
        "Use only FLASHCARD, QUIZ, TERMINAL_PUZZLE, FILL_BLANKS, and SPOT_FLAW.",
        "Use canonical UI-safe content fields only.",
        "Do not use legacy regex-powered answer matcher fields, HTML, scripts, or executable answer validators.",
        "Every card must include a non-empty image_prompt for image generation."
      ],
      outputShape: {
        title: "string",
        description: "string",
        cards: [
          {
            type: "FLASHCARD | QUIZ | TERMINAL_PUZZLE | FILL_BLANKS | SPOT_FLAW",
            title: "string",
            content: "card-type-specific strict object",
            image_prompt: "string"
          }
        ]
      },
      source: input.source,
      profile: input.profile,
      expert_prompt: input.profile.expert_prompt
    }),
    temperature: 0.2,
    maxTokens: 6000
  };
}

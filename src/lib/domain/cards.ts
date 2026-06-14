import type { CardType as PrismaCardType, ImageStatus as PrismaImageStatus } from "@prisma/client";

export const CARD_TYPES = [
  "FLASHCARD",
  "QUIZ",
  "TERMINAL_PUZZLE",
  "FILL_BLANKS",
  "SPOT_FLAW"
] as const;

export type CardType = (typeof CARD_TYPES)[number];

export const IMAGE_STATUSES = ["PENDING", "GENERATING", "READY", "FAILED"] as const;

export type ImageStatus = (typeof IMAGE_STATUSES)[number];

export type FlashcardContent = {
  question: string;
  answer: string;
};

export type QuizContent = {
  question: string;
  options: [string, string, ...string[]];
  correctIndex: number;
  explanation: string;
};

export type TerminalPuzzleContent = {
  instruction: string;
  puzzleBlocks: [string, ...string[]];
  acceptedCommands?: string[];
};

export type FillBlanksContent = {
  codeTemplate: string;
  answers: Record<string, string>;
  explanation: string;
};

export type SpotFlawContent = {
  codeLines: [string, ...string[]];
  flawedLineIndex: number;
  vulnerabilityName: string;
  explanation: string;
};

export type CardContentByType = {
  FLASHCARD: FlashcardContent;
  QUIZ: QuizContent;
  TERMINAL_PUZZLE: TerminalPuzzleContent;
  FILL_BLANKS: FillBlanksContent;
  SPOT_FLAW: SpotFlawContent;
};

export type CardContent = CardContentByType[CardType];

export type GeneratedCard = {
  type: CardType;
  title: string;
  content: CardContent;
  image_prompt?: string;
};

export type GeneratedDeck = {
  cards: GeneratedCard[];
};

export const toPrismaCardType = (type: CardType): PrismaCardType => type as PrismaCardType;

export const fromPrismaCardType = (type: PrismaCardType): CardType => type as CardType;

export const toPrismaImageStatus = (status: ImageStatus): PrismaImageStatus => status as PrismaImageStatus;

export const fromPrismaImageStatus = (status: PrismaImageStatus): ImageStatus => status as ImageStatus;

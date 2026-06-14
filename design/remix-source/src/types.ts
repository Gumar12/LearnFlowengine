export type CardType = "FLASHCARD" | "QUIZ" | "TERMINAL_PUZZLE" | "FILL_BLANKS" | "SPOT_FLAW";

export interface BaseCard {
  id: string;
  type: CardType;
  imageUrl?: string | null;
  imageStatus: "PENDING" | "GENERATING" | "READY" | "FAILED";
  imagePrompt: string;
  repetitions: number; // SM-2 parameter
  interval: number;    // SM-2 parameter (in days)
  easeFactor: number;  // SM-2 parameter (starting at 2.5)
  nextReviewDate: string; // ISO string
}

export interface FlashcardContent {
  question: string;
  answer: string;
}

export interface QuizContent {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface TerminalPuzzleContent {
  instruction: string;
  puzzle_blocks: string[];
  correct_regex: string;
}

export interface FillBlanksContent {
  code_template: string; // contains placeholders like [ 1 ], [ 2 ]
  answers: Record<string, string>; // e.g. { "1": "npm install", "2": "3000" }
  explanation: string;
}

export interface SpotFlawContent {
  code_lines: string[];
  flawed_line_index: number;
  vulnerability_name: string;
  explanation: string;
}

export interface Flashcard extends BaseCard {
  type: "FLASHCARD";
  content: FlashcardContent;
}

export interface Quiz extends BaseCard {
  type: "QUIZ";
  content: QuizContent;
}

export interface TerminalPuzzle extends BaseCard {
  type: "TERMINAL_PUZZLE";
  content: TerminalPuzzleContent;
}

export interface FillBlanks extends BaseCard {
  type: "FILL_BLANKS";
  content: FillBlanksContent;
}

export interface SpotFlaw extends BaseCard {
  type: "SPOT_FLAW";
  content: SpotFlawContent;
}

export type Card = Flashcard | Quiz | TerminalPuzzle | FillBlanks | SpotFlaw;

export interface Deck {
  id: string;
  title: string;
  description: string;
  level: string; // e.g., "Beginner", "Middle", "Senior"
  topic: string; // e.g., "Docker", "Cybersecurity", "Terraform"
  cards: Card[];
}

export interface UserStats {
  cards_rated: number;
  quizzes_solved: number;
  flaws_found: number;
  terminals_solved: number;
  blanks_filled: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  targetCount: number;
  metric: keyof UserStats;
}

export interface UserProfile {
  email: string;
  username: string;
  avatarColor: string;
  points: number;
  stats: UserStats;
  unlockedAchievements: string[];
}

export interface GroupMember {
  email: string;
  username: string;
  avatarColor: string;
  points: number;
  cardsStudied: number;
}

export interface StudyGroup {
  id: string;
  name: string;
  topic: string;
  description: string;
  creatorEmail: string;
  members: GroupMember[];
}


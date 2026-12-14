/**
 * Supported vocabulary for the closed-vocabulary phrase recognition model.
 * To expand the vocabulary, add entries here (or load them from GET /api/phrases)
 * and keep `classId` aligned with the backend's class indexing.
 */
export type PhraseCategory = "Greetings" | "Courtesy" | "Social expressions" | "Navigation";

export interface Phrase {
  id: string;
  /** Class index reported by the backend. Change CLASS_INDEX_BASE if the model is 1-based. */
  classId: number;
  /** Human-facing phrase number (1-based). */
  number: number;
  text: string;
  category: PhraseCategory;
}

/** 0 when the backend's class_id starts at 0, 1 when it starts at 1. */
export const CLASS_INDEX_BASE = 0;

const VOCABULARY: Array<[string, PhraseCategory]> = [
  ["Stop navigation", "Navigation"],
  ["Excuse me", "Courtesy"],
  ["I am sorry", "Courtesy"],
  ["Thank you", "Courtesy"],
  ["Good bye", "Greetings"],
  ["I love this game", "Social expressions"],
  ["Nice to meet you", "Greetings"],
  ["You are welcome", "Courtesy"],
  ["How are you", "Greetings"],
  ["Have a good time", "Social expressions"],
];

export const PHRASES: Phrase[] = VOCABULARY.map(([text, category], index) => ({
  id: text.toLowerCase().replace(/\s+/g, "-"),
  classId: index + CLASS_INDEX_BASE,
  number: index + 1,
  text,
  category,
}));

export const PHRASE_CATEGORIES: PhraseCategory[] = [
  "Greetings",
  "Courtesy",
  "Social expressions",
  "Navigation",
];

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function findPhraseByText(text: string): Phrase | null {
  const key = normalize(text);
  return PHRASES.find((p) => normalize(p.text) === key) ?? null;
}

export function findPhraseByClassId(classId: number): Phrase | null {
  return PHRASES.find((p) => p.classId === classId) ?? null;
}

export function findPhraseById(id: string): Phrase | null {
  return PHRASES.find((p) => p.id === id) ?? null;
}

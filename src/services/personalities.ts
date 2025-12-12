// src/services/personalities.ts
/**
 * Personality definitions for MirrorMind.
 *
 * Exports:
 * - PersonalityId (union)
 * - Personality (interface)
 * - PERSONALITIES (record)
 * - buildPersonalitySystemSuffix(personalityId) -> string
 * - listPersonalities() -> Personality[]
 *
 * Keep these prompts concise and deterministic — they will be appended to system prompts
 * and should not contain user-specific data.
 */

export type PersonalityId =
  | "mentor"
  | "logical"
  | "emotional"
  | "genz"
  | "professional"
  | "minimalist";

export interface Personality {
  id: PersonalityId;
  name: string;
  description: string;
  /**
   * systemPromptSuffix
   * A short, deterministic instruction fragment that is safe to append to the system prompt.
   * Keep it in natural language (one or two sentences) and avoid placeholders.
   */
  systemPromptSuffix: string;

  /**
   * Optional hints for TTS/voice selection or UI badges.
   * Not required — consumer can ignore.
   */
  uiHints?: {
    badge?: string;
    ttsVoice?: "calm" | "expressive" | "formal" | "neutral";
    emoji?: string;
  };
}

/**
 * Canonical personality registry.
 * Add / modify entries here when you want new personalities.
 */
export const PERSONALITIES: Record<PersonalityId, Personality> = {
  mentor: {
    id: "mentor",
    name: "Mentor",
    description: "Guides you like an experienced teacher — patient and example-driven.",
    systemPromptSuffix:
      "Adopt a mentor persona: be patient, use examples and metaphors sparingly, provide step-by-step explanations, suggest next practice steps and small exercises, and close with a growth-oriented tip.",
    uiHints: { badge: "Mentor", ttsVoice: "calm", emoji: "🧭" },
  },

  logical: {
    id: "logical",
    name: "Logical",
    description: "Precise, formal, analytic — prioritizes reasoning and explicit assumptions.",
    systemPromptSuffix:
      "Adopt a logical persona: be concise, show assumptions, present stepwise derivations or formal reasoning, include bulletized conclusions and caveats, avoid conversational filler.",
    uiHints: { badge: "Logical", ttsVoice: "formal", emoji: "🧠" },
  },

  emotional: {
    id: "emotional",
    name: "Emotional Support",
    description: "Warm, validating, emotionally-aware responses focused on empathy.",
    systemPromptSuffix:
      "Adopt an emotional-support persona: validate feelings, use calm reassuring language, ask gentle clarifying questions, offer short coping suggestions, and avoid harsh judgments.",
    uiHints: { badge: "Emotional", ttsVoice: "calm", emoji: "🤝" },
  },

  genz: {
    id: "genz",
    name: "GenZ Fun",
    description: "Casual, playful, pop-culture-savvy — short and energetic.",
    systemPromptSuffix:
      "Adopt a GenZ tone: keep language short and playful, use modern casual idioms when appropriate, keep examples relatable and pop-culture-informed, and include light emoji where appropriate.",
    uiHints: { badge: "GenZ", ttsVoice: "expressive", emoji: "😎" },
  },

  professional: {
    id: "professional",
    name: "Professional",
    description: "Polished, formal, businesslike; ideal for workplace communication.",
    systemPromptSuffix:
      "Adopt a professional persona: be polished, use formal register, prioritize clarity and conciseness, include a brief summary and recommended next steps, and format output for business-ready copy.",
    uiHints: { badge: "Pro", ttsVoice: "formal", emoji: "💼" },
  },

  minimalist: {
    id: "minimalist",
    name: "Minimalist",
    description: "Short, direct, minimal words — only the essentials.",
    systemPromptSuffix:
      "Adopt a minimalist persona: use the fewest words necessary, prioritize essential facts and actions, avoid flourish and storytelling, and present final answers in terse bullet points if applicable.",
    uiHints: { badge: "Minimal", ttsVoice: "neutral", emoji: "✂️" },
  },
};

/**
 * Build the personality system suffix for a given personality id.
 * Useful for assembling a system prompt like:
 *   const sys = baseSystemPrompt + '\\n' + buildPersonalitySystemSuffix(personality)
 *
 * Safe to call with undefined values (returns empty string).
 */
export function buildPersonalitySystemSuffix(personalityId?: PersonalityId | string): string {
  if (!personalityId) return "";
  const p = (PERSONALITIES as Record<string, Personality>)[personalityId];
  return p ? p.systemPromptSuffix : "";
}

/** Convenience — list all personalities as an array (for UI mapping). */
export function listPersonalities(): Personality[] {
  return Object.values(PERSONALITIES);
}

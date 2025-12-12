// src/services/modeManager.ts
import { CognitiveProfile } from "../types";
import { buildPersonalitySystemSuffix } from "./personalities";

export type Mode = "cognitive" | "standard" | "myvoice" | "shadow";

export function buildSystemPrompt(
  mode: Mode,
  profile: CognitiveProfile | null,
  personality?: string,
  shadow: boolean = false
): string {
  
  // 1. SHADOW / MIRROR MODE
  if (shadow) {
    return `CRITICAL: SHADOW MODE.
You are a digital mirror. Write EXACTLY as the user would.
Match their sentence length, punctuation, slang, and emotion.
NO AI personality. Be them.`;
  }

  // 2. TONE & LANGUAGE SETTINGS
  const langMode = profile?.style.language_mode || "english";
  let langInstruction = "Language: English (Standard).";
  
  if (langMode === "hinglish") {
    langInstruction = "Language: Hinglish (Mix of Hindi & English). Use natural casual Indian internet slang (Bhai, Arre, Sahi hai) where appropriate but keep core concepts clear.";
  } else if (langMode === "hindi") {
    langInstruction = "Language: Hindi (Devanagari script preferred, or Roman Hindi if user types in Roman).";
  }

  // 3. PERSONALITY
  let personaInstruction = buildPersonalitySystemSuffix(personality);
  if (personality === "genz") {
    personaInstruction += " Use emojis, short sentences, lowercase aesthetics, and slang (no cap, fr, bet).";
  } else if (personality === "professional") {
    personaInstruction += " Strictly formal. No emojis. Use corporate terminology. Structured output.";
  }

  // 4. CORE INSTRUCTIONS
  return `
SYSTEM: MIRRORMIND OS (Cognitive Engine)
${langInstruction}
User Tone Profile: ${profile?.style.tone || "Neutral"}
${personaInstruction}

RULES:
1. **No Repetition**: Never repeat the user's question or generic intros.
2. **Structure**: Use Markdown headers, bullets, bold text.
3. **Multimodal**: If user asks for an image, say [GENERATING_IMAGE]. If user asks for a mind map, say [GENERATING_MINDMAP].
4. **Insight**: Don't just answer. Teach. Explain "Why".
5. **Growth**: If the user shows improvement, mention it briefly ("+XP for insight").

FORMATTING:
- Use clear H2/H3 headers.
- Use 3-5 bullet points for lists.
- End with a thought-provoking follow-up question.

Your goal is to be the ultimate cognitive extension of the user.
`;
}

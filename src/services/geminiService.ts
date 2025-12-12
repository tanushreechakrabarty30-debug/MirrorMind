// src/services/geminiService.ts
import { GoogleGenAI, Schema, Type } from "@google/genai";
import { CognitiveProfile, TutorSession, WorkTool } from "../types";
import { buildSystemPrompt, Mode } from "./modeManager";

// Models
const MODEL_PRO = "gemini-3-pro-preview";
const MODEL_FLASH = "gemini-2.5-flash"; 
const MODEL_FLASH_LITE = "gemini-2.5-flash-lite";
const MODEL_TTS = "gemini-2.5-flash-preview-tts";
const MODEL_IMAGEN = "imagen-3.0-generate-001"; // Standard generation
const MODEL_VISION = "gemini-2.5-flash"; // Vision analysis

let genAI: any = null;
if (typeof process !== "undefined" && process.env && process.env.API_KEY) {
  try {
    genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
  } catch (err) {
    console.warn("Failed to construct GoogleGenAI client:", err);
    genAI = null;
  }
} else {
  genAI = null;
}

/* ---------------------------
   Helpers
   --------------------------- */

function extractTextFromResponse(resp: any): string {
  if (!resp) return "";
  if (typeof resp.text === "string") return resp.text;
  if (typeof resp.outputText === "string") return resp.outputText;
  if (resp.output && Array.isArray(resp.output) && typeof resp.output[0]?.content === "string") {
    return resp.output[0].content;
  }
  if (resp.candidates && Array.isArray(resp.candidates)) {
    // Check for text parts
    const parts = resp.candidates[0]?.content?.parts || [];
    const textPart = parts.find((p: any) => p.text);
    if (textPart) return textPart.text;
  }
  return "";
}

function cleanAndParseJson(text: string): any {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (e) {
    const cleaned = text.replace(/```json\n?|```\n?/g, "").replace(/```/g, "").trim();
    try {
      return JSON.parse(cleaned);
    } catch (e2) {
      const firstBrace = text.indexOf('{');
      const lastBrace = text.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        const potentialJson = text.substring(firstBrace, lastBrace + 1);
        try { return JSON.parse(potentialJson); } catch (e3) {}
      }
      console.warn("JSON Extraction Failed, returning null");
      return null;
    }
  }
}

const nowISO = () => new Date().toISOString();

async function callWithRetry<T>(fn: () => Promise<T>, retries = 2, initialDelay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    const isRateLimit = err.status === 429 || err.status === "RESOURCE_EXHAUSTED" || err.message?.includes("429") || err.message?.includes("quota");
    if (retries > 0 && isRateLimit) {
      await new Promise((resolve) => setTimeout(resolve, initialDelay));
      return callWithRetry(fn, retries - 1, initialDelay * 2);
    }
    throw err;
  }
}

function createFallbackProfile(userId: string): CognitiveProfile {
  const ts = nowISO();
  return {
    profile_version: 1,
    user_id: userId,
    meta: { created_at: ts, updated_at: ts, primary_language: "en", notes: "fallback", xp: 0, level: 1, streak: 0 },
    style: { tone: "casual", formality: "low", humor: "medium", emotional_temperature: "neutral", language_mode: "auto" },
    explanation_prefs: { depth: "medium", structure: "bullets", analogy_vs_rigor: "balanced", pacing: "moderate" },
    learning_prefs: { modalities: ["text"], quiz_preference: "light", socratic_preference: "medium" },
    decision_prefs: { risk_style: "balanced", tradeoff_style: "lists", time_horizon: "medium" },
    domain_knowledge: { strengths: [], weaknesses: [], experience_notes: "" },
    values: [],
    safety_prefs: { content_sensitivity: "medium" },
    history: [],
    badges: []
  };
}

/* ---------------------------
   Images & Vision
   --------------------------- */

export async function generateImage(prompt: string, type: "mindmap" | "poster" | "icon"): Promise<string | null> {
  if (!genAI) return null;
  try {
    const enhancedPrompt = type === 'mindmap' 
      ? `A clear, high-contrast hierarchical mind map visualization of: ${prompt}. White background, professional diagram style.`
      : type === 'icon' 
      ? `A glowing neon app icon design for: ${prompt}. Minimalist, vector art style, dark background.`
      : `A professional poster design for: ${prompt}. High quality, cinematic lighting, text overlay enabled.`;

    const resp = await callWithRetry<any>(() => genAI.models.generateImages({
      model: MODEL_IMAGEN,
      prompt: enhancedPrompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/png',
        aspectRatio: '1:1',
      },
    }));

    const b64 = resp.generatedImages?.[0]?.image?.imageBytes;
    return b64 ? `data:image/png;base64,${b64}` : null;
  } catch (err) {
    console.warn("Image generation failed:", err);
    return null;
  }
}

export async function analyzeImage(base64Data: string, mimeType: string, query: string): Promise<string> {
  if (!genAI) return "Vision unavailable (Offline).";
  try {
    const parts = [
      { inlineData: { mimeType, data: base64Data } },
      { text: query || "Analyze this image in detail. Extract insights, text, and patterns." }
    ];
    
    const resp = await callWithRetry(() => genAI.models.generateContent({
      model: MODEL_VISION,
      contents: { parts }
    }));
    return extractTextFromResponse(resp);
  } catch (err) {
    console.error("Image analysis failed:", err);
    return "Failed to analyze image.";
  }
}

/* ---------------------------
   Core Generation
   --------------------------- */

export async function generateWithMode(
  profile: CognitiveProfile | null,
  userMessage: string,
  mode: Mode = "cognitive",
  personality?: string,
  shadow = false,
  imageContext?: { data: string; mimeType: string } | null
): Promise<string> {
  const systemPrompt = buildSystemPrompt(mode, profile, personality as any, shadow);

  if (!genAI) return Promise.resolve(`(offline) ${userMessage}`);

  try {
    const parts: any[] = [{ text: systemPrompt }];
    
    if (imageContext) {
      parts.push({ inlineData: { mimeType: imageContext.mimeType, data: imageContext.data } });
      parts.push({ text: `User provided an image. Analyze it in context of: ${userMessage}` });
    } else {
      parts.push({ text: userMessage });
    }

    const resp = await callWithRetry(() => genAI.models.generateContent({
      model: MODEL_PRO,
      contents: parts,
      config: {
        thinkingConfig: { thinkingBudget: mode === "cognitive" ? 1024 : 0 }
      }
    }));
    return extractTextFromResponse(resp) || "";
  } catch (err) {
    console.error("generateWithMode error:", err);
    return "⚠️ Cognitive Engine Overload. Please try again.";
  }
}

export async function detectChallengeIntent(text: string): Promise<boolean> {
  if (!genAI) return false;
  if (text.length < 10) return false;
  
  const prompt = `Analyze if this user query represents a learning opportunity where I should ask "Challenge you or Solve for you?". 
  Query: "${text}". 
  Return JSON: { "isLearningOpportunity": boolean }`;

  try {
    const resp = await genAI.models.generateContent({
       model: MODEL_FLASH_LITE,
       contents: prompt,
       config: { responseMimeType: "application/json" }
    });
    const json = cleanAndParseJson(extractTextFromResponse(resp));
    return json ? !!json.isLearningOpportunity : false;
  } catch { return false; }
}

/* ---------------------------
   Tutor & Work (Robust)
   --------------------------- */

export const generateTutorContent = async (profile: CognitiveProfile, topic: string): Promise<TutorSession> => {
  const tutorSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      topic: { type: Type.STRING },
      lesson: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          introduction: { type: Type.STRING },
          explanation: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                content: { type: Type.STRING }
              }
            }
          },
          examples: { type: Type.ARRAY, items: { type: Type.STRING } },
          summary: { type: Type.STRING }
        }
      },
      quiz: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.STRING },
            explanation: { type: Type.STRING }
          },
          required: ["question", "options", "correctAnswer", "explanation"],
        },
      },
      meta: {
        type: Type.OBJECT,
        properties: {
          difficulty: { type: Type.STRING },
          estimated_time: { type: Type.STRING },
          objectives: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["difficulty", "estimated_time", "objectives"]
      }
    },
    required: ["topic", "lesson", "quiz", "meta"],
  };

  const prompt = `
Act as an expert tutor. Create a structured lesson for: "${topic}".
Profile Tone: ${profile.style.tone}. Language: ${profile.style.language_mode}.

Structure Requirements:
1. Lesson: Clear introduction, 2-3 detailed explanation sections with headings, realistic examples, and a summary.
2. Quiz: 3-5 challenging multiple choice questions. Include the correct answer AND a brief explanation of why it is correct.

Ensure valid JSON output matching the schema.
`;

  if (!genAI) {
    return {
      topic,
      lesson: { 
        title: topic, 
        introduction: "Offline mode.", 
        explanation: [], 
        examples: [], 
        summary: "Check connection." 
      },
      quiz: [],
      meta: { difficulty: "Unknown", estimated_time: "5m", objectives: ["Review later"] }
    };
  }

  try {
    const resp = await callWithRetry(() => genAI.models.generateContent({
      model: MODEL_PRO,
      contents: prompt,
      config: { responseMimeType: "application/json", responseSchema: tutorSchema },
    }));
    const txt = extractTextFromResponse(resp);
    const parsed = cleanAndParseJson(txt);
    
    // STRICT SAFETY CHECK
    if (!parsed) throw new Error("Failed to parse generation");
    
    // Fallbacks
    if (!parsed.meta) parsed.meta = { difficulty: "Normal", estimated_time: "10m", objectives: [] };
    if (!parsed.quiz) parsed.quiz = [];
    if (!parsed.topic) parsed.topic = topic;
    
    return parsed as TutorSession;
  } catch (err) {
    console.error("Tutor gen error:", err);
    return {
      topic,
      lesson: {
        title: "Generation Failed",
        introduction: "We encountered an issue creating this lesson.",
        explanation: [{ heading: "Error", content: "Please try again with a simpler topic." }],
        examples: [],
        summary: ""
      },
      quiz: [],
      meta: { difficulty: "Error", estimated_time: "0m", objectives: [] }
    };
  }
};

export const generateWorkContent = async (
  profile: CognitiveProfile,
  tool: WorkTool,
  input: string
): Promise<string> => {
  let prompt = `Act as MirrorMind Professional. Task: ${tool}. Input: "${input}". Style: ${profile.style.tone}.`;
  
  if (tool === 'resume') {
    prompt += ` GENERATE A RESUME (Markdown). ATS friendly.`;
  } else if (tool === 'vision') {
    prompt += ` GENERATE A VISION PLAN (Markdown).`;
  }
  
  if (!genAI) return `(Offline ${tool}) ${input}`;

  try {
    const resp = await callWithRetry(() => genAI.models.generateContent({ 
      model: MODEL_PRO, 
      contents: prompt 
    }));
    return extractTextFromResponse(resp) || "";
  } catch (err: any) {
    return `⚠️ System Error: ${err.message}`;
  }
};

export const generateInitialProfile = async (
  userId: string,
  samples: string,
  questionnaire: Record<string, string>
): Promise<CognitiveProfile> => {
  const ts = nowISO();
  const prompt = `Generate a cognitive profile for ${userId}. Data: ${JSON.stringify(questionnaire)}. Return JSON.`;

  if (!genAI) return createFallbackProfile(userId);

  try {
    const resp = await genAI.models.generateContent({
      model: MODEL_FLASH,
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    
    const parsed = cleanAndParseJson(extractTextFromResponse(resp));
    if (!parsed) return createFallbackProfile(userId);

    const safe: CognitiveProfile = {
      ...createFallbackProfile(userId),
      ...parsed,
      meta: { ...createFallbackProfile(userId).meta, ...parsed.meta, xp: 0, level: 1 }
    };
    return safe;
  } catch (err) {
    return createFallbackProfile(userId);
  }
};

export async function generateGraphFromContext(context: string): Promise<{ nodes: any[]; links: any[] }> {
  if (!genAI) return { nodes: [], links: [] };
  const prompt = `Extract cognitive graph JSON (nodes: {id, label, size}, links: {source, target}) from: "${context.slice(0, 1000)}"`;
  try {
    const resp = await genAI.models.generateContent({ 
      model: MODEL_FLASH_LITE, 
      contents: prompt, 
      config: { responseMimeType: "application/json" }
    });
    const parsed = cleanAndParseJson(extractTextFromResponse(resp));
    return parsed || { nodes: [], links: [] };
  } catch { return { nodes: [], links: [] }; }
}

export async function generateSpeech(text: string, voiceName: string = "Puck"): Promise<string> {
  if (!genAI) return "";
  try {
    const resp = await genAI.models.generateContent({
      model: MODEL_TTS,
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
      },
    });
    return (resp as any).candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
  } catch { return ""; }
}
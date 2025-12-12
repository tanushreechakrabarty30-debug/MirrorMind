import { GoogleGenAI, Schema, Type } from "@google/genai";
import { CognitiveProfile, TutorSession } from "../types";

// Initialize AI Client
let genAI: any = null;
if (typeof process !== "undefined" && process.env && process.env.API_KEY) {
  try {
    genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
  } catch (err) {
    console.warn("Failed to construct GoogleGenAI client:", err);
    genAI = null;
  }
}

// ------------------------
// Fallback Generator
// ------------------------
function generateFallbackSession(topic: string, errorType: string = "offline"): TutorSession {
  const isError = errorType === "error";
  return {
    topic,
    lesson: {
      title: `${topic} (Fundamentals)`,
      introduction: `We encountered a glitch connecting to the AI tutor, but learning must go on! Here is a structured breakdown of **${topic}**.`,
      explanation: [
        { 
          heading: "1. The Core Concept", 
          content: `${topic} is a fundamental subject that allows us to solve complex problems by breaking them down into smaller, manageable parts.` 
        },
        { 
          heading: "2. Key Mechanism", 
          content: "At its heart, it functions through a series of rules or principles that ensure consistency and reliability in application." 
        },
        { 
          heading: "3. Practical Application", 
          content: "You can see this applied in various real-world scenarios, from optimizing daily tasks to building large-scale systems." 
        }
      ],
      examples: [
        `Analogy: Think of ${topic} like building with LEGO blocks. Individual pieces are simple, but combined they create complex structures.`,
        "Real-world: Used in industry standards to ensure quality."
      ],
      summary: "While this is a simplified view, understanding these core pillars gives you a strong foundation to explore further once the connection is restored."
    },
    quiz: [
      {
        question: `What is the primary purpose of ${topic} in this context?`,
        options: ["To increase complexity", "To solve problems structurally", "To create confusion", "None of the above"],
        correctAnswer: "To solve problems structurally",
        explanation: "The main goal is always to provide a framework for solution finding."
      },
      {
        question: "Which analogy best fits the concept?",
        options: ["A house of cards", "Building blocks (LEGO)", "A chaotic storm", "A blank sheet"],
        correctAnswer: "Building blocks (LEGO)",
        explanation: "It relies on combining smaller stable units into a larger whole."
      },
      {
        question: "Why is this topic important?",
        options: ["It isn't", "It provides a reliable foundation", "It is only for experts", "It is outdated"],
        correctAnswer: "It provides a reliable foundation",
        explanation: "Foundational knowledge is key to mastery."
      }
    ],
    meta: {
      difficulty: "Beginner",
      estimated_time: "5m",
      objectives: ["Understand basics", "Review core concepts"],
      isFallback: true
    }
  };
}

// ------------------------
// AI Generator
// ------------------------
export const generateTutorLesson = async (profile: CognitiveProfile, topic: string): Promise<TutorSession> => {
  if (!genAI) {
    return generateFallbackSession(topic, "offline");
  }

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
    required: ["topic", "lesson", "meta"], // Quiz is strictly optional for validation, we fallback if missing
  };

  const prompt = `
Act as an expert tutor. Create a lesson for: "${topic}".
Profile Tone: ${profile.style.tone}.
Style: ${profile.explanation_prefs.structure}.

Requirements:
1. Lesson: Intro, 3 clear sections (heading+content), examples, summary.
2. Quiz: 3 Multiple Choice Questions.

Return VALID JSON.
`;

  try {
    const resp = await genAI.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: { 
        responseMimeType: "application/json", 
        responseSchema: tutorSchema,
        thinkingConfig: { thinkingBudget: 1024 } // Use thinking for better structure
      },
    });

    const text = resp.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty response");

    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
       // Try cleanup
       const clean = text.replace(/```json|```/g, "").trim();
       parsed = JSON.parse(clean);
    }

    // Validation & Defaults
    if (!parsed.topic) parsed.topic = topic;
    
    // Ensure lesson parts exist
    if (!parsed.lesson) parsed.lesson = { title: topic, explanation: [] };
    if (!parsed.lesson.explanation) parsed.lesson.explanation = [{ heading: "Overview", content: "Content generated without sections." }];
    if (!parsed.lesson.introduction) parsed.lesson.introduction = "Let's dive in.";
    
    // Ensure quiz exists
    if (!parsed.quiz || !Array.isArray(parsed.quiz) || parsed.quiz.length === 0) {
       const fallback = generateFallbackSession(topic);
       parsed.quiz = fallback.quiz; // Inject generic quiz if AI failed to gen one
    }

    // Ensure meta
    if (!parsed.meta) parsed.meta = { difficulty: "Normal", estimated_time: "10m", objectives: [] };

    return parsed as TutorSession;

  } catch (err) {
    console.error("Tutor Generation Failed:", err);
    return generateFallbackSession(topic, "error");
  }
};
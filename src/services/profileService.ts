import { CognitiveProfile, ProfileEnhancements } from "../types";

export function generateProfileEnhancements(profile: CognitiveProfile): ProfileEnhancements {
  // 1. Calculate Cognitive Score
  // Base it on XP and Level to be deterministic but look dynamic
  // Normalized roughly 0-100
  const xpFactor = Math.min(50, (profile.meta.xp || 0) / 20);
  const streakFactor = Math.min(20, (profile.meta.streak || 0) * 2);
  const levelFactor = Math.min(30, (profile.meta.level || 1) * 5);
  
  const rawScore = xpFactor + streakFactor + levelFactor;
  const cognitiveScoreValue = Math.min(98, Math.max(42, Math.round(rawScore))); // Floor at 42, Cap at 98
  
  // Mock breakdown
  const clarity = Math.round(cognitiveScoreValue * 0.9);
  const confidence = Math.round(cognitiveScoreValue * 0.95);
  const engagement = Math.round(cognitiveScoreValue * 1.05);

  // 2. Emotion Timeline (Mocked based on emotional_temperature)
  const baseEmojis = ["🙂", "🤔", "💡", "😐", "😊"];
  const energeticEmojis = ["🚀", "🔥", "🤩", "⚡", "😁"];
  const calmEmojis = ["😌", "🌿", "🧘", "🍵", "🙂"];
  
  let pool = baseEmojis;
  if (profile.style.emotional_temperature === "energetic" || profile.style.emotional_temperature === "passionate") {
    pool = energeticEmojis;
  } else if (profile.style.emotional_temperature === "calm") {
    pool = calmEmojis;
  }

  // Generate deterministic "random" sequence based on XP
  const timeline: string[] = [];
  for (let i = 0; i < 10; i++) {
    const idx = (profile.meta.xp + i) % pool.length;
    timeline.push(pool[idx]);
  }

  // 3. Topic Mastery
  // Derive from strengths
  const mastery = (profile.domain_knowledge.strengths || []).slice(0, 5).map((topic, i) => ({
    topic,
    mastery: 70 + ((topic.length + profile.meta.xp) % 25) // Random-ish percentage 70-95%
  }));
  
  if (mastery.length === 0) {
    mastery.push({ topic: "General Knowledge", mastery: 65 });
    mastery.push({ topic: "Logic", mastery: 60 });
  }

  // 4. Personality Snapshot
  const traits = [
    profile.style.tone,
    profile.explanation_prefs.structure,
    profile.decision_prefs.risk_style
  ].filter(t => t && t !== "unknown");

  let archetype = "Balanced Thinker";
  if (profile.style.formality === "high") archetype = "Formal Analyst";
  if (profile.style.emotional_temperature === "energetic") archetype = "Dynamic Creator";
  if (profile.explanation_prefs.depth === "deep") archetype = "Deep Diver";

  return {
    cognitiveScore: {
      value: cognitiveScoreValue,
      trend: Math.round((profile.meta.streak || 0) * 1.5),
      breakdown: { clarity, confidence, engagement: Math.min(100, engagement) }
    },
    emotionTimeline: timeline,
    topicMastery: mastery,
    personalitySnapshot: {
      archetype,
      traits
    }
  };
}

export function maskUserId(userId: string): string {
  if (!userId) return "Unknown User";
  const parts = userId.split("|");
  return parts[0]; // Returns name, ignores hash/phrase
}
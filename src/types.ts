// src/types.ts

// ----------------------
// Core Cognitive Profile
// ----------------------
export interface CognitiveProfile {
  profile_version: number;
  user_id: string;

  meta: {
    created_at: string;
    updated_at: string;
    primary_language: string;
    notes: string;
    xp: number; // Experience points for gamification
    level: number;
    streak: number;
  };

  style: {
    tone: string;                    // casual | formal | mixed | unknown
    formality: string;               // low | medium | high | unknown
    humor: string;                   // low | medium | high | unknown
    emotional_temperature: string;   // calm | neutral | energetic | passionate | unknown
    language_mode: "english" | "hinglish" | "hindi" | "auto";
  };

  explanation_prefs: {
    depth: string;                   // short | medium | deep | unknown
    structure: string;               // bullets | steps | narrative | mixed | unknown
    analogy_vs_rigor: string;        // mostly_analogies | balanced | mostly_rigorous | unknown
    pacing: string;                  // slow | moderate | fast | unknown
  };

  learning_prefs: {
    modalities: string[];            // text | diagrams | equations | code | stories | etc
    quiz_preference: string;         // none | light | frequent | unknown
    socratic_preference: string;     // low | medium | high | unknown
  };

  decision_prefs: {
    risk_style: string;              // risk_averse | balanced | risk_seeking | unknown
    tradeoff_style: string;          // lists_pros_cons | compare_scenarios | rules_of_thumb | unknown
    time_horizon: string;            // short_term | medium_term | long_term | unknown
  };

  domain_knowledge: {
    strengths: string[];
    weaknesses: string[];
    experience_notes: string;
  };

  values: string[];

  safety_prefs: {
    content_sensitivity: string;     // low | medium | high | unknown
  };

  history: ProfileHistoryEntry[];
  
  // New: Growth & Badges
  badges: UserBadge[];

  // New: Analytics Visualization
  analytics?: ProfileEnhancements;
}

export interface ProfileEnhancements {
  cognitiveScore: {
    value: number;
    trend: number;
    breakdown: { clarity: number; confidence: number; engagement: number };
  };
  emotionTimeline: string[]; // Emojis
  topicMastery: { topic: string; mastery: number }[];
  personalitySnapshot: {
    archetype: string;
    traits: string[];
  };
}

export interface UserBadge {
  id: string;
  name: string;
  description: string;
  earned_at: string;
  icon: string;
}

// ----------------------
// Profile History
// ----------------------
export interface ProfileHistoryEntry {
  version: number;
  changed_at: string;
  changed_fields: string[];
  reason: string;
}

// ----------------------
// App Tabs
// ----------------------
export type TabId = "profile" | "ask" | "tutor" | "work" | "growth";

// ----------------------
// Chat Messages
// ----------------------
export interface ChatMessage {
  role: "user" | "model";
  content: string; // Markdown or Image URL if meta.isImage is true
  id: string;
  created_at?: string; // ISO8601
  feedback?: "up" | "down";
  meta?: {
    isImage?: boolean;
    audioBase64?: string;
    isChallenge?: boolean; // If true, this is a prompt asking "Challenge or Solve?"
  };
}

// ----------------------
// Sessions
// ----------------------
export type SessionMode = "ask" | "tutor" | "work" | "growth";

export interface Session {
  sessionId: string;
  title: string;
  created_at: string; // ISO8601
  updated_at: string; // ISO8601
  mode: SessionMode;  
  type?: string;      // Legacy fallback
  messages: ChatMessage[];
  locked: boolean;
  meta: {
    userId: string;
    xp: number;
    badges: string[]; // Badges earned in this session
    tags: string[];
    tutor?: TutorSession; // Specific to Tutor mode
    workState?: WorkState; // Specific to Work mode
    [key: string]: any;
  };
}

// ----------------------
// Tutor Mode
// ----------------------
export interface TutorLesson {
  title: string;
  introduction?: string;
  explanation: { heading: string; content: string }[];
  examples?: string[];
  summary?: string;
}

export interface TutorQuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface TutorSession {
  topic: string;
  lesson: TutorLesson;
  quiz: TutorQuizQuestion[];
  // Robustness fields
  meta: {
    difficulty: string;
    estimated_time: string;
    objectives: string[];
    isFallback?: boolean;
  };
}

// ----------------------
// Work Mode
// ----------------------
export type WorkTool = "email" | "summary" | "brainstorm" | "resume" | "vision";

export interface WorkState {
  tool: WorkTool;
  lastOutput: string;
  steps?: string[];
}

// ----------------------
// Growth / Vision
// ----------------------
export interface VisionPlan {
  vision_statement: string;
  thirty_day_goals: string[];
  weekly_routine: string[];
  strengths: string[];
  motivation: string;
}
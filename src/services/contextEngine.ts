// src/services/contextEngine.ts
export type DetectedIntent = 'technical' | 'academic' | 'emotional' | 'casual' | 'personal' | 'other';
export interface ContextAnalysis {
  intent: DetectedIntent;
  emotionScore: number; // -1 .. 1
  confidence: number; // 0..1
}

/**
 * Naive heuristics-based detector. Replace/upgrade with model call later.
 */
export function analyzeText(text: string): ContextAnalysis {
  const t = (text || '').toLowerCase();

  // quick lexicon cues
  const tech = ['bug', 'compile', 'python', 'java', 'error', 'stack', 'api', 'model', 'training', 'deploy'];
  const academic = ['paper', 'theorem', 'prove', 'experiment', 'dataset', 'analysis', 'study'];
  const emotional = ['sad', 'depressed', 'anxious', 'happy', 'stressed', 'upset', 'frustrat'];
  const personal = ['wife', 'husband', 'mother', 'family', 'relationship', 'breakup', 'moving'];
  const casual = ['lol', 'bro', 'yeet', 'dude', 'fun', 'party'];

  const score = (words: string[]) => words.reduce((s, w) => s + (t.includes(w) ? 1 : 0), 0);

  const techS = score(tech);
  const acadS = score(academic);
  const emoS = score(emotional);
  const persS = score(personal);
  const casualS = score(casual);

  const max = Math.max(techS, acadS, emoS, persS, casualS);

  let intent: DetectedIntent = 'other';
  if (max === techS && techS > 0) intent = 'technical';
  else if (max === acadS && acadS > 0) intent = 'academic';
  else if (max === emoS && emoS > 0) intent = 'emotional';
  else if (max === persS && persS > 0) intent = 'personal';
  else if (max === casualS && casualS > 0) intent = 'casual';

  // naive emotion score: presence of emotional words / exclamations
  let emotionScore = 0;
  emotionScore += emoS * 0.2;
  emotionScore += (t.match(/[!]{2,}/g) || []).length * 0.1;
  emotionScore = Math.max(-1, Math.min(1, emotionScore));

  // confidence increases with word hits
  const confidence = Math.min(1, (techS + acadS + emoS + persS + casualS) / 5);

  return { intent, emotionScore, confidence };
}

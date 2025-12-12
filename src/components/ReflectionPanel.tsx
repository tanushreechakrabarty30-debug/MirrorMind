// src/components/ReflectionPanel.tsx
import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { ChatMessage } from "../types";

interface ReflectionProps {
  messages: ChatMessage[]; // last N messages
}

/**
 * Very small heuristic sentiment word lists (kept tiny and local).
 * You can expand these later or replace with a proper sentiment lib.
 */
const NEG_WORDS = ["sad", "angry", "frustr", "hate", "bad", "upset", "worse", "terrible"];
const POS_WORDS = ["good", "happy", "great", "love", "awesome", "thanks", "thanks!", "nice", "solid", "well"];

function sentimentScore(text: string): number {
  if (!text) return 0;
  const t = text.toLowerCase();
  let score = 0;
  for (const w of NEG_WORDS) if (t.includes(w)) score -= 1;
  for (const w of POS_WORDS) if (t.includes(w)) score += 1;
  // small normalization by length: long messages dilute single-word sentiment
  const lenFactor = Math.min(1, Math.max(0.2, 40 / Math.max(1, t.split(/\s+/).length)));
  return Math.round(score * lenFactor * 10) / 10;
}

/**
 * Simple clarity heuristic:
 * - If user messages are short and focused -> higher clarity
 * - If user messages are very long or include many questions -> lower clarity
 */
function computeClarity(userTexts: string[]): number {
  if (!userTexts || userTexts.length === 0) return 5;
  const joined = userTexts.join(" ");
  const avgWords = joined.split(/\s+/).filter(Boolean).length / Math.max(1, userTexts.length);
  // ideal average words per message ~ 8-30 -> map to 0-10
  const score = 10 - Math.min(9, Math.max(0, (avgWords - 8) / (30 - 8) * 9));
  return Math.round(Math.max(0, Math.min(10, score)) * 10) / 10;
}

/**
 * Confidence heuristic based on model replies length & certainty markers
 */
function computeConfidence(modelTexts: string[]): number {
  if (!modelTexts || modelTexts.length === 0) return 5;
  const joined = modelTexts.join(" ");
  const words = joined.split(/\s+/).filter(Boolean).length;
  const certaintyBoost = (joined.match(/\b(definitely|certainly|sure|of course|absolutely)\b/gi) || []).length;
  const score = Math.min(10, Math.max(0, (words / 40) + certaintyBoost));
  return Math.round(score * 10) / 10;
}

/**
 * Build a tiny array of sentiment points for a sparkline (last N user messages)
 */
function buildSparklinePoints(userTexts: string[], width = 120, height = 28) {
  const points = userTexts.slice(-12).map((t) => sentimentScore(t));
  if (points.length === 0) return { d: "", min: 0, max: 1 };
  const min = Math.min(...points, -1);
  const max = Math.max(...points, 1);
  const span = max - min || 1;
  const stepX = width / Math.max(1, points.length - 1);
  const coords = points.map((v, i) => {
    const x = Math.round(i * stepX);
    const y = Math.round((1 - (v - min) / span) * height);
    return `${x},${y}`;
  });
  return { d: coords.join(" "), min, max };
}

const Card: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`p-4 bg-slate-800 rounded-lg ${className}`}>{children}</div>
);

const ReflectionPanel: React.FC<ReflectionProps> = ({ messages }) => {
  const stats = useMemo(() => {
    const userMsgs = messages.filter((m) => m.role === "user").map((m) => m.content || "");
    const modelMsgs = messages.filter((m) => m.role === "model").map((m) => m.content || "");

    const emotionTrend = userMsgs.reduce((acc, t) => acc + sentimentScore(t), 0);
    const clarityScore = computeClarity(userMsgs);
    const confidenceScore = computeConfidence(modelMsgs);

    const spark = buildSparklinePoints(userMsgs);

    return {
      emotionTrend,
      clarityScore,
      confidenceScore,
      userCount: userMsgs.length,
      modelCount: modelMsgs.length,
      spark,
    };
  }, [messages]);

  const emotionLabel = stats.emotionTrend > 0 ? "Positive" : stats.emotionTrend < 0 ? "Negative" : "Neutral";
  const emotionColor = stats.emotionTrend > 0 ? "text-emerald-400" : stats.emotionTrend < 0 ? "text-rose-400" : "text-slate-400";

  return (
    <div className="grid grid-cols-3 gap-3">
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-slate-400 text-xs">Emotion Trend</div>
              <div className={`text-white text-2xl font-bold ${emotionColor}`}>{emotionLabel}</div>
            </div>
            <div className="text-xs text-slate-400 text-right">
              <div>{stats.userCount} user msgs</div>
              <div className="mt-1">{stats.modelCount} model msgs</div>
            </div>
          </div>

          <div className="mt-3">
            <svg width={140} height={36} viewBox="0 0 140 36" preserveAspectRatio="none" className="block">
              <polyline
                points={stats.spark.d}
                fill="none"
                stroke={stats.emotionTrend > 0 ? "#10b981" : stats.emotionTrend < 0 ? "#fb7185" : "#94a3b8"}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                transform={`translate(8,4) scale(${stats.spark.d ? 1 : 1})`}
                style={{ opacity: 0.95 }}
              />
            </svg>
          </div>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, delay: 0.06 }}>
        <Card>
          <div className="text-slate-400 text-xs">Clarity</div>
          <motion.div
            className="text-white text-2xl font-bold"
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            <span>{stats.clarityScore}</span>
            <span className="text-slate-500 text-sm"> /10</span>
          </motion.div>

          <div className="mt-3">
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500"
                style={{ width: `${(stats.clarityScore / 10) * 100}%` }}
                initial={{ width: 0 }}
                animate={{ width: `${(stats.clarityScore / 10) * 100}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
            <div className="text-xs text-slate-500 mt-2">Lower = messages are unfocused or too verbose</div>
          </div>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.36, delay: 0.12 }}>
        <Card>
          <div className="text-slate-400 text-xs">Confidence</div>
          <motion.div
            className="text-white text-2xl font-bold"
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            <span>{stats.confidenceScore}</span>
            <span className="text-slate-500 text-sm"> /10</span>
          </motion.div>

          <div className="mt-3">
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-cyan-500"
                style={{ width: `${(stats.confidenceScore / 10) * 100}%` }}
                initial={{ width: 0 }}
                animate={{ width: `${(stats.confidenceScore / 10) * 100}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
            <div className="text-xs text-slate-500 mt-2">Estimated model confidence based on reply length & wording</div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

export default ReflectionPanel;

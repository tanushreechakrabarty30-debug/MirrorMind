// src/components/PersonalitySelector.tsx
import React from "react";
import { motion } from "framer-motion";
import { PERSONALITIES, PersonalityId } from "../services/personalities";

export interface PersonalitySelectorProps {
  selected?: PersonalityId;
  onChange: (p: PersonalityId) => void;
  compact?: boolean;
}

const PersonalitySelector: React.FC<PersonalitySelectorProps> = ({
  selected,
  onChange,
  compact = false,
}) => {
  return (
    <div className={`grid gap-2 ${compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
      {Object.values(PERSONALITIES).map((p) => {
        const isActive = selected === p.id;

        return (
          <motion.button
            key={p.id}
            onClick={() => onChange(p.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`text-left border transition-colors duration-200 rounded-lg
              ${
                isActive
                  ? "border-cyan-400 bg-slate-800 shadow-[0_0_12px_rgba(34,211,238,0.25)]"
                  : "border-slate-700 bg-slate-900 hover:border-slate-500"
              }
              ${compact ? "p-2" : "p-3"}
            `}
          >
            <div className={`font-semibold text-white flex items-center gap-2 ${compact ? "text-xs" : "text-sm"}`}>
               <span>{p.uiHints?.emoji}</span> {p.name}
            </div>
            {!compact && (
              <div className="text-xs text-slate-400 mt-1 leading-snug">
                {p.description}
              </div>
            )}

            {isActive && (
              <motion.div
                layoutId="activeGlow"
                className="mt-1 h-0.5 rounded bg-gradient-to-r from-cyan-400 to-purple-400"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
};

export default PersonalitySelector;

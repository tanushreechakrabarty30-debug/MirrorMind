import React from "react";
import { TrendingUp } from "lucide-react";
import { CognitiveProfile } from "../types";

interface GrowthPanelProps {
  profile: CognitiveProfile | null;
  onOpenVisionPlan: () => void;
}

const GrowthPanel: React.FC<GrowthPanelProps> = ({ profile, onOpenVisionPlan }) => {
  if (!profile) return null;

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full scrollbar-thin">
      <h2 className="text-3xl font-bold text-white flex items-center gap-3">
        <TrendingUp className="w-8 h-8 text-amber-400" /> Growth Dashboard
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg bg-gradient-to-br from-slate-800 to-slate-900 border-amber-500/30">
          <div className="text-slate-400 text-sm font-bold uppercase tracking-wider">Current Level</div>
          <div className="text-5xl font-bold text-white mt-2">{profile.meta.level || 1}</div>
          <div className="text-amber-400 text-xs mt-1 font-mono">{(profile.meta.xp || 0)} Total XP</div>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg bg-gradient-to-br from-slate-800 to-slate-900 border-cyan-500/30">
          <div className="text-slate-400 text-sm font-bold uppercase tracking-wider">Learning Streak</div>
          <div className="text-5xl font-bold text-white mt-2">{profile.meta.streak || 0}</div>
          <div className="text-cyan-400 text-xs mt-1 font-mono">Days Active</div>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg bg-gradient-to-br from-slate-800 to-slate-900 border-purple-500/30">
          <div className="text-slate-400 text-sm font-bold uppercase tracking-wider">Badges Earned</div>
          <div className="text-5xl font-bold text-white mt-2">{profile.badges?.length || 0}</div>
          <div className="text-purple-400 text-xs mt-1 font-mono">Achievements</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg">
          <h3 className="font-bold text-white mb-4 text-lg">Vision Planner</h3>
          <p className="text-slate-400 text-sm mb-6 leading-relaxed">
            Generate a 30-day roadmap for your goals using your cognitive profile to tailor the milestones.
          </p>
          <button
            onClick={onOpenVisionPlan}
            className="w-full py-3 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-medium transition-colors border border-slate-600 hover:border-slate-500"
          >
            Open Planner
          </button>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg">
          <h3 className="font-bold text-white mb-4 text-lg">Recent Badges</h3>
          <div className="flex gap-3 flex-wrap">
            {profile.badges?.map((b, i) => (
              <div
                key={i}
                className="px-3 py-2 bg-slate-900 rounded-lg border border-slate-700 flex items-center gap-2 hover:bg-slate-800 transition-colors cursor-help"
                title={b.description}
              >
                <span className="text-xl">{b.icon}</span>
                <span className="text-xs text-slate-300 font-medium">{b.name}</span>
              </div>
            ))}
            {(!profile.badges || profile.badges.length === 0) && (
              <span className="text-slate-500 italic text-sm">No badges yet. Start asking questions to earn XP!</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GrowthPanel;

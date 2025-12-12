import React, { useMemo } from "react";
import { User, Activity, Settings, BookOpen, Shield, Layers, Award, Zap, Brain, Heart, BarChart3, Key } from "lucide-react";
import { CognitiveProfile } from "../types";
import { generateProfileEnhancements, maskUserId } from "../services/profileService";

interface ProfilePanelProps {
  profile: CognitiveProfile | null;
}

const SectionHeader: React.FC<{ icon: any; title: string }> = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 mb-3 text-cyan-400 border-b border-slate-700 pb-2">
    <Icon className="w-4 h-4" />
    <h3 className="text-sm font-bold uppercase tracking-wider">{title}</h3>
  </div>
);

const AttrGrid: React.FC<{ data: Record<string, string | number> }> = ({ data }) => (
  <div className="grid grid-cols-2 gap-4">
    {Object.entries(data).map(([k, v]) => (
      <div key={k} className="bg-slate-900/50 p-3 rounded border border-slate-800">
        <div className="text-[10px] uppercase text-slate-500 font-bold mb-1">{k.replace(/_/g, " ")}</div>
        <div className="text-slate-200 text-sm font-medium capitalize truncate" title={String(v)}>{v}</div>
      </div>
    ))}
  </div>
);

const ProfilePanel: React.FC<ProfilePanelProps> = ({ profile }) => {
  const analytics = useMemo(() => profile ? generateProfileEnhancements(profile) : null, [profile]);

  if (!profile || !analytics) return <div className="p-8 text-slate-500">No profile loaded.</div>;

  const displayName = maskUserId(profile.user_id);

  return (
    <div className="p-8 h-full overflow-y-auto scrollbar-thin">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header Stats */}
        <div className="flex flex-col md:flex-row items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800 p-6 rounded-2xl border border-slate-700 shadow-lg gap-6">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="w-16 h-16 rounded-full bg-cyan-900/30 flex items-center justify-center border-2 border-cyan-500/30 text-cyan-400 shrink-0">
              <User className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">{displayName}</h2>
              <div className="text-xs text-slate-400 font-mono mt-1 flex items-center gap-2">
                 <span>v{profile.profile_version}</span>
                 <span>•</span>
                 <span className="flex items-center gap-1"><Key className="w-3 h-3 text-emerald-500" /> Securely stored — hidden</span>
              </div>
            </div>
          </div>
          <div className="flex gap-6 text-center w-full md:w-auto justify-around md:justify-end">
             <div>
               <div className="text-3xl font-bold text-white">{profile.meta.level}</div>
               <div className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">Level</div>
             </div>
             <div>
               <div className="text-3xl font-bold text-emerald-400">{profile.meta.xp}</div>
               <div className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">Total XP</div>
             </div>
             <div>
               <div className="text-3xl font-bold text-amber-400">{profile.meta.streak}</div>
               <div className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">Day Streak</div>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Column 1 - Analytics & Preferences */}
          <div className="space-y-8">
             
             {/* NEW: Cognitive Score & Analytics Area (Top Left Content Area) */}
             <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                   <h3 className="text-white font-bold flex items-center gap-2">
                     <Brain className="w-5 h-5 text-purple-400"/> Cognitive Score
                   </h3>
                   <div className="text-xs font-mono text-emerald-400 bg-emerald-900/20 px-2 py-1 rounded">
                     +{analytics.cognitiveScore.trend} from yesterday
                   </div>
                </div>
                
                <div className="flex items-end gap-2 mb-6">
                   <span className="text-5xl font-bold text-white">{analytics.cognitiveScore.value}</span>
                   <span className="text-sm text-slate-500 mb-1">/ 100</span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-6">
                   <div className="bg-slate-900 p-2 rounded text-center">
                      <div className="text-xs text-slate-500 uppercase font-bold">Clarity</div>
                      <div className="text-emerald-400 font-bold">{analytics.cognitiveScore.breakdown.clarity}</div>
                   </div>
                   <div className="bg-slate-900 p-2 rounded text-center">
                      <div className="text-xs text-slate-500 uppercase font-bold">Conf</div>
                      <div className="text-cyan-400 font-bold">{analytics.cognitiveScore.breakdown.confidence}</div>
                   </div>
                   <div className="bg-slate-900 p-2 rounded text-center">
                      <div className="text-xs text-slate-500 uppercase font-bold">Engage</div>
                      <div className="text-amber-400 font-bold">{analytics.cognitiveScore.breakdown.engagement}</div>
                   </div>
                </div>

                {/* Emotion Timeline */}
                <div className="mb-6">
                   <h4 className="text-xs text-slate-400 font-bold uppercase mb-2 flex items-center gap-2">
                      <Heart className="w-3 h-3"/> Emotion Timeline (Last 10)
                   </h4>
                   <div className="flex justify-between bg-slate-900 p-3 rounded-lg text-lg">
                      {analytics.emotionTimeline.map((emoji, i) => (
                         <span key={i} className="hover:scale-125 transition-transform cursor-default" title="Conversation Sentiment">{emoji}</span>
                      ))}
                   </div>
                </div>
                
                {/* Topic Mastery */}
                <div>
                   <h4 className="text-xs text-slate-400 font-bold uppercase mb-2 flex items-center gap-2">
                      <BarChart3 className="w-3 h-3"/> Topic Mastery
                   </h4>
                   <div className="space-y-2">
                      {analytics.topicMastery.map((tm, i) => (
                         <div key={i} className="flex items-center justify-between text-sm">
                            <span className="text-slate-300">{tm.topic}</span>
                            <div className="flex items-center gap-2">
                               <div className="w-24 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                  <div className="h-full bg-cyan-500" style={{ width: `${tm.mastery}%` }} />
                               </div>
                               <span className="text-xs font-mono text-cyan-400 w-8 text-right">{tm.mastery}%</span>
                            </div>
                         </div>
                      ))}
                   </div>
                </div>
             </div>

             <section>
                <SectionHeader icon={Activity} title="Cognitive Style" />
                <AttrGrid data={profile.style as any} />
             </section>
             
             <section>
                <SectionHeader icon={BookOpen} title="Explanation Preferences" />
                <AttrGrid data={profile.explanation_prefs as any} />
             </section>
          </div>

          {/* Column 2 - Domain & Badges */}
          <div className="space-y-8">
             <section>
                <SectionHeader icon={Shield} title="Domain Knowledge" />
                <div className="bg-slate-900/50 p-4 rounded border border-slate-800 space-y-4">
                   <div>
                      <div className="text-[10px] uppercase text-emerald-500 font-bold mb-2">Strengths</div>
                      <div className="flex gap-2 flex-wrap">
                        {profile.domain_knowledge.strengths.length > 0 ? profile.domain_knowledge.strengths.map(s => (
                          <span key={s} className="px-2 py-1 bg-emerald-900/20 text-emerald-400 text-xs rounded border border-emerald-500/20">{s}</span>
                        )) : <span className="text-slate-500 text-xs italic">None detected yet</span>}
                      </div>
                   </div>
                   <div>
                      <div className="text-[10px] uppercase text-rose-500 font-bold mb-2">Areas for Growth</div>
                      <div className="flex gap-2 flex-wrap">
                        {profile.domain_knowledge.weaknesses.length > 0 ? profile.domain_knowledge.weaknesses.map(s => (
                          <span key={s} className="px-2 py-1 bg-rose-900/20 text-rose-400 text-xs rounded border border-rose-500/20">{s}</span>
                        )) : <span className="text-slate-500 text-xs italic">None detected yet</span>}
                      </div>
                   </div>
                </div>
             </section>

             <section>
                <SectionHeader icon={Zap} title="Personality Snapshot" />
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
                   <div className="text-lg font-bold text-white mb-1">{analytics.personalitySnapshot.archetype}</div>
                   <div className="flex gap-2 flex-wrap mt-2">
                      {analytics.personalitySnapshot.traits.map(t => (
                         <span key={t} className="text-xs px-2 py-1 bg-slate-700 text-slate-300 rounded capitalize">{t}</span>
                      ))}
                   </div>
                </div>
             </section>

             <section>
                <SectionHeader icon={Settings} title="Decision Making" />
                <AttrGrid data={profile.decision_prefs as any} />
             </section>

             <section>
                <SectionHeader icon={Layers} title="Learning Preferences" />
                <div className="bg-slate-900/50 p-4 rounded border border-slate-800 space-y-3">
                   <div>
                      <div className="text-[10px] uppercase text-slate-500 font-bold mb-1">Modalities</div>
                      <div className="flex gap-2 flex-wrap">
                        {profile.learning_prefs.modalities.map(m => (
                          <span key={m} className="px-2 py-1 bg-cyan-900/20 text-cyan-400 text-xs rounded border border-cyan-500/20">{m}</span>
                        ))}
                      </div>
                   </div>
                   <div>
                     <div className="text-[10px] uppercase text-slate-500 font-bold mb-1">Socratic Level</div>
                     <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-cyan-500" 
                          style={{width: profile.learning_prefs.socratic_preference === 'high' ? '80%' : profile.learning_prefs.socratic_preference === 'medium' ? '50%' : '20%'}}
                        />
                     </div>
                   </div>
                </div>
             </section>

             <section>
                <SectionHeader icon={Award} title="Badges" />
                <div className="flex gap-3 flex-wrap">
                   {profile.badges && profile.badges.length > 0 ? profile.badges.map((b, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg" title={b.description}>
                         <span className="text-xl">{b.icon}</span>
                         <div>
                            <div className="text-xs font-bold text-white">{b.name}</div>
                         </div>
                      </div>
                   )) : <div className="text-slate-500 text-sm italic">No badges earned yet.</div>}
                </div>
             </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePanel;

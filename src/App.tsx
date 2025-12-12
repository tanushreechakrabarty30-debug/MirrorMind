// src/App.tsx
import React, { useEffect, useRef, useState, useMemo } from "react";
import { Brain, Loader2 } from "lucide-react";

import { CognitiveProfile, TabId, ChatMessage, Session, SessionMode, WorkTool } from "./types";
import * as GeminiService from "./services/geminiService";
import * as Storage from "./services/storage";
import * as OfflineDB from "./services/offlineDB";
import { analyzeText } from "./services/contextEngine";
import { PERSONALITIES } from "./services/personalities";
import { VoiceAgent } from "./services/voiceAgent";

// Components
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import WorkPanel from "./components/WorkPanel";
import GrowthPanel from "./components/GrowthPanel";
import TutorPanel from "./components/TutorPanel";
import ProfilePanel from "./components/ProfilePanel";
import SessionList from "./components/SessionList";
import PersonalitySelector from "./components/PersonalitySelector";
import CognitiveAvatar from "./components/CognitiveAvatar";

/* -------------------------
   Helpers
   ------------------------- */
const LoadingOverlay: React.FC<{ message: string }> = ({ message }) => (
  <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-4">
    <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mb-4" />
    <p className="text-xl text-white font-medium text-center animate-pulse">{message}</p>
  </div>
);

const App: React.FC = () => {
  const voiceRef = useRef<VoiceAgent | null>(null);
  if (!voiceRef.current) voiceRef.current = new VoiceAgent();
  const voice = voiceRef.current;

  // --- State ---
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);
  const [profile, setProfile] = useState<CognitiveProfile | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("ask"); // Default to 'ask' after login
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [showGraph, setShowGraph] = useState(true);

  // Login Inputs
  const [loginName, setLoginName] = useState("");
  const [secretPhrase, setSecretPhrase] = useState("");

  // Sessions
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeIds, setActiveIds] = useState<{ ask: string|null; tutor: string|null; work: string|null; growth: string|null }>({
    ask: null, tutor: null, work: null, growth: null
  });

  const activeSessionId = 
    activeTab === "ask" ? activeIds.ask 
    : activeTab === "tutor" ? activeIds.tutor 
    : activeTab === "work" ? activeIds.work
    : activeTab === "growth" ? activeIds.growth
    : null;

  const currentSession = useMemo(() => sessions.find(s => s.sessionId === activeSessionId) || null, [sessions, activeSessionId]);

  // Chat State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  
  // Controls
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [imageUpload, setImageUpload] = useState<{data: string, mimeType: string} | null>(null);
  const [hinglishMode, setHinglishMode] = useState(false);
  const [pendingChallenge, setPendingChallenge] = useState<{query: string} | null>(null);
  const [selectedPersonality, setSelectedPersonality] = useState<keyof typeof PERSONALITIES | undefined>("mentor");
  const [mode, setMode] = useState<"cognitive" | "standard" | "myvoice" | "shadow">("cognitive");
  const [shadowOn, setShadowOn] = useState(false);

  // Work State
  const [workTool, setWorkTool] = useState<WorkTool>("email");
  const [workInput, setWorkInput] = useState("");
  const [workOutput, setWorkOutput] = useState("");

  // --- Effects ---

  useEffect(() => {
    // Attempt auto-login
    const u = Storage.loadCurrentUser();
    if (u) {
      handleLoginInternal(u.name, "stored-session"); // Pass a dummy or handle properly if you want real auth
    }
  }, []);

  // --- Logic ---

  const handleLoginInternal = async (name: string, phrase: string) => {
    // Simple mock auth logic matching previous implementation
    const uid = `${name}|${phrase}`; // In real app, verify phrase
    const u = { id: uid, name };
    setUser(u);
    Storage.saveCurrentUser(u);

    // Load Data
    try {
      const p = await OfflineDB.loadProfile(uid);
      if (p) setProfile(p);
      else {
        // Create fallback profile if none exists
        const newP = await GeminiService.generateInitialProfile(u.id, "", {});
        setProfile(newP);
        OfflineDB.saveProfile(u.id, newP);
      }
      
      const loaded = await OfflineDB.loadSessions(uid);
      setSessions(loaded);
      
      // Restore active session ID for 'ask' if available
      const lastAsk = loaded.find(s => s.mode === 'ask');
      if(lastAsk) setActiveIds(prev => ({...prev, ask: lastAsk.sessionId}));
      
    } catch (e) {
      console.error("Login load error", e);
    }
  };

  const handleLogin = () => {
    if (!loginName || !secretPhrase) return;
    handleLoginInternal(loginName, secretPhrase);
  };

  const createNewSession = async (targetMode: SessionMode, title?: string) => {
    if (!user) return;
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const count = sessions.filter(s => s.mode === targetMode).length + 1;
    
    const session: Session = {
      sessionId: id,
      title: title || `Untitled ${targetMode.charAt(0).toUpperCase() + targetMode.slice(1)} ${count}`,
      created_at: now,
      updated_at: now,
      mode: targetMode,
      type: targetMode,
      messages: [],
      locked: false,
      meta: { userId: user.id, xp: 0, badges: [], tags: [] }
    };

    await OfflineDB.saveSession(session);
    setSessions(prev => [session, ...prev]);
    setActiveIds(prev => ({ ...prev, [targetMode]: id }));
    
    // Reset views
    if (targetMode === "ask") setChatHistory([]);
    if (targetMode === "work") { setWorkInput(""); setWorkOutput(""); }
  };

  const switchSession = (id: string) => {
    const s = sessions.find(ss => ss.sessionId === id);
    if (!s) return;
    setActiveIds(prev => ({ ...prev, [s.mode]: id }));
    if (s.mode === "ask") setChatHistory(s.messages);
  };

  const appendToCurrentSession = async (msg: ChatMessage) => {
    if (!activeSessionId) return;
    setSessions(prev => prev.map(s => {
      if (s.sessionId === activeSessionId) {
        const updated = { ...s, messages: [...s.messages, msg], updated_at: new Date().toISOString() };
        OfflineDB.updateSession(updated);
        return updated;
      }
      return s;
    }));
  };

  const handleUpdateSession = async (updatedSession: Session) => {
    setSessions(prev => prev.map(s => s.sessionId === updatedSession.sessionId ? updatedSession : s));
    await OfflineDB.updateSession(updatedSession);
  };

  const updateXP = async (delta: number) => {
    if (!profile || !user) return;
    const newXP = (profile.meta.xp || 0) + delta;
    const streak = delta > 0 ? (profile.meta.streak || 0) + 1 : profile.meta.streak;
    const level = Math.floor(Math.sqrt(newXP / 100)) + 1;
    
    const badges = [...(profile.badges || [])];
    if (newXP > 500 && !badges.find(b => b.id === 'insight_collector')) {
        badges.push({ id: 'insight_collector', name: "Insight Collector", description: "Earned 500 XP", icon: "🧠", earned_at: new Date().toISOString() });
    }

    const updatedProfile = { 
        ...profile, 
        meta: { ...profile.meta, xp: newXP, level, streak },
        badges
    };
    
    setProfile(updatedProfile);
    Storage.saveProfileToStorage(updatedProfile);
    await OfflineDB.saveProfile(user.id, updatedProfile);
  };

  // --- Handlers ---

  const handleVoiceToggle = () => {
    if (isVoiceActive) {
        voice.stopListening();
        setIsVoiceActive(false);
    } else {
        setIsVoiceActive(true);
        const lang = hinglishMode ? "hi-IN" : "en-US";
        voice.setLanguage(lang);
        voice.startListening((text, isFinal) => {
            if (isFinal) {
                setChatInput(text);
            }
        });
    }
  };

  const handleSendMessage = async (overrideText?: string) => {
    const text = overrideText || chatInput;
    if (!user || (!text.trim() && !imageUpload)) return;
    
    // Check Challenge Intent
    if (activeTab === "ask" && !pendingChallenge && !overrideText) {
        const isChallenge = await GeminiService.detectChallengeIntent(text);
        if (isChallenge) {
            setPendingChallenge({ query: text });
            setChatInput(""); 
            return;
        }
    }
    
    const userMsg: ChatMessage = { 
        role: "user", 
        content: text, 
        id: Date.now().toString(), 
        created_at: new Date().toISOString(),
        meta: { isImage: !!imageUpload }
    };

    setChatHistory(prev => [...prev, userMsg]);
    setChatInput("");
    setImageUpload(null);
    setPendingChallenge(null);
    
    // Ensure session exists
    if (!currentSession && activeTab === "ask") {
        // Should ideally create one or use default, handled by ensuring activeIds.ask is set on load
    }
    await appendToCurrentSession(userMsg);

    // Context analysis
    const analysis = analyzeText(text);
    if (analysis.intent === "emotional") setMode("myvoice");

    const loadingId = "loading-" + Date.now();
    setChatHistory(prev => [...prev, { role: "model", content: "Thinking...", id: loadingId }]);

    try {
        let reply = "";
        
        if (imageUpload) {
            reply = await GeminiService.analyzeImage(imageUpload.data, imageUpload.mimeType, text);
        } else if (text.toLowerCase().includes("make a logo") || text.toLowerCase().includes("poster") || text.toLowerCase().includes("image of")) {
             const imgUrl = await GeminiService.generateImage(text, text.includes("logo") ? "icon" : "poster");
             reply = imgUrl ? `![Generated Image](${imgUrl})` : "Failed to generate image.";
        } else if (text.toLowerCase().includes("mind map") && text.toLowerCase().includes("image")) {
             const imgUrl = await GeminiService.generateImage(text, "mindmap");
             reply = imgUrl ? `![Mind Map](${imgUrl})\n\nHere is your visual mind map.` : await GeminiService.generateWithMode(profile, text, mode, selectedPersonality);
        } else {
             reply = await GeminiService.generateWithMode(profile, text, mode, selectedPersonality, shadowOn, null);
        }

        const modelMsg: ChatMessage = { role: "model", content: reply, id: Date.now().toString(), created_at: new Date().toISOString() };
        setChatHistory(prev => prev.filter(m => m.id !== loadingId).concat(modelMsg));
        await appendToCurrentSession(modelMsg);
        
        updateXP(10);
        
        if (isVoiceActive) {
            const speech = await GeminiService.generateSpeech(reply.slice(0, 200)); 
            if (speech) voice.playAudioData(speech);
        }

    } catch (e) {
        setChatHistory(prev => prev.filter(m => m.id !== loadingId));
        console.error(e);
    }
  };

  const handleWorkGenerate = async () => {
    if (!profile) return;
    setLoading(true);
    const res = await GeminiService.generateWorkContent(profile, workTool, workInput);
    setWorkOutput(res);
    setLoading(false);
  };

  const handleLogout = () => {
    Storage.clearCurrentUser();
    setUser(null);
    setProfile(null);
    setSessions([]);
  };

  // --- Render ---

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
         <div className="max-w-md w-full bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-800">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <Brain className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-center text-white mb-2">MirrorMind OS</h1>
            <p className="text-slate-400 text-center mb-8 text-sm">Cognitive Operating System</p>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase ml-1">Identity</label>
                <input 
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white mt-1 focus:border-cyan-500 outline-none" 
                  placeholder="Username" 
                  value={loginName} 
                  onChange={e => setLoginName(e.target.value)} 
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase ml-1">Secure Key</label>
                <input 
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white mt-1 focus:border-cyan-500 outline-none" 
                  type="password" 
                  placeholder="Passphrase" 
                  value={secretPhrase} 
                  onChange={e => setSecretPhrase(e.target.value)} 
                />
              </div>
              <button onClick={handleLogin} className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 py-3.5 rounded-lg text-white font-bold mt-4 transition-transform hover:scale-[1.02]">
                Initialize System
              </button>
            </div>
         </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans">
      {loading && <LoadingOverlay message={loadingMsg || "Processing..."} />}
      
      {/* 1. Main Nav Sidebar */}
      <Sidebar 
        user={user}
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        onLogout={handleLogout} 
      />

      {/* 2. Secondary Session List (Only for specific modes) */}
      {(activeTab === "ask" || activeTab === "tutor" || activeTab === "work") && (
         <aside className="w-72 bg-slate-900 border-r border-slate-800 flex flex-col z-10 shrink-0">
            <SessionList 
              mode={activeTab as any}
              sessions={sessions}
              activeSessionId={activeSessionId}
              onSelect={switchSession}
              onCreate={() => createNewSession(activeTab as any)}
              onRename={(id, t) => { const s = sessions.find(x => x.sessionId === id); if (s) { const up = { ...s, title: t }; OfflineDB.updateSession(up); setSessions(p => p.map(x => x.sessionId === id ? up : x)); }}}
              onDelete={async (id) => { await OfflineDB.deleteSession(id); setSessions(p => p.filter(x => x.sessionId !== id)); }}
              onLock={(id, l) => { const s = sessions.find(x => x.sessionId === id); if (s) { const up = { ...s, locked: l }; OfflineDB.updateSession(up); setSessions(p => p.map(x => x.sessionId === id ? up : x)); }}}
              onDuplicate={() => {}} 
              onMerge={() => {}} 
              onExport={() => {}}
              footer={
                <div className="p-2">
                   <div className="text-xs font-bold text-slate-500 mb-2 uppercase">Personality</div>
                   <PersonalitySelector compact selected={selectedPersonality as any} onChange={p => setSelectedPersonality(p)} />
                </div>
              }
            />
         </aside>
       )}

       {/* 3. Main Content Area */}
       <main className="flex-1 relative flex flex-col bg-slate-950 overflow-hidden">
          <CognitiveAvatar right={24} top={24} />
          
          {/* Top Header */}
          <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-950/80 backdrop-blur z-20 shrink-0">
             <span className="font-bold text-white text-lg flex items-center gap-2">
                {activeTab === 'growth' ? "Growth Engine" : currentSession?.title || "MirrorMind"}
                {currentSession?.meta.xp ? <span className="text-xs px-2 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">XP: {currentSession.meta.xp}</span> : null}
             </span>
             <div className="flex gap-2">
                <button onClick={() => setShowGraph(!showGraph)} className={`p-2 rounded hover:bg-slate-800 ${showGraph ? "text-cyan-400" : "text-slate-600"}`}>
                   <Brain className="w-4 h-4"/>
                </button>
             </div>
          </header>

          <div className="flex-1 overflow-hidden relative">
             {activeTab === "profile" && <ProfilePanel profile={profile} />}
             
             {activeTab === "ask" && (
                <ChatWindow 
                  session={currentSession}
                  history={chatHistory}
                  input={chatInput}
                  setInput={setChatInput}
                  onSend={handleSendMessage}
                  isVoiceActive={isVoiceActive}
                  onVoiceToggle={handleVoiceToggle}
                  imageUpload={imageUpload}
                  onImageSelect={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => { if (ev.target?.result) setImageUpload({ data: ev.target.result as string, mimeType: file.type }); };
                          reader.readAsDataURL(file);
                      }
                  }}
                  onClearImage={() => setImageUpload(null)}
                  hinglishMode={hinglishMode}
                  setHinglishMode={setHinglishMode}
                  pendingChallenge={pendingChallenge}
                  onResolveChallenge={(type) => {
                      if(!pendingChallenge) return;
                      const q = pendingChallenge.query;
                      setPendingChallenge(null);
                      if (type === "challenge") handleSendMessage(`Challenge me on this: ${q}. Don't just give the answer.`);
                      else handleSendMessage(`Solve this for me directly: ${q}`);
                  }}
                  onApplyCreativeTool={(tool) => {
                      if (!chatHistory.length) return;
                      const lastMsg = chatHistory[chatHistory.length - 1];
                      if (lastMsg.role === "model") {
                          const p = `Rewrite this text. Style: ${tool}. Text: "${lastMsg.content.slice(0,500)}"`;
                          setChatInput(p);
                      }
                  }}
                />
             )}
             
             {activeTab === "tutor" && (
                 <TutorPanel 
                    session={currentSession}
                    userProfile={profile}
                    onUpdateSession={handleUpdateSession}
                    onAddXP={updateXP}
                 />
             )}
             
             {activeTab === "work" && (
                <WorkPanel 
                   profile={profile}
                   tool={workTool}
                   setTool={setWorkTool}
                   input={workInput}
                   setInput={setWorkInput}
                   output={workOutput}
                   onGenerate={handleWorkGenerate}
                   loading={loading}
                />
             )}
             
             {activeTab === "growth" && (
                <GrowthPanel 
                   profile={profile} 
                   onOpenVisionPlan={() => {
                       setActiveTab("work");
                       setWorkTool("vision");
                       setWorkInput("Help me plan my career in AI...");
                   }} 
                />
             )}
          </div>
       </main>
    </div>
  );
};

export default App;

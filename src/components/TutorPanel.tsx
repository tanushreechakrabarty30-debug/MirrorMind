import React, { useState, useEffect } from "react";
import { GraduationCap, Play, CheckCircle, XCircle, BookOpen, Loader2, Award, ChevronRight, Star, AlertTriangle } from "lucide-react";
import { Session, TutorSession, CognitiveProfile } from "../types";
import { generateTutorLesson } from "../services/tutorService"; // Updated import
import MarkdownRenderer from "./MarkdownRenderer";

interface TutorPanelProps {
  session: Session | null;
  userProfile: CognitiveProfile | null;
  onUpdateSession: (updatedSession: Session) => void;
  onAddXP: (amount: number) => void;
}

const TutorPanel: React.FC<TutorPanelProps> = ({ session, userProfile, onUpdateSession, onAddXP }) => {
  const [topicInput, setTopicInput] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizResults, setQuizResults] = useState<Record<number, boolean>>({});
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const [earnedXP, setEarnedXP] = useState(0);

  const tutorData = session?.meta?.tutor as TutorSession | undefined;

  useEffect(() => {
    // Restore state from session meta if available
    if (tutorData) {
        if (session.meta.sessionCompleted) {
            setSessionCompleted(true);
            setEarnedXP(session.meta.xpEarned || 0);
            setEarnedBadges(session.meta.badges || []);
            setQuizAnswers(session.meta.quizAnswers || {});
            setQuizResults(session.meta.quizResults || {});
        } else {
            setSessionCompleted(false);
            setQuizAnswers({});
            setQuizResults({});
        }
    } else {
        setTopicInput("");
        setSessionCompleted(false);
    }
  }, [session?.sessionId]);

  const handleGenerate = async () => {
    if (!topicInput.trim() || !userProfile) return;
    setLoading(true);
    try {
      // Use the robust service
      const content = await generateTutorLesson(userProfile, topicInput);
      
      const updatedSession = {
        ...session,
        title: `Lesson: ${topicInput}`,
        updated_at: new Date().toISOString(),
        meta: {
          ...session!.meta,
          tutor: content,
          sessionCompleted: false,
          badges: [],
          xpEarned: 0
        }
      };
      
      onUpdateSession(updatedSession);
      
      // Reset local state
      setQuizAnswers({});
      setQuizResults({});
      setSessionCompleted(false);
      
      // Award XP for starting/viewing the lesson immediately
      onAddXP(10); 
      
    } catch (e) {
      console.error(e);
      // Fallback is handled in service, but if something catastrophic happens:
      alert("System Error: Could not load tutor engine.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuizSubmit = (qIndex: number, optIndex: number) => {
    if (!tutorData || quizResults[qIndex] !== undefined) return;

    const question = tutorData.quiz[qIndex];
    const isCorrect = question.options[optIndex] === question.correctAnswer;
    
    // Update local state
    const newAnswers = { ...quizAnswers, [qIndex]: optIndex };
    const newResults = { ...quizResults, [qIndex]: isCorrect };
    
    setQuizAnswers(newAnswers);
    setQuizResults(newResults);

    // Check if all questions are answered
    if (Object.keys(newResults).length === tutorData.quiz.length) {
        completeSession(newResults);
    }
  };

  const completeSession = (results: Record<number, boolean>) => {
    const correctCount = Object.values(results).filter(Boolean).length;
    const total = Object.keys(results).length;
    
    // Fixed completion bonus
    const xp = 20; 
    const badges: string[] = [];

    // Badge logic: >= 80% score
    if (total > 0 && (correctCount / total) >= 0.8) {
        badges.push("Fast Learner ⚡");
    }
    if (total > 0 && correctCount === total) {
        badges.push("Perfect Score 🏆");
    }

    setEarnedXP(xp);
    setEarnedBadges(badges);
    setSessionCompleted(true);
    
    if (xp > 0) onAddXP(xp);

    // Save progress
    if (session) {
        const updatedSession = {
            ...session,
            meta: {
                ...session.meta,
                sessionCompleted: true,
                badges: badges,
                xpEarned: xp,
                quizAnswers: quizAnswers,
                quizResults: results
            }
        };
        onUpdateSession(updatedSession);
    }
  };

  if (!session) {
    return <div className="h-full flex items-center justify-center text-slate-500">Please create or select a Tutor Session.</div>;
  }

  // 1. Empty State
  if (!tutorData) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-8 text-center animate-in fade-in duration-500">
        <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mb-6 border border-slate-800 shadow-xl shadow-emerald-900/20">
          <GraduationCap className="w-12 h-12 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Personalized Tutor</h2>
        <p className="max-w-md mb-8 text-slate-400">
          Enter a topic you want to master. I'll create a structured lesson with examples and a quiz to test your knowledge.
        </p>
        
        <div className="w-full max-w-lg flex gap-2">
          <input 
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all"
            placeholder="e.g., Quantum Physics, React Hooks, French Revolution..."
            value={topicInput}
            onChange={e => setTopicInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleGenerate()}
          />
          <button 
            onClick={handleGenerate} 
            disabled={loading || !topicInput}
            className="px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-900/20 flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin"/> : <Play className="w-5 h-5 fill-current"/>}
            Start
          </button>
        </div>
      </div>
    );
  }

  // 2. Content State
  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-hidden">
       {/* Header Bar */}
       <div className="flex items-center justify-between px-8 py-4 bg-slate-900 border-b border-slate-800 shrink-0">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
               <BookOpen className="w-5 h-5 text-emerald-400"/>
               {tutorData.lesson?.title || tutorData.topic}
               {tutorData.meta?.isFallback && (
                  <span className="text-[10px] px-2 py-0.5 bg-amber-500/10 text-amber-400 rounded border border-amber-500/20 flex items-center gap-1">
                     <AlertTriangle className="w-3 h-3"/> Simplified Mode
                  </span>
               )}
            </h1>
            <div className="flex gap-4 text-xs text-slate-400 mt-1">
               <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>{tutorData.meta?.difficulty || "Normal"}</span>
               <span>•</span>
               <span>{tutorData.meta?.estimated_time || "10m"} Read</span>
            </div>
          </div>
          <button 
             onClick={() => {
                if(confirm("Start a new topic? Current progress is saved.")) {
                   const resetSession = { ...session, meta: { ...session.meta, tutor: undefined } };
                   onUpdateSession(resetSession);
                }
             }}
             className="text-xs text-slate-500 hover:text-white px-3 py-1.5 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors"
          >
            New Topic
          </button>
       </div>

       <div className="flex-1 overflow-y-auto p-8 scrollbar-thin">
          <div className="max-w-4xl mx-auto space-y-12">
             
             {/* Fallback Notice */}
             {tutorData.meta?.isFallback && (
               <div className="bg-amber-900/10 border border-amber-500/20 p-4 rounded-lg flex gap-3 text-amber-200/80 text-sm">
                  <AlertTriangle className="w-5 h-5 shrink-0"/>
                  <div>
                     <strong>Note:</strong> We simplified this lesson so you can continue learning despite a connection issue.
                  </div>
               </div>
             )}

             {/* Introduction */}
             {tutorData.lesson?.introduction && (
                <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-sm">
                   <h2 className="text-lg font-bold text-emerald-400 mb-2 uppercase tracking-wide text-xs">Introduction</h2>
                   <MarkdownRenderer text={tutorData.lesson.introduction} />
                </div>
             )}

             {/* Sections */}
             {tutorData.lesson?.explanation?.map((section, idx) => (
                <div key={idx} className="space-y-4">
                   <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-emerald-400 text-sm border border-slate-700">{idx + 1}</span>
                      {section.heading}
                   </h3>
                   <div className="pl-10 text-slate-300 leading-relaxed">
                      <MarkdownRenderer text={section.content} />
                   </div>
                </div>
             ))}

             {/* Examples */}
             {tutorData.lesson?.examples && tutorData.lesson.examples.length > 0 && (
                <div className="bg-emerald-900/10 border border-emerald-500/20 rounded-2xl p-6">
                   <h3 className="text-lg font-bold text-emerald-400 mb-4 flex items-center gap-2"><Star className="w-4 h-4"/> Key Examples</h3>
                   <ul className="space-y-3">
                      {tutorData.lesson.examples.map((ex, i) => (
                         <li key={i} className="flex gap-3 text-slate-300">
                            <ChevronRight className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{ex}</span>
                         </li>
                      ))}
                   </ul>
                </div>
             )}

             {/* Summary */}
             {tutorData.lesson?.summary && (
                <div className="bg-slate-800 p-6 rounded-xl border-l-4 border-emerald-500">
                   <h3 className="text-sm font-bold text-emerald-400 uppercase mb-2">Summary</h3>
                   <p className="text-slate-300 italic">{tutorData.lesson.summary}</p>
                </div>
             )}

             {/* Quiz Section */}
             {tutorData.quiz && tutorData.quiz.length > 0 ? (
                <div className="pt-8 border-t border-slate-800">
                   <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-8">
                     <GraduationCap className="w-10 h-10 text-emerald-400"/> 
                     Quiz & Certification
                   </h2>
                   
                   <div className="space-y-8">
                     {tutorData.quiz.map((q, idx) => {
                        const isAnswered = quizResults[idx] !== undefined;
                        const isCorrect = quizResults[idx];
                        const selectedIdx = quizAnswers[idx];

                        return (
                           <div key={idx} className={`p-6 rounded-2xl border transition-all ${
                              isAnswered 
                                 ? isCorrect 
                                    ? "bg-emerald-950/20 border-emerald-500/30" 
                                    : "bg-rose-950/20 border-rose-500/30"
                                 : "bg-slate-900 border-slate-800"
                           }`}>
                              <h3 className="text-lg font-medium text-slate-200 mb-6 flex gap-3">
                                 <span className="text-slate-500 font-mono">Q{idx + 1}.</span>
                                 {q.question}
                              </h3>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                 {q.options.map((opt, optIdx) => {
                                    const isSelected = selectedIdx === optIdx;
                                    const isThisCorrect = opt === q.correctAnswer;
                                    
                                    let btnClass = "bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-300";
                                    
                                    if (isAnswered) {
                                       if (isThisCorrect) btnClass = "bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-900/20";
                                       else if (isSelected && !isCorrect) btnClass = "bg-rose-600 border-rose-500 text-white opacity-50";
                                       else btnClass = "bg-slate-800 border-slate-700 opacity-40";
                                    }

                                    return (
                                       <button 
                                          key={optIdx}
                                          disabled={isAnswered}
                                          onClick={() => handleQuizSubmit(idx, optIdx)}
                                          className={`p-4 rounded-xl border text-left transition-all font-medium ${btnClass}`}
                                       >
                                          {opt}
                                       </button>
                                    );
                                 })}
                              </div>
                              
                              {/* Feedback */}
                              {isAnswered && (
                                 <div className={`mt-6 p-4 rounded-lg flex items-start gap-3 animate-in slide-in-from-top-2 ${isCorrect ? "bg-emerald-900/20 text-emerald-300" : "bg-rose-900/20 text-rose-300"}`}>
                                    {isCorrect ? <CheckCircle className="w-5 h-5 shrink-0 mt-0.5"/> : <XCircle className="w-5 h-5 shrink-0 mt-0.5"/>}
                                    <div>
                                       <div className="font-bold mb-1">{isCorrect ? "Correct!" : "Incorrect"}</div>
                                       <div className="text-sm opacity-90">{q.explanation}</div>
                                    </div>
                                 </div>
                              )}
                           </div>
                        );
                     })}
                   </div>

                   {/* Session Completion Card */}
                   {sessionCompleted && (
                      <div className="mt-12 p-8 bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-3xl text-center shadow-2xl animate-in zoom-in duration-300">
                         <div className="inline-flex p-4 rounded-full bg-emerald-500/10 mb-4">
                            <Award className="w-12 h-12 text-emerald-400" />
                         </div>
                         <h2 className="text-3xl font-bold text-white mb-2">Lesson Complete!</h2>
                         <p className="text-slate-400 mb-6">You've mastered the basics of {tutorData.lesson?.title}</p>
                         
                         <div className="flex justify-center gap-8 mb-8">
                            <div>
                               <div className="text-4xl font-bold text-emerald-400 mb-1">+{earnedXP}</div>
                               <div className="text-xs uppercase font-bold text-slate-500 tracking-wider">XP Earned</div>
                            </div>
                            {earnedBadges.length > 0 && (
                               <div>
                                  <div className="text-4xl font-bold text-amber-400 mb-1">{earnedBadges.length}</div>
                                  <div className="text-xs uppercase font-bold text-slate-500 tracking-wider">Badges</div>
                               </div>
                            )}
                         </div>

                         {earnedBadges.length > 0 && (
                            <div className="flex flex-wrap justify-center gap-3">
                               {earnedBadges.map(badge => (
                                  <span key={badge} className="px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 font-bold text-sm shadow-sm">
                                     {badge}
                                  </span>
                               ))}
                            </div>
                         )}
                      </div>
                   )}
                </div>
             ) : (
                <div className="p-8 text-center border-t border-slate-800 text-slate-500">
                   <p>No quiz available for this simplified lesson.</p>
                </div>
             )}
          </div>
       </div>
    </div>
  );
};

export default TutorPanel;
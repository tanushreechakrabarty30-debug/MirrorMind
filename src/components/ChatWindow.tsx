import React, { useRef, useEffect } from "react";
import { Send, Mic, Image as ImageIcon, XCircle, Target, Brain, Zap, MessageSquare } from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import { ChatMessage, Session } from "../types";

interface ChatWindowProps {
  session: Session | null;
  history: ChatMessage[];
  input: string;
  setInput: (val: string) => void;
  onSend: (text?: string) => void;
  isVoiceActive: boolean;
  onVoiceToggle: () => void;
  imageUpload: { data: string; mimeType: string } | null;
  onImageSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearImage: () => void;
  hinglishMode: boolean;
  setHinglishMode: (val: boolean) => void;
  pendingChallenge: { query: string } | null;
  onResolveChallenge: (type: "challenge" | "solve") => void;
  onApplyCreativeTool: (tool: string) => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({
  session,
  history,
  input,
  setInput,
  onSend,
  isVoiceActive,
  onVoiceToggle,
  imageUpload,
  onImageSelect,
  onClearImage,
  hinglishMode,
  setHinglishMode,
  pendingChallenge,
  onResolveChallenge,
  onApplyCreativeTool
}) => {
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  // Challenge Interceptor UI
  if (pendingChallenge) {
    return (
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200">
          <div className="flex items-center gap-3 mb-4 text-amber-400">
            <Target className="w-8 h-8" />
            <h3 className="text-xl font-bold text-white">Learning Opportunity!</h3>
          </div>
          <p className="text-slate-300 mb-6 leading-relaxed">
            That's a great question. How do you want to handle this?
          </p>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => onResolveChallenge("challenge")}
              className="p-4 bg-slate-800 hover:bg-slate-750 border border-slate-600 rounded-xl flex flex-col items-center gap-2 transition-all hover:border-cyan-500 group"
            >
              <Brain className="w-6 h-6 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="font-bold text-white">Challenge Me</span>
              <span className="text-xs text-slate-400">+50 XP Potential</span>
            </button>
            <button
              onClick={() => onResolveChallenge("solve")}
              className="p-4 bg-slate-800 hover:bg-slate-750 border border-slate-600 rounded-xl flex flex-col items-center gap-2 transition-all hover:border-emerald-500 group"
            >
              <Zap className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform" />
              <span className="font-bold text-white">Solve For Me</span>
              <span className="text-xs text-slate-400">+10 XP Standard</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative bg-slate-950">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-4 p-6 pb-24 scrollbar-thin scrollbar-thumb-slate-700">
        {history.length === 0 && (
           <div className="h-full flex flex-col items-center justify-center text-slate-600 opacity-50">
              <MessageSquare className="w-12 h-12 mb-2" />
              <p>Start a conversation...</p>
           </div>
        )}
        {history.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl p-5 shadow-md ${
                msg.role === "user"
                  ? "bg-cyan-700 text-white rounded-br-none"
                  : "bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700"
              }`}
            >
              {msg.role === "model" ? (
                <MarkdownRenderer text={msg.content} />
              ) : (
                <div className="whitespace-pre-wrap leading-relaxed">
                  {msg.meta?.isImage && (
                    <div className="text-xs text-cyan-200 mb-2 flex items-center gap-1 bg-black/20 p-1 rounded w-fit">
                      <ImageIcon className="w-3 h-3" /> Image Uploaded
                    </div>
                  )}
                  {msg.content}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Creative Tools */}
      <div className="absolute bottom-20 left-0 right-0 px-6 flex justify-center pointer-events-none z-10">
        <div className="bg-slate-800/90 backdrop-blur border border-slate-700 rounded-full p-1.5 flex gap-1 shadow-xl pointer-events-auto overflow-x-auto max-w-full scrollbar-hide">
          {[
            { label: "✨ Rewrite", action: "Better" },
            { label: "😎 GenZ", action: "GenZ Slang" },
            { label: "📚 Formal", action: "Professional" },
            { label: "⚡ Short", action: "Concise" },
            { label: "🎨 Creative", action: "Creative" },
          ].map((tool) => (
            <button
              key={tool.label}
              onClick={() => onApplyCreativeTool(tool.action)}
              className="px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-700 rounded-full transition-colors whitespace-nowrap font-medium"
            >
              {tool.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-slate-900 border-t border-slate-800 shrink-0 z-20">
        {imageUpload && (
          <div className="flex items-center gap-2 mb-2 p-2 bg-slate-800 rounded-lg w-fit border border-slate-700">
            <img src={imageUpload.data} className="w-8 h-8 rounded object-cover" alt="preview" />
            <span className="text-xs text-slate-300">Image attached</span>
            <button onClick={onClearImage} className="hover:text-rose-400 transition-colors">
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        )}
        
        <div className="max-w-4xl mx-auto flex gap-3 relative items-end">
          <label className="p-3 text-slate-400 hover:text-cyan-400 cursor-pointer transition-colors bg-slate-800 rounded-xl border border-slate-700 hover:border-cyan-500/50 h-12 flex items-center justify-center">
            <input type="file" accept="image/*" className="hidden" onChange={onImageSelect} />
            <ImageIcon className="w-5 h-5" />
          </label>

          <textarea
            disabled={session?.locked}
            className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white disabled:opacity-50 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 focus:bg-slate-800 transition-all resize-none h-12 py-3 scrollbar-hide placeholder-slate-500"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            placeholder={isVoiceActive ? "Listening..." : "Type, paste image, or ask for a Mind Map..."}
          />

          <button
            onClick={() => setHinglishMode(!hinglishMode)}
            className={`h-12 px-3 rounded-xl border font-bold text-xs transition-colors flex flex-col justify-center items-center leading-none gap-0.5 ${
              hinglishMode
                ? "bg-orange-500/10 border-orange-500 text-orange-400"
                : "bg-slate-800 border-slate-700 text-slate-500 hover:text-slate-300"
            }`}
            title="Toggle Hinglish"
          >
            <span>HI</span>
            <span className="text-[8px] opacity-70">IN</span>
          </button>

          <button
            onClick={onVoiceToggle}
            className={`h-12 w-12 flex items-center justify-center rounded-xl border transition-all ${
              isVoiceActive
                ? "bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse shadow-[0_0_10px_rgba(244,63,94,0.3)]"
                : "bg-slate-800 border-slate-700 text-slate-400 hover:text-cyan-400"
            }`}
          >
            <Mic className="w-5 h-5" />
          </button>

          <button
            disabled={session?.locked || (!input.trim() && !imageUpload)}
            onClick={() => onSend()}
            className="h-12 w-12 flex items-center justify-center bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-cyan-900/20"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
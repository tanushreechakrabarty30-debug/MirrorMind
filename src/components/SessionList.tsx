// src/components/SessionList.tsx
import React, { useState, useMemo } from "react";
import { Session, SessionMode } from "../types";
import { 
  Plus, Search, Trash2, Edit2, Download, Lock, Unlock, 
  MessageSquare, Layers, Copy, CheckSquare, Square
} from "lucide-react";

interface SessionListProps {
  mode: SessionMode;
  sessions: Session[];
  activeSessionId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
  onLock: (id: string, locked: boolean) => void;
  onDuplicate: (session: Session) => void;
  onMerge: (ids: string[]) => void;
  onExport: (session: Session, format: "json" | "md") => void;
  footer?: React.ReactNode;
}

const SessionList: React.FC<SessionListProps> = ({
  mode,
  sessions,
  activeSessionId,
  onSelect,
  onCreate,
  onRename,
  onDelete,
  onLock,
  onDuplicate,
  onMerge,
  onExport,
  footer
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<"all" | "locked">("all");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filteredSessions = useMemo(() => {
    let list = sessions.filter(s => s.mode === mode);
    
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      list = list.filter(s => 
        s.title.toLowerCase().includes(lower) || 
        (s.meta.tags && s.meta.tags.some(t => t.toLowerCase().includes(lower)))
      );
    }

    if (filter === "locked") list = list.filter(s => s.locked);
    
    // Sort by updated_at descending
    return list.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  }, [sessions, mode, searchTerm, filter]);

  const toggleSelection = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleMerge = () => {
    if (selectedIds.size < 2) return;
    onMerge(Array.from(selectedIds));
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const timeAgo = (iso: string) => {
    if (!iso) return "";
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  };

  const getModeColor = (m: SessionMode) => {
    switch(m) {
      case "ask": return "text-cyan-400";
      case "tutor": return "text-emerald-400";
      case "work": return "text-purple-400";
      default: return "text-slate-400";
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/50 border-r border-slate-800 w-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 shrink-0">
        <div className="flex justify-between items-center mb-4">
          <h2 className={`text-xs font-bold uppercase tracking-widest ${getModeColor(mode)}`}>
            {mode} Sessions
          </h2>
          <button 
            onClick={onCreate}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg border border-slate-700 transition-all hover:border-cyan-500/50"
            title="New Session"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" />
          <input 
            className="w-full bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 pl-8 pr-3 py-2 focus:outline-none focus:border-cyan-500/30 focus:ring-1 focus:ring-cyan-500/20 transition-all"
            placeholder="Search..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex justify-between items-center text-[10px] font-medium text-slate-500">
           <div className="flex gap-3">
              <button onClick={() => setFilter("all")} className={`transition-colors ${filter === "all" ? "text-cyan-400" : "hover:text-slate-300"}`}>All</button>
              <button onClick={() => setFilter("locked")} className={`transition-colors ${filter === "locked" ? "text-cyan-400" : "hover:text-slate-300"}`}>Locked</button>
           </div>
           <button onClick={() => { setSelectionMode(!selectionMode); setSelectedIds(new Set()); }} className={`transition-colors ${selectionMode ? "text-cyan-400" : "hover:text-slate-300"}`}>
             {selectionMode ? "Cancel" : "Select"}
           </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
        {filteredSessions.length === 0 && (
          <div className="flex flex-col items-center justify-center h-40 text-slate-600 text-xs italic gap-2">
            <Layers className="w-6 h-6 opacity-20" />
            <span>No {mode} sessions found.</span>
          </div>
        )}
        {filteredSessions.map(session => {
          const isActive = session.sessionId === activeSessionId;
          const isSelected = selectedIds.has(session.sessionId);
          
          return (
            <div 
              key={session.sessionId}
              className={`
                group relative p-3 border-b border-slate-800/50 cursor-pointer transition-all duration-200
                ${isActive ? "bg-slate-900 border-l-[3px] border-l-cyan-500 shadow-inner" : "border-l-[3px] border-l-transparent hover:bg-slate-900/50 hover:border-l-slate-600"}
              `}
              onClick={() => selectionMode ? toggleSelection(session.sessionId) : onSelect(session.sessionId)}
            >
              <div className="flex justify-between items-start mb-1.5">
                <div className="flex items-center gap-2.5 max-w-[75%]">
                  {selectionMode && (
                     <div className={isSelected ? "text-cyan-400" : "text-slate-600"}>
                       {isSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                     </div>
                  )}
                  <div className={`font-medium text-sm truncate transition-colors ${isActive ? "text-white" : "text-slate-400 group-hover:text-slate-200"}`} title={session.title}>
                    {session.title}
                  </div>
                  {session.locked && <Lock className="w-3 h-3 text-amber-500/70 shrink-0" />}
                </div>
                <span className="text-[10px] text-slate-600 font-mono shrink-0">{timeAgo(session.updated_at)}</span>
              </div>
              
              <div className="flex justify-between items-center text-[10px] text-slate-500 min-h-[20px]">
                 <div className="flex gap-3 items-center">
                   <span className="flex items-center gap-1 group-hover:text-slate-400 transition-colors"><MessageSquare className="w-3 h-3" /> {session.messages?.length || 0}</span>
                   {session.meta && session.meta.xp > 0 && <span className="text-amber-500/80 font-mono">+{session.meta.xp} XP</span>}
                 </div>
                 
                 {/* Quick Actions (Hover) */}
                 {!selectionMode && (
                   <div className="hidden group-hover:flex items-center gap-0.5 bg-slate-800 rounded-md p-0.5 border border-slate-700 shadow-lg absolute right-2 bottom-2 z-10">
                      <button title="Rename" className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-cyan-400" onClick={(e) => { e.stopPropagation(); const n = prompt("Rename:", session.title); if(n) onRename(session.sessionId, n); }}>
                         <Edit2 className="w-3 h-3" />
                      </button>
                      <button title={session.locked ? "Unlock" : "Lock"} className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-amber-400" onClick={(e) => { e.stopPropagation(); onLock(session.sessionId, !session.locked); }}>
                         {session.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      </button>
                      <button title="Duplicate" className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-purple-400" onClick={(e) => { e.stopPropagation(); onDuplicate(session); }}>
                         <Copy className="w-3 h-3" />
                      </button>
                      <button title="Export" className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-emerald-400" onClick={(e) => { e.stopPropagation(); onExport(session, "md"); }}>
                         <Download className="w-3 h-3" />
                      </button>
                      <button title="Delete" className="p-1.5 hover:bg-slate-700 rounded text-slate-400 hover:text-rose-400" onClick={(e) => { e.stopPropagation(); if(confirm("Delete this session?")) onDelete(session.sessionId); }}>
                         <Trash2 className="w-3 h-3" />
                      </button>
                   </div>
                 )}
              </div>

              {session.meta && session.meta.tags && session.meta.tags.length > 0 && (
                <div className="flex gap-1 mt-2 flex-wrap">
                  {session.meta.tags.slice(0, 3).map(tag => (
                    <span key={tag} className="text-[9px] px-1.5 py-0.5 bg-slate-800 border border-slate-700/50 rounded text-slate-400">#{tag}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer / Extras */}
      {selectionMode && selectedIds.size > 0 && (
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex justify-between items-center shadow-[0_-4px_12px_rgba(0,0,0,0.2)] z-20 shrink-0">
           <span className="text-xs text-slate-300 font-medium">{selectedIds.size} selected</span>
           <button onClick={handleMerge} className="flex items-center gap-1.5 bg-cyan-900/30 border border-cyan-500/30 text-cyan-400 text-xs px-3 py-1.5 rounded-md hover:bg-cyan-900/50 transition-colors">
             <Layers className="w-3 h-3" /> Merge
           </button>
        </div>
      )}
      
      {footer && !selectionMode && (
         <div className="p-4 bg-slate-900/50 border-t border-slate-800 shrink-0">
            {footer}
         </div>
      )}
    </div>
  );
};

export default SessionList;
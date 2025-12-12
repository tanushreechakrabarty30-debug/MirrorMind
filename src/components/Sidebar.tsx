import React from "react";
import { User, MessageSquare, GraduationCap, Briefcase, TrendingUp, LogOut } from "lucide-react";
import { TabId } from "../types";

interface SidebarProps {
  user: { name: string } | null;
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ user, activeTab, onTabChange, onLogout }) => {
  const navItems = [
    { id: "profile", icon: User, label: "Profile" },
    { id: "ask", icon: MessageSquare, label: "Ask" },
    { id: "tutor", icon: GraduationCap, label: "Tutor" },
    { id: "work", icon: Briefcase, label: "Work" },
    { id: "growth", icon: TrendingUp, label: "Growth" },
  ];

  return (
    <aside className="w-20 bg-slate-950 border-r border-slate-800 flex flex-col items-center py-6 gap-6 z-20 shrink-0">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-white mb-2 shadow-lg shadow-cyan-900/20">
        {user?.name.slice(0, 2).toUpperCase()}
      </div>
      
      <div className="flex flex-col gap-3 w-full px-3">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id as TabId)}
            className={`group relative p-3 rounded-xl flex justify-center transition-all duration-200 ${
              activeTab === item.id
                ? "bg-slate-800 text-cyan-400 shadow-inner"
                : "text-slate-500 hover:text-slate-200 hover:bg-slate-900"
            }`}
          >
            <item.icon className="w-6 h-6" />
            <span className="absolute left-14 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 border border-slate-700 pointer-events-none z-50 whitespace-nowrap transition-opacity">
              {item.label}
            </span>
          </button>
        ))}
      </div>

      <div className="flex-1" />
      
      <button
        onClick={onLogout}
        className="p-3 text-slate-600 hover:text-rose-500 transition-colors"
        title="Logout"
      >
        <LogOut className="w-5 h-5" />
      </button>
    </aside>
  );
};

export default Sidebar;

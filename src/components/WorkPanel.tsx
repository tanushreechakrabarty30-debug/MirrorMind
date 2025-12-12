import React from "react";
import { Briefcase } from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import jsPDF from "jspdf";
import { WorkTool, CognitiveProfile } from "../types";

interface WorkPanelProps {
  profile: CognitiveProfile | null;
  tool: WorkTool;
  setTool: (t: WorkTool) => void;
  input: string;
  setInput: (v: string) => void;
  output: string;
  onGenerate: () => void;
  loading: boolean;
}

const WorkPanel: React.FC<WorkPanelProps> = ({
  profile,
  tool,
  setTool,
  input,
  setInput,
  output,
  onGenerate,
  loading
}) => {
  const handlePdfExport = () => {
    if (!output) return;
    const doc = new jsPDF();
    // Simple text dump for now, real app would use HTML2Canvas or advanced text splitting
    const splitText = doc.splitTextToSize(output, 180);
    doc.text(splitText, 10, 10);
    doc.save("MirrorMind_Work_Output.pdf");
  };

  const tools: { id: WorkTool; label: string; icon: string }[] = [
    { id: "email", label: "Email", icon: "📧" },
    { id: "summary", label: "Summary", icon: "📝" },
    { id: "brainstorm", label: "Brainstorm", icon: "💡" },
    { id: "resume", label: "Resume", icon: "📄" },
    { id: "vision", label: "Vision Plan", icon: "🚀" },
  ];

  return (
    <div className="p-8 space-y-6 h-full overflow-y-auto scrollbar-thin">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg border-purple-500/20">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Briefcase className="w-6 h-6 text-purple-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Professional Engine</h2>
          </div>

          <div className="flex gap-2 mb-4 flex-wrap">
            {tools.map((t) => (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  tool === t.id
                    ? "bg-purple-600 text-white shadow-lg shadow-purple-900/30"
                    : "bg-slate-900 border border-slate-700 text-slate-400 hover:border-purple-500 hover:text-slate-200"
                }`}
              >
                <span className="mr-2">{t.icon}</span>
                {t.label}
              </button>
            ))}
            <button
              onClick={onGenerate}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 px-6 py-2 rounded-lg text-white font-medium transition-colors ml-auto shadow-lg shadow-purple-900/30"
            >
              {loading ? "Generating..." : "Generate"}
            </button>
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full h-48 bg-slate-900 border border-slate-700 rounded-lg p-4 text-white focus:border-purple-500/50 outline-none transition-colors resize-none placeholder-slate-600"
            placeholder={
              tool === "resume"
                ? "Paste your raw skills, experience, and education here..."
                : "Input context, requirements, or draft text..."
            }
          />
        </div>

        {output && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg border-t-4 border-t-purple-500 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-white">Result</h3>
              <div className="flex gap-3">
                <button onClick={handlePdfExport} className="text-xs font-bold text-purple-400 hover:text-purple-300 hover:underline">
                  Download PDF
                </button>
                <button
                  onClick={() => navigator.clipboard.writeText(output)}
                  className="text-xs font-bold text-purple-400 hover:text-purple-300 hover:underline"
                >
                  Copy Text
                </button>
              </div>
            </div>
            <div className="prose prose-invert max-w-none text-slate-300 bg-slate-900/50 p-6 rounded-lg border border-slate-800">
              <MarkdownRenderer text={output} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkPanel;

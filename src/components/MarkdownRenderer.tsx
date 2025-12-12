// src/components/MarkdownRenderer.tsx
import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
  text: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ text }) => {
  return (
    <div className="prose prose-invert prose-sm max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Use Tailwind classes to style specific elements if prose defaults aren't enough
          h1: ({ node, ...props }) => <h1 className="text-xl font-bold mb-2 text-cyan-400" {...props} />,
          h2: ({ node, ...props }) => <h2 className="text-lg font-bold mb-2 text-white" {...props} />,
          h3: ({ node, ...props }) => <h3 className="text-base font-bold mb-1 text-slate-200" {...props} />,
          p: ({ node, ...props }) => <p className="mb-2 leading-relaxed" {...props} />,
          ul: ({ node, ...props }) => <ul className="list-disc list-outside ml-4 mb-2" {...props} />,
          ol: ({ node, ...props }) => <ol className="list-decimal list-outside ml-4 mb-2" {...props} />,
          li: ({ node, ...props }) => <li className="mb-1" {...props} />,
          a: ({ node, ...props }) => <a className="text-cyan-400 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />,
          code: ({ className, children, ...props }: any) => {
             const match = /language-(\w+)/.exec(className || "");
             const isInline = !match && !String(children).includes("\n");
             
             if (isInline) {
               return (
                 <code className="bg-slate-800 text-cyan-300 px-1 py-0.5 rounded text-sm font-mono" {...props}>
                   {children}
                 </code>
               );
             }
             
             return (
                <div className="bg-slate-900 rounded-lg p-3 my-2 overflow-x-auto border border-slate-700">
                  <code className={`block font-mono text-sm ${className || ""}`} {...props}>
                    {children}
                  </code>
                </div>
             );
          },
          blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-slate-600 pl-4 italic text-slate-400 my-2" {...props} />,
          table: ({ node, ...props }) => <div className="overflow-x-auto my-2"><table className="min-w-full divide-y divide-slate-700 border border-slate-700" {...props} /></div>,
          th: ({ node, ...props }) => <th className="bg-slate-800 px-3 py-2 text-left text-xs font-medium text-slate-300 uppercase tracking-wider" {...props} />,
          td: ({ node, ...props }) => <td className="px-3 py-2 whitespace-nowrap text-sm text-slate-300 border-t border-slate-700" {...props} />,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;

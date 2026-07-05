import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Bot, User, Flame, HelpCircle, Loader2 } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
}

export const Chatbot: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "m0",
      role: "model",
      text: "Hello! I am the **IgnisRoute AI Co-Pilot**. As an elite Disaster Coordinator, I can help you analyze wildfire spread risks, find safe evacuation routes, or explain how we utilize NVIDIA GPUs to accelerate these algorithms during crises. \n\nHow can I support your emergency operations today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const sampleQuestions = [
    { label: "Check safest path options", text: "What is the safest evacuation route currently given active fires and wind vectors?" },
    { label: "Explain NVIDIA RAPIDS benefits", text: "How does cuGraph and GPU acceleration make evacuation routing faster than CPU-based NetworkX?" },
    { label: "Ask about NASA datasets", text: "What satellite datasets are used in IgnisRoute and how do we ingest them into BigQuery?" },
    { label: "Ask for safety protocols", text: "What are the core pack-and-go checklists for a rapid wildfire evacuation?" },
  ];

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `m-usr-${Date.now()}`,
      role: "user",
      text: textToSend,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // Package conversation history (up to last 10 turns to avoid token inflation)
      const chatHistory = messages
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          history: chatHistory,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || "Failed to fetch response");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-bot-${Date.now()}`,
          role: "model",
          text: data.text,
        },
      ]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong. Check developer console.");
      setMessages((prev) => [
        ...prev,
        {
          id: `m-bot-err-${Date.now()}`,
          role: "model",
          text: `⚠️ **System Integration Alert**: I was unable to connect to the Google Gemini model. 

**Troubleshooting Steps:**
1. Please confirm that your \`GEMINI_API_KEY\` is correctly set inside the **Settings > Secrets** panel in the AI Studio UI.
2. Ensure you have restarted the dev server if you just modified the environment.
3. Check the developer console for network socket interruptions.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
      {/* Bot Header */}
      <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="bg-orange-500/10 p-2 rounded-lg border border-orange-500/20 text-orange-400">
            <Bot className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-sans font-bold text-sm text-slate-100 flex items-center">
              AI Emergency Coordinator
              <span className="ml-2 text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase font-mono">
                Active
              </span>
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">Powered by Gemini 3.5 Flash</p>
          </div>
        </div>

        <Flame className="w-5 h-5 text-rose-500 animate-pulse" />
      </div>

      {/* Messages viewport */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[250px]">
        {messages.map((m) => {
          const isUser = m.role === "user";
          return (
            <div
              key={m.id}
              className={`flex items-start space-x-2.5 ${isUser ? "flex-row-reverse space-x-reverse" : "flex-row"}`}
            >
              {/* Avatar */}
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center border text-xs font-bold flex-shrink-0 ${
                  isUser
                    ? "bg-blue-600/10 border-blue-500/20 text-blue-400"
                    : "bg-orange-600/10 border-orange-500/20 text-orange-400"
                }`}
              >
                {isUser ? <User className="w-4.5 h-4.5" /> : <Bot className="w-4.5 h-4.5" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-[85%] px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed ${
                  isUser
                    ? "bg-blue-600/5 border-blue-500/20 text-slate-100 rounded-tr-none"
                    : "bg-slate-950/80 border-slate-800 text-slate-300 rounded-tl-none whitespace-pre-line"
                }`}
              >
                {/* Parse basic markdown bolding manually since react-markdown has special import constraints */}
                {m.text.split("\n\n").map((para, i) => (
                  <p key={i} className="mb-2 last:mb-0">
                    {para.split("**").map((textChunk, j) => {
                      if (j % 2 === 1) {
                        return <strong key={j} className="text-orange-400 font-semibold">{textChunk}</strong>;
                      }
                      return textChunk;
                    })}
                  </p>
                ))}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-start space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-orange-600/10 border border-orange-500/20 text-orange-400 flex items-center justify-center flex-shrink-0">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-slate-950/80 border border-slate-800 text-slate-400 px-4 py-2.5 rounded-xl rounded-tl-none text-xs font-mono flex items-center space-x-2">
              <span>AI is analyzing GIS sensors & model grids...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-rose-950/20 border border-rose-800/40 text-rose-300 p-2.5 rounded-lg text-xs font-mono">
            <strong>API Integration Alert:</strong> {error}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested chips */}
      <div className="px-4 py-2 bg-slate-950/40 border-t border-slate-800/60 overflow-x-auto whitespace-nowrap flex space-x-2 scrollbar-none">
        <span className="text-[10px] text-slate-500 font-mono py-1 flex items-center">
          <HelpCircle className="w-3.5 h-3.5 mr-1" /> Quick Queries:
        </span>
        {sampleQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(q.text)}
            className="text-[10px] bg-slate-800 hover:bg-slate-700 hover:text-slate-100 text-slate-300 border border-slate-700 px-2.5 py-1 rounded-full transition-colors flex-shrink-0"
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* Input area */}
      <div className="p-3 bg-slate-950 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(input);
          }}
          className="flex space-x-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder="Type your message, ask for route details or GPU architecture..."
            className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:opacity-40 disabled:hover:bg-orange-500 text-slate-950 px-3.5 py-2 rounded-lg font-bold text-xs transition-colors flex items-center"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

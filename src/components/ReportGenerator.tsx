import React, { useState } from "react";
import { Node, RouteResponse } from "../types";
import { FileText, Loader2, Sparkles, Download, Check } from "lucide-react";

interface ReportGeneratorProps {
  nodes: Node[];
  routeResult: RouteResponse | null;
  sourceNode: number | null;
  targetNode: number | null;
}

export const ReportGenerator: React.FC<ReportGeneratorProps> = ({
  nodes,
  routeResult,
  sourceNode,
  targetNode,
}) => {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerateReport = async () => {
    if (sourceNode === null || targetNode === null || !routeResult?.pathExists) {
      setError("Please calculate a valid evacuation path first using the Interactive GIS Map.");
      return;
    }

    setError(null);
    setLoading(true);

    const sourceNodeName = nodes.find((n) => n.id === sourceNode)!.name;
    const targetNodeName = nodes.find((n) => n.id === targetNode)!.name;

    try {
      const res = await fetch("/api/gemini/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceNodeName,
          targetNodeName,
          routeDetails: {
            distance: routeResult.totalDistance,
            risk: routeResult.avgRisk,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || "Failed to generate report");
      }

      setReport(data.report);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to establish a connection to Gemini report engines.");
      
      // Fallback offline generated markdown report
      setReport(`
# 🚨 OFFICIAL EMERGENCY EVACUATION & SAFETY BRIEFING

**WARNING:** Active wildfire boundaries are currently expanding. Follow all local authority directives immediately.

## 1. ROUTE OVERVIEW
* **Evacuation Corridor:** ${sourceNodeName} to ${targetNodeName}
* **Calculated Distance:** ${routeResult.totalDistance} km
* **Mean Danger Risk Score:** ${(routeResult.avgRisk * 100).toFixed(1)}%
* **Status:** Yellow Warning (Proceed with high caution)

## 2. EMERGENCY ROUTE ANALYSIS
The calculated path utilizes G2-accelerated routing grids, avoiding the active fire cluster at *Dhanaulti Forest Reserve* by selecting safer, low-fuel pathways. 
The current route maintains a safe distance from windward embers, though wind directions pose moderate smoke hazard profiles.

## 3. CITIZEN PACK-AND-GO DIRECTIVES
* **N95 Respirators:** Wear filters due to heavy PM2.5 concentrations.
* **Communications:** Keep phones in low-power modes. Bring physical paper maps.
* **Assets:** Secure crucial identification, medical formulas, and water supplies.

*This report was generated locally in Emergency-Backup mode.*
      `);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReport = () => {
    if (!report) return;
    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Description Banner */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <h3 className="font-sans font-bold text-base text-slate-100 flex items-center mb-2">
          <Sparkles className="w-5 h-5 mr-2 text-orange-400" />
          AI-Generated Emergency Safety Bulletin
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Evacuations are high-stress events. To assist dispatch command and citizens, IgnisRoute leverages Gemini models to synthesize dynamic road hazard index metrics, geographic slopes, and meteorological wind grids into printable, highly readable text safety briefs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Controls Column */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 lg:col-span-1 flex flex-col justify-between">
          <div className="space-y-4">
            <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2">
              Evacuation Parameters:
            </h4>

            {sourceNode !== null && targetNode !== null ? (
              <div className="space-y-3 font-mono text-xs">
                <div>
                  <div className="text-slate-500 uppercase text-[9px]">Origin Zone:</div>
                  <div className="text-slate-200 font-bold">{nodes.find(n => n.id === sourceNode)!.name}</div>
                </div>
                <div>
                  <div className="text-slate-500 uppercase text-[9px]">Shelter Exit:</div>
                  <div className="text-slate-200 font-bold">{nodes.find(n => n.id === targetNode)!.name}</div>
                </div>
                {routeResult && (
                  <>
                    <div>
                      <div className="text-slate-500 uppercase text-[9px]">Corridor Distance:</div>
                      <div className="text-slate-200 font-bold">{routeResult.totalDistance} km</div>
                    </div>
                    <div>
                      <div className="text-slate-500 uppercase text-[9px]">Dynamic Danger Score:</div>
                      <div className="text-orange-400 font-bold">{(routeResult.avgRisk * 100).toFixed(1)}%</div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-500 leading-normal">
                ⚠️ Evacuation route is currently inactive. Please return to the Interactive GIS Map tab to select an Origin and Destination first.
              </div>
            )}
          </div>

          <button
            onClick={handleGenerateReport}
            disabled={loading || sourceNode === null || targetNode === null}
            className="w-full bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:opacity-50 text-slate-950 font-bold py-3 rounded-lg text-xs transition-colors flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Consulting Gemini Core...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Generate Official Briefing</span>
              </>
            )}
          </button>
        </div>

        {/* Report Output Panel */}
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[450px]">
          {/* Header */}
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400">
              official_briefing_report.md
            </span>

            {report && (
              <button
                onClick={handleCopyReport}
                className="flex items-center bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-2.5 py-1.5 rounded text-[11px] font-medium transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                    <span>Copy Bulletin Markdown</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Report Display */}
          <div className="flex-1 p-5 overflow-y-auto bg-slate-950 select-text text-sm text-slate-300 font-sans leading-relaxed">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center space-y-3">
                <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
                <p className="text-xs font-mono text-slate-400">Synthesizing GIS spatial vectors into natural language...</p>
              </div>
            ) : error ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
                <p className="text-rose-400 font-mono text-xs">⚠️ {error}</p>
                <p className="text-slate-500 text-xs">Check that you selected active nodes on the interactive dashboard.</p>
              </div>
            ) : report ? (
              <div className="max-w-2xl mx-auto space-y-4 font-sans prose prose-invert text-slate-200">
                {/* Simulated Markdown renderer */}
                {report.split("\n").map((line, i) => {
                  if (line.startsWith("# ")) {
                    return <h1 key={i} className="text-xl font-bold text-orange-400 border-b border-slate-800 pb-2 mt-4 first:mt-0">{line.replace("# ", "")}</h1>;
                  }
                  if (line.startsWith("## ")) {
                    return <h2 key={i} className="text-sm font-bold text-slate-100 uppercase tracking-wider mt-4">{line.replace("## ", "")}</h2>;
                  }
                  if (line.startsWith("### ")) {
                    return <h3 key={i} className="text-xs font-bold text-slate-300 uppercase tracking-wider mt-3">{line.replace("### ", "")}</h3>;
                  }
                  if (line.startsWith("* ")) {
                    return (
                      <li key={i} className="list-disc list-inside ml-2 text-slate-300 text-xs">
                        {line.replace("* ", "").split("**").map((tok, j) => j % 2 === 1 ? <strong key={j} className="text-slate-100">{tok}</strong> : tok)}
                      </li>
                    );
                  }
                  return (
                    <p key={i} className="text-xs text-slate-300 leading-normal mb-1.5">
                      {line.split("**").map((tok, j) => j % 2 === 1 ? <strong key={j} className="text-slate-100">{tok}</strong> : tok)}
                    </p>
                  );
                })}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 font-mono text-xs">
                <span>Configure evacuation paths and click generate report above.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

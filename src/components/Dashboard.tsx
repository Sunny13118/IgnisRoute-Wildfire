import React, { useState, useEffect } from "react";
import { Node, Edge, RouteResponse, SimulationState } from "../types";
import { NetworkMap } from "./NetworkMap";
import { Chatbot } from "./Chatbot";
import { Benchmarker } from "./Benchmarker";
import { MLTrainer } from "./MLTrainer";
import { ReportGenerator } from "./ReportGenerator";
import { 
  Shield, 
  Map, 
  Zap, 
  Activity, 
  Bot, 
  FileText, 
  Code, 
  Wind, 
  Compass, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle,
  Flame,
  ArrowRight,
  CloudSun,
  Droplets,
  Thermometer,
  Search
} from "lucide-react";

export const Dashboard: React.FC = () => {
  // Global simulation states
  const [state, setState] = useState<SimulationState | null>(null);
  const [loadingState, setLoadingState] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // Selected points for routing
  const [sourceNode, setSourceNode] = useState<number | null>(1); // Default Pine Ridge
  const [targetNode, setTargetNode] = useState<number | null>(0); // Default West Valley Shelter
  const [alpha, setAlpha] = useState<number>(1.5);
  const [routingResult, setRoutingResult] = useState<RouteResponse | null>(null);
  const [routingLoading, setRoutingLoading] = useState<boolean>(false);

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<string>("map");

  const [refreshingWeather, setRefreshingWeather] = useState<boolean>(false);

  // Monitor internet connection status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Sync with live weather data in Uttarakhand via Open-Meteo
  const handleSyncRealTimeWeather = async () => {
    setRefreshingWeather(true);
    try {
      const res = await fetch("/api/simulation/realtime-weather");
      const data = await res.json();
      if (data.success) {
        setState((prev) => prev ? {
          ...prev,
          windSpeed: data.windSpeed,
          windAngle: data.windAngle,
          temperature: data.temperature,
          humidity: data.humidity,
          lastWeatherUpdate: data.lastWeatherUpdate,
          isRealTimeWeatherActive: data.isRealTimeWeatherActive,
          indiaStatesWeather: data.indiaStatesWeather,
        } : null);
      }
    } catch (err) {
      console.error("Failed to sync real-time weather:", err);
    } finally {
      setRefreshingWeather(false);
    }
  };

  // Fetch live simulation state
  const fetchState = async () => {
    try {
      const res = await fetch("/api/simulation/state");
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error("Failed to load GIS simulation state:", err);
    } finally {
      setLoadingState(false);
    }
  };

  // Setup periodic background refresh for real-time weather
  useEffect(() => {
    fetchState().then(() => {
      if (navigator.onLine) {
        handleSyncRealTimeWeather();
      }
    });

    // Auto-update every 15 seconds if connected to the internet
    const interval = setInterval(() => {
      if (navigator.onLine) {
        handleSyncRealTimeWeather();
      }
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  // Solve dynamic routing pathway when parameters change
  const handleSolveRoute = async () => {
    if (sourceNode === null || targetNode === null) return;
    setRoutingLoading(true);
    try {
      const res = await fetch("/api/simulation/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: sourceNode,
          target: targetNode,
          alpha,
        }),
      });
      const data = await res.json();
      setRoutingResult(data);
    } catch (err) {
      console.error("Routing recomputation failed:", err);
    } finally {
      setRoutingLoading(false);
    }
  };

  // Re-solve path when points change, blockages change, or weather parameters update in real-time
  useEffect(() => {
    if (sourceNode !== null && targetNode !== null) {
      handleSolveRoute();
    } else {
      setRoutingResult(null);
    }
  }, [sourceNode, targetNode, alpha, state?.windSpeed, state?.windAngle, state?.activeBlockages]);

  // Handle toggling road blockages
  const handleToggleBlockage = async (edgeId: string, blocked: boolean) => {
    try {
      const res = await fetch("/api/simulation/blockage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edgeId, blocked }),
      });
      const data = await res.json();
      if (state) {
        // Optimistic state sync
        const updatedEdges = state.edges.map((e) =>
          e.id === edgeId ? { ...e, isBlocked: blocked } : e
        );
        setState({
          ...state,
          edges: updatedEdges,
          activeBlockages: data.activeBlockages,
        });
      }
      // Recompute route automatically to pathfind around blockage
      if (sourceNode !== null && targetNode !== null) {
        setTimeout(handleSolveRoute, 100);
      }
    } catch (err) {
      console.error("Failed to toggle blockage state:", err);
    }
  };

  // Handle updating node fire threat status
  const handleUpdateNodeStatus = async (
    nodeId: number,
    status: "Safe" | "Threatened" | "Active Fire"
  ) => {
    if (!state) return;
    const updatedNodes = state.nodes.map((n) =>
      n.id === nodeId ? { ...n, status } : n
    );

    try {
      await fetch("/api/simulation/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updatedNodes }),
      });
      
      setState({
        ...state,
        nodes: updatedNodes,
      });

      // Recalculate route weights dynamically
      if (sourceNode !== null && targetNode !== null) {
        setTimeout(handleSolveRoute, 100);
      }
    } catch (err) {
      console.error("Failed to write node status update:", err);
    }
  };

  // Reset simulation to default
  const handleResetSimulation = async () => {
    setLoadingState(true);
    try {
      const res = await fetch("/api/simulation/reset", { method: "POST" });
      const data = await res.json();
      setSourceNode(1);
      setTargetNode(0);
      setAlpha(1.5);
      setState(data);
    } catch (err) {
      console.error("Failed to reset state:", err);
    } finally {
      setLoadingState(false);
    }
  };

  // Select active state network and trigger state reload & weather pull
  const handleSelectState = async (stateName: string) => {
    setLoadingState(true);
    try {
      const res = await fetch("/api/simulation/select-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stateName }),
      });
      const data = await res.json();
      if (data.success) {
        setState(data);
        setSourceNode(1);
        setTargetNode(0);
        setAlpha(1.5);
      }
    } catch (err) {
      console.error("Failed to select active state:", err);
    } finally {
      setLoadingState(false);
    }
  };

  // Update wind metrics
  const handleUpdateWind = async (speed: number, angle: number) => {
    if (!state) return;
    try {
      await fetch("/api/simulation/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ speed, angle }),
      });
      setState({
        ...state,
        windAngle: angle,
        windSpeed: speed,
      });
      if (sourceNode !== null && targetNode !== null) {
        setTimeout(handleSolveRoute, 100);
      }
    } catch (err) {
      console.error("Failed to update wind vectors:", err);
    }
  };

  if (loadingState || !state) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] space-y-4 font-mono bg-slate-950 text-slate-100">
        <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
        <div className="text-center">
          <p className="text-sm font-bold">Initializing IgnisRoute Spatial Memory...</p>
          <p className="text-xs text-slate-500">Connecting GIS server, BigQuery schema arrays, and RMM buffers</p>
        </div>
      </div>
    );
  }

  // Active path and edge visual aids
  const selectedPath = routingResult?.pathExists ? routingResult.path : [];
  const selectedEdges = routingResult?.pathExists ? routingResult.pathEdges : [];

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6 select-none bg-slate-950 text-slate-100">
      {/* Header operations bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-xl shadow-lg gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Shield className="w-5 h-5 text-orange-500" />
            <h1 className="font-sans font-bold text-lg tracking-tight text-slate-100 uppercase">
              IgnisRoute Wildfire Control Dashboard
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            NVIDIA RAPIDS cuGraph shortest paths and cuML predictions. Integrated with Google BigQuery spatial databases.
          </p>
        </div>

        {/* State Selection Dropdown & Status Badges */}
        <div className="flex flex-col items-start md:items-end gap-3">
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400 font-medium font-mono">Active GIS Network:</span>
            <select
              value={state?.activeState || "Uttarakhand"}
              onChange={(e) => handleSelectState(e.target.value)}
              className="bg-slate-950 border border-orange-500/50 hover:border-orange-500 rounded-lg p-1.5 px-3 text-xs text-orange-400 font-bold focus:outline-none cursor-pointer"
            >
              <option value="Uttarakhand">Uttarakhand (North Forest)</option>
              <option value="Himachal Pradesh">Himachal Pradesh (West Himalaya)</option>
              <option value="Rajasthan">Rajasthan (Thar Scrub)</option>
              <option value="Maharashtra">Maharashtra (Western Ghats)</option>
              <option value="Assam">Assam (Kaziranga Buffer)</option>
              <option value="Karnataka">Karnataka (Bandipur Range)</option>
              <option value="Kerala">Kerala (Silent Valley)</option>
              <option value="Madhya Pradesh">Madhya Pradesh (Satpura Tiger)</option>
            </select>
          </div>

          {/* Status indicator badges */}
          <div className="flex flex-wrap gap-2 text-xs font-mono">
          {isOnline ? (
            <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 px-3 py-1.5 rounded-lg flex items-center shadow-[0_0_10px_rgba(16,185,129,0.1)]">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping mr-2"></span>
              <span>Live Sync: <strong className="text-emerald-300">Online</strong></span>
            </div>
          ) : (
            <div className="bg-rose-950/40 border border-rose-500/30 text-rose-400 px-3 py-1.5 rounded-lg flex items-center">
              <span className="w-1.5 h-1.5 bg-rose-400 rounded-full mr-2"></span>
              <span>Mode: <strong className="text-rose-300">Offline</strong></span>
            </div>
          )}
          {state?.isRealTimeWeatherActive && (
            <div className="bg-slate-950 border border-emerald-500/30 text-emerald-400 px-3 py-1.5 rounded-lg flex items-center">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse mr-2"></span>
              <span>Live Weather: <strong className="text-slate-300">{state.temperature}°C, Humidity {state.humidity}%, Wind {state.windSpeed} km/h</strong></span>
            </div>
          )}
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse mr-2"></span>
            <span>Vertex AI Pipeline: <strong className="text-slate-300">Sync</strong></span>
          </div>
          <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center">
            <span className="w-2 h-2 bg-cyan-400 rounded-full mr-2"></span>
            <span>NVIDIA Tensor GPU: <strong className="text-slate-300">G2 VM</strong></span>
          </div>
        </div>
      </div>
    </div>

      {/* Tabs Menu Selection */}
      <div className="flex border-b border-slate-800 overflow-x-auto whitespace-nowrap scrollbar-none">
        <button
          onClick={() => setActiveTab("map")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border-b-2 transition-all ${
            activeTab === "map"
              ? "border-orange-500 text-orange-400 bg-orange-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <Map className="w-4 h-4" />
          <span>Interactive GIS Control</span>
        </button>

        <button
          onClick={() => setActiveTab("etl")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border-b-2 transition-all ${
            activeTab === "etl"
              ? "border-orange-500 text-orange-400 bg-orange-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>cuDF Spatial Benchmarks</span>
        </button>

        <button
          onClick={() => setActiveTab("ml")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border-b-2 transition-all ${
            activeTab === "ml"
              ? "border-orange-500 text-orange-400 bg-orange-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>cuML Forest Trainer</span>
        </button>

        <button
          onClick={() => setActiveTab("chatbot")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border-b-2 transition-all ${
            activeTab === "chatbot"
              ? "border-orange-500 text-orange-400 bg-orange-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>Co-Pilot AI Coordinator</span>
        </button>

        <button
          onClick={() => setActiveTab("report")}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border-b-2 transition-all ${
            activeTab === "report"
              ? "border-orange-500 text-orange-400 bg-orange-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Safety Briefings</span>
        </button>
      </div>

      {/* Main Tab Render Body */}
      <div className="min-h-[450px]">
        {activeTab === "map" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Control Solver Column */}
            <div className="lg:col-span-1 space-y-6">
              {/* Routing Solver panel */}
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
                <h3 className="text-xs font-mono text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center">
                  <Map className="w-4 h-4 mr-1.5 text-orange-500" />
                  Dynamic Route Solver Parameters:
                </h3>

                {/* Origin Location Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-medium">Select Origin Point:</label>
                  <select
                    value={sourceNode ?? ""}
                    onChange={(e) => setSourceNode(e.target.value ? parseInt(e.target.value) : null)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500/50"
                  >
                    <option value="">-- Click on Map or Select Here --</option>
                    {state.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name} ({n.status})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Shelter exit selector */}
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-medium">Select Destination Exit:</label>
                  <select
                    value={targetNode ?? ""}
                    onChange={(e) => setTargetNode(e.target.value ? parseInt(e.target.value) : null)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500/50"
                  >
                    <option value="">-- Click on Map or Select Here --</option>
                    {state.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name} ({n.status})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Risk Aversion alpha slider */}
                <div className="space-y-2 pt-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Risk Aversion Multiplier (α)</span>
                    <span className="text-orange-400 font-bold">{alpha}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    step="0.5"
                    value={alpha}
                    onChange={(e) => setAlpha(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                  <p className="text-[10px] text-slate-500 leading-normal font-mono">
                    {alpha === 0 ? (
                      <span className="text-slate-400">🚨 Standard Router: Prefers physically shortest distance, completely ignoring wildfire hazard zones.</span>
                    ) : alpha < 3.0 ? (
                      <span>⚖️ Balanced Route: Combines distance and road risk scoring. Avoids primary fire perimeters.</span>
                    ) : (
                      <span className="text-emerald-400">🛡️ Extreme Safety: Avoids even moderate warning areas, pathfinding deep bypass corridors.</span>
                    )}
                  </p>
                </div>

                {/* Wind Adjustments widget */}
                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <h4 className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center">
                    <Wind className="w-3.5 h-3.5 mr-1 text-sky-400" />
                    Meteorology Wind Vectors:
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-[10px] text-slate-400">Wind Direction (°)</label>
                      <input
                        type="number"
                        min="0"
                        max="359"
                        value={state.windAngle}
                        onChange={(e) => handleUpdateWind(state.windSpeed, parseInt(e.target.value) || 0)}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 font-mono text-slate-200 mt-1 text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Wind Velocity (km/h)</label>
                      <input
                        type="number"
                        min="0"
                        max="120"
                        value={state.windSpeed}
                        onChange={(e) => handleUpdateWind(parseInt(e.target.value) || 0, state.windAngle)}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 font-mono text-slate-200 mt-1 text-center"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleSyncRealTimeWeather}
                      disabled={refreshingWeather}
                      className="w-full bg-slate-950 hover:bg-slate-900 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] py-1.5 px-3 rounded-lg flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
                    >
                      {refreshingWeather ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                          <span>Syncing Real-Time Weather...</span>
                        </>
                      ) : (
                        <>
                          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></span>
                          <span>Sync Live {state.activeState || "Uttarakhand"} Weather</span>
                        </>
                      )}
                    </button>
                    {state.lastWeatherUpdate && (
                      <p className="text-[9px] text-slate-500 text-center mt-1 font-mono">
                        Last live update: {state.lastWeatherUpdate}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Real-time solver metrics */}
              {routingLoading ? (
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex items-center justify-center space-x-2 font-mono text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                  <span>cuGraph SSSP Dijkstra solving...</span>
                </div>
              ) : routingResult ? (
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-3">
                  <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-1 flex items-center">
                    <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-400" />
                    Solver Calculations:
                  </h4>

                  {routingResult.pathExists ? (
                    <div className="space-y-3 font-sans text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Physical Corridor Distance:</span>
                        <span className="font-bold text-slate-200">{routingResult.totalDistance} km</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Weighted Danger Index:</span>
                        <span className={`font-bold ${
                          routingResult.avgRisk > 0.6 ? "text-rose-400 animate-pulse" :
                          routingResult.avgRisk > 0.3 ? "text-amber-400" : "text-emerald-400"
                        }`}>
                          {(routingResult.avgRisk * 100).toFixed(1)}% Danger
                        </span>
                      </div>

                      {/* Path string representation */}
                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 mt-1 text-[11px] font-mono leading-relaxed text-slate-300">
                        <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">
                          Evacuation Sequence:
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          {routingResult.path.map((nodeId, idx) => {
                            const name = state.nodes.find((n) => n.id === nodeId)!.name.split(" ")[0];
                            return (
                              <React.Fragment key={nodeId}>
                                <span className={
                                  idx === 0 ? "text-blue-400 font-bold" :
                                  idx === routingResult.path.length - 1 ? "text-purple-400 font-bold" : "text-slate-300"
                                }>
                                  {name}
                                </span>
                                {idx < routingResult.path.length - 1 && (
                                  <ArrowRight className="w-3 h-3 text-slate-600 inline mx-0.5" />
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>

                      {/* GPU vs CPU microsecond speedups */}
                      <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg font-mono text-[10px] text-slate-400 space-y-1">
                        <div className="text-slate-300 font-bold mb-1 flex items-center">
                          <Zap className="w-3.5 h-3.5 mr-1 text-yellow-400" />
                          cuGraph GPU Execution Speedup:
                        </div>
                        <div className="flex justify-between">
                          <span>CPU NetworkX Shortest Path:</span>
                          <span>{routingResult.benchmark.cpuTimeMs} ms</span>
                        </div>
                        <div className="flex justify-between text-emerald-400 font-bold">
                          <span>NVIDIA cuGraph Dijkstra Solver:</span>
                          <span>{routingResult.benchmark.gpuTimeMs} ms</span>
                        </div>
                        <div className="flex justify-between text-yellow-400 font-bold border-t border-slate-800 pt-1 mt-1">
                          <span>Speedup factor:</span>
                          <span>{routingResult.benchmark.speedup}x faster on GPU</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-rose-950/20 border border-rose-900/40 text-rose-300 rounded-lg text-xs font-mono flex items-start space-x-2">
                      <AlertTriangle className="w-4 h-4 text-rose-500 animate-pulse flex-shrink-0" />
                      <div>
                        <strong>SOLVER FAILURE: PATH UNREACHABLE!</strong>
                        <p className="mt-1 text-slate-400 leading-normal">
                          All potential road segments are currently blocked by active fire zones or dispatcher barriers. Recompute bypasses or adjust risk aversion multipliers.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl text-center text-slate-500 font-mono text-xs">
                  Select start & shelter destinations above to trigger cuGraph shortest paths.
                </div>
              )}


            </div>

            {/* GIS Map Column */}
            <div className="lg:col-span-2 h-[500px]">
              <NetworkMap
                nodes={state.nodes}
                edges={state.edges}
                selectedPath={selectedPath}
                selectedEdges={selectedEdges}
                sourceNode={sourceNode}
                targetNode={targetNode}
                setSourceNode={setSourceNode}
                setTargetNode={setTargetNode}
                onToggleBlockage={handleToggleBlockage}
                onUpdateNodeStatus={handleUpdateNodeStatus}
                windAngle={state.windAngle}
                windSpeed={state.windSpeed}
                onReset={handleResetSimulation}
              />
            </div>
          </div>
        )}

        {activeTab === "etl" && <Benchmarker />}

        {activeTab === "ml" && <MLTrainer />}

        {activeTab === "chatbot" && <Chatbot />}

        {activeTab === "report" && (
          <ReportGenerator
            nodes={state.nodes}
            routeResult={routingResult}
            sourceNode={sourceNode}
            targetNode={targetNode}
          />
        )}
      </div>
    </div>
  );
};

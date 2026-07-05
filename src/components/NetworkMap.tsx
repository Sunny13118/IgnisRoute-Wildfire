import React, { useRef, useState, useEffect } from "react";
import { Node, Edge } from "../types";
import { Shield, AlertTriangle, Flame, Compass, HelpCircle, RefreshCw } from "lucide-react";

interface NetworkMapProps {
  nodes: Node[];
  edges: Edge[];
  selectedPath: number[];
  selectedEdges: string[];
  sourceNode: number | null;
  targetNode: number | null;
  setSourceNode: (id: number | null) => void;
  setTargetNode: (id: number | null) => void;
  onToggleBlockage: (edgeId: string, blocked: boolean) => void;
  onUpdateNodeStatus: (nodeId: number, status: "Safe" | "Threatened" | "Active Fire") => void;
  windAngle: number;
  windSpeed: number;
  onReset: () => void;
}

export const NetworkMap: React.FC<NetworkMapProps> = ({
  nodes,
  edges,
  selectedPath,
  selectedEdges,
  sourceNode,
  targetNode,
  setSourceNode,
  setTargetNode,
  onToggleBlockage,
  onUpdateNodeStatus,
  windAngle,
  windSpeed,
  onReset,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 450 });
  const [hoverNode, setHoverNode] = useState<Node | null>(null);
  const [hoverEdge, setHoverEdge] = useState<Edge | null>(null);
  const [configMenuNode, setConfigMenuNode] = useState<number | null>(null);

  // Resize listener
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: Math.max(width, 400),
          height: Math.max(height || 450, 350),
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Spatial scaling logic: Dynamically map GPS coords to SVG viewport based on current node layout
  const latitudes = nodes.map((n) => n.lat);
  const longitudes = nodes.map((n) => n.lng);

  const minLat = latitudes.length > 0 ? Math.min(...latitudes) - 0.04 : 29.90;
  const maxLat = latitudes.length > 0 ? Math.max(...latitudes) + 0.04 : 30.52;
  const minLng = longitudes.length > 0 ? Math.min(...longitudes) - 0.04 : 78.00;
  const maxLng = longitudes.length > 0 ? Math.max(...longitudes) + 0.04 : 78.45;

  const getX = (lng: number) => {
    return ((lng - minLng) / (maxLng - minLng)) * dimensions.width;
  };

  const getY = (lat: number) => {
    // Invert Y because SVG coordinates start from top-left
    return (1 - (lat - minLat) / (maxLat - minLat)) * dimensions.height;
  };

  const handleNodeClick = (nodeId: number) => {
    setConfigMenuNode(configMenuNode === nodeId ? null : nodeId);
  };

  const selectAsSource = (id: number) => {
    setSourceNode(id);
    if (targetNode === id) setTargetNode(null);
    setConfigMenuNode(null);
  };

  const selectAsTarget = (id: number) => {
    setTargetNode(id);
    if (sourceNode === id) setSourceNode(null);
    setConfigMenuNode(null);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Header Panel */}
      <div className="flex flex-wrap items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 gap-2 z-10">
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="font-sans font-medium text-sm text-slate-100 uppercase tracking-wider">
            Interactive GIS Simulator
          </span>
        </div>

        <div className="flex items-center space-x-3 text-xs text-slate-300">
          {/* Wind Info */}
          <div className="flex items-center bg-slate-950/60 px-2.5 py-1.5 rounded-md border border-slate-800">
            <Compass
              className="w-4 h-4 mr-1.5 text-orange-400 transition-transform"
              style={{ transform: `rotate(${windAngle}deg)` }}
            />
            <span>
              Wind: <strong className="text-orange-400">{windSpeed} km/h</strong> from {windAngle}°
            </span>
          </div>

          <button
            onClick={onReset}
            className="flex items-center bg-slate-800 hover:bg-slate-700 active:bg-slate-600 px-2.5 py-1.5 rounded-md border border-slate-700 font-medium text-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" />
            Reset State
          </button>
        </div>
      </div>

      {/* Main Map Canvas Area */}
      <div ref={containerRef} className="relative flex-1 w-full h-full min-h-[350px]">
        {/* Dynamic Wind Grid Overlay Background (Simulates direction) */}
        <div className="absolute inset-0 pointer-events-none opacity-10 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,_transparent_1px),_linear-gradient(90deg,_rgba(255,255,255,0.05)_1px,_transparent_1px)] bg-[size:20px_20px]"></div>

        <svg width="100%" height="100%" className="absolute inset-0 z-0 select-none">
          {/* SVG Definitions for arrows and markers */}
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
            <marker id="arrow-selected" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#22c55e" />
            </marker>
            <linearGradient id="fire-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Render Fire Hazard Spread Vectors from Active Fires */}
          {nodes
            .filter((n) => n.status === "Active Fire")
            .map((fireNode) => {
              const fx = getX(fireNode.lng);
              const fy = getY(fireNode.lat);
              
              // Wind projection vector length
              const len = windSpeed * 2.0;
              const angleRad = ((windAngle - 90) * Math.PI) / 180; // offset to math coords
              const wx = fx + Math.cos(angleRad) * len;
              const wy = fy + Math.sin(angleRad) * len;

              return (
                <g key={`plume-${fireNode.id}`}>
                  {/* Fire plume sweep area */}
                  <path
                    d={`M ${fx} ${fy} L ${wx - Math.sin(angleRad)*40} ${wy + Math.cos(angleRad)*40} L ${wx + Math.sin(angleRad)*40} ${wy - Math.cos(angleRad)*40} Z`}
                    fill="url(#fire-grad)"
                    className="animate-pulse"
                  />
                  {/* Wind Direction arrow from fire center */}
                  <line
                    x1={fx}
                    y1={fy}
                    x2={wx}
                    y2={wy}
                    stroke="#ef4444"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    markerEnd="url(#arrow)"
                    opacity="0.6"
                  />
                </g>
              );
            })}

          {/* Render Edges (Roads) */}
          {edges.map((edge) => {
            const source = nodes.find((n) => n.id === edge.source)!;
            const target = nodes.find((n) => n.id === edge.target)!;
            if (!source || !target) return null;

            const x1 = getX(source.lng);
            const y1 = getY(source.lat);
            const x2 = getX(target.lng);
            const y2 = getY(target.lat);

            // Is this edge part of the computed safest path?
            const isPathSelected = selectedEdges.includes(edge.id);

            // Determine line coloring
            let strokeColor = "stroke-slate-700";
            let strokeWidth = "2.5";
            let dashArray = "";

            if (edge.isBlocked) {
              strokeColor = "stroke-rose-600";
              strokeWidth = "3";
              dashArray = "5,3";
            } else if (isPathSelected) {
              strokeColor = "stroke-emerald-400";
              strokeWidth = "5";
            } else {
              // Color based on risk
              const risk = edge.dynamicRisk ?? edge.baseRisk;
              if (risk > 0.7) {
                strokeColor = "stroke-amber-600";
              } else if (risk > 0.4) {
                strokeColor = "stroke-yellow-600";
              } else {
                strokeColor = "stroke-slate-700 hover:stroke-slate-500";
              }
            }

            return (
              <g key={edge.id} className="cursor-pointer">
                {/* Invisible wide mouse catcher line for easier clicking */}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="transparent"
                  strokeWidth="15"
                  onMouseEnter={() => setHoverEdge(edge)}
                  onMouseLeave={() => setHoverEdge(null)}
                  onClick={() => onToggleBlockage(edge.id, !edge.isBlocked)}
                />

                {/* Visible Road */}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  className={`${strokeColor} transition-all duration-300`}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dashArray}
                  strokeLinecap="round"
                />

                {/* Edge Risk Indicator Circle in the Center of normal roads */}
                {!edge.isBlocked && !isPathSelected && (
                  <circle
                    cx={(x1 + x2) / 2}
                    cy={(y1 + y2) / 2}
                    r="4"
                    className={`${
                      (edge.dynamicRisk ?? edge.baseRisk) > 0.6
                        ? "fill-orange-500 animate-pulse"
                        : "fill-slate-600"
                    }`}
                  />
                )}
              </g>
            );
          })}

          {/* Render Nodes (Locations) */}
          {nodes.map((node) => {
            const nx = getX(node.lng);
            const ny = getY(node.lat);

            // Node states
            const isSource = sourceNode === node.id;
            const isTarget = targetNode === node.id;
            const isPathNode = selectedPath.includes(node.id);

            // Determine ring size and colors
            let fillClass = "fill-slate-800 stroke-slate-500";
            let pulseRing = null;

            if (node.status === "Active Fire") {
              fillClass = "fill-rose-600 stroke-rose-400";
              pulseRing = <circle cx={nx} cy={ny} r="18" fill="none" stroke="#ef4444" strokeWidth="2" className="animate-ping opacity-25" />;
            } else if (node.status === "Threatened") {
              fillClass = "fill-amber-500 stroke-amber-400";
            } else if (node.status === "Safe") {
              fillClass = "fill-emerald-500 stroke-emerald-400";
            }

            let borderStroke = "stroke-slate-300";
            let strokeWidth = "2";
            let radius = "8";

            if (isSource) {
              borderStroke = "stroke-blue-400";
              strokeWidth = "4";
              radius = "11";
            } else if (isTarget) {
              borderStroke = "stroke-purple-400";
              strokeWidth = "4";
              radius = "11";
            } else if (isPathNode) {
              borderStroke = "stroke-emerald-300";
              strokeWidth = "3";
              radius = "9";
            }

            return (
              <g key={node.id} className="cursor-pointer">
                {pulseRing}

                {/* Node Outer Circle Catcher */}
                <circle
                  cx={nx}
                  cy={ny}
                  r="22"
                  fill="transparent"
                  onMouseEnter={() => setHoverNode(node)}
                  onMouseLeave={() => setHoverNode(null)}
                  onClick={() => handleNodeClick(node.id)}
                />

                {/* Node Core visual */}
                <circle
                  cx={nx}
                  cy={ny}
                  r={radius}
                  className={`${fillClass} ${borderStroke} transition-all duration-300`}
                  strokeWidth={strokeWidth}
                />

                {/* Node Label (Condensed on map) */}
                <text
                  x={nx}
                  y={ny - 15}
                  textAnchor="middle"
                  className="font-mono text-[10px] font-bold fill-slate-200 pointer-events-none drop-shadow-md select-none bg-slate-900/95"
                >
                  {node.name.split(" ")[0]} {/* First word only for layout */}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Dynamic Tooltip */}
        {hoverNode && (
          <div
            className="absolute z-20 bg-slate-900/95 border border-slate-700 text-slate-100 p-3 rounded-lg shadow-xl pointer-events-none text-xs w-48 font-mono"
            style={{
              left: `${Math.min(getX(hoverNode.lng) + 15, dimensions.width - 210)}px`,
              top: `${Math.min(getY(hoverNode.lat) - 50, dimensions.height - 130)}px`,
            }}
          >
            <div className="font-sans font-bold text-slate-200 border-b border-slate-800 pb-1 mb-1.5 flex justify-between items-center">
              <span>{hoverNode.name}</span>
              {hoverNode.status === "Active Fire" && <Flame className="w-3.5 h-3.5 text-rose-500 animate-pulse" />}
              {hoverNode.status === "Threatened" && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
              {hoverNode.status === "Safe" && <Shield className="w-3.5 h-3.5 text-emerald-500" />}
            </div>
            <p className="flex justify-between">
              <span>Lat/Lng:</span>
              <span className="text-slate-300">{hoverNode.lat.toFixed(3)}, {hoverNode.lng.toFixed(3)}</span>
            </p>
            <p className="flex justify-between">
              <span>Status:</span>
              <span className={
                hoverNode.status === "Active Fire" ? "text-rose-400 font-bold" :
                hoverNode.status === "Threatened" ? "text-amber-400" : "text-emerald-400"
              }>{hoverNode.status}</span>
            </p>
            <p className="flex justify-between">
              <span>Elevation:</span>
              <span className="text-slate-300">{hoverNode.elevation}m</span>
            </p>
            <p className="flex justify-between">
              <span>Fuel Load:</span>
              <span className="text-slate-300">{(hoverNode.fuelLoad * 100).toFixed(0)}%</span>
            </p>
          </div>
        )}

        {/* Edge Tooltip */}
        {hoverEdge && (
          <div
            className="absolute z-20 bg-slate-900/95 border border-slate-700 text-slate-100 p-2.5 rounded-lg shadow-xl pointer-events-none text-xs w-52 font-mono"
            style={{
              left: `${Math.min((getX(nodes.find(n => n.id === hoverEdge.source)!.lng) + getX(nodes.find(n => n.id === hoverEdge.target)!.lng)) / 2 + 10, dimensions.width - 220)}px`,
              top: `${Math.min((getY(nodes.find(n => n.id === hoverEdge.source)!.lat) + getY(nodes.find(n => n.id === hoverEdge.target)!.lat)) / 2 - 30, dimensions.height - 110)}px`,
            }}
          >
            <div className="font-sans font-bold text-slate-200 border-b border-slate-800 pb-1 mb-1.5">
              Road segment ID: {hoverEdge.id}
            </div>
            <p className="flex justify-between">
              <span>Distance:</span>
              <span className="text-slate-300">{hoverEdge.distance} km</span>
            </p>
            <p className="flex justify-between">
              <span>Slope Grade:</span>
              <span className={hoverEdge.baseSlope > 4 ? "text-rose-400" : "text-slate-300"}>
                {hoverEdge.baseSlope}% {hoverEdge.baseSlope > 0 ? "Uphill" : "Downhill"}
              </span>
            </p>
            <p className="flex justify-between">
              <span>Base Hazard:</span>
              <span className="text-slate-300">{(hoverEdge.baseRisk * 100).toFixed(0)}%</span>
            </p>
            <p className="flex justify-between font-bold">
              <span>Dynamic Risk:</span>
              <span className={hoverEdge.isBlocked ? "text-rose-500" : "text-orange-400"}>
                {hoverEdge.isBlocked ? "BLOCKED" : `${((hoverEdge.dynamicRisk ?? hoverEdge.baseRisk) * 100).toFixed(1)}%`}
              </span>
            </p>
          </div>
        )}

        {/* Node Configuration / Interaction Context Menu */}
        {configMenuNode !== null && (() => {
          const node = nodes.find((n) => n.id === configMenuNode)!;
          if (!node) return null;
          return (
            <div
              className="absolute z-30 bg-slate-900 border border-slate-700 p-3 rounded-lg shadow-2xl w-52 font-sans"
              style={{
                left: `${Math.min(getX(node.lng) + 15, dimensions.width - 220)}px`,
                top: `${Math.min(getY(node.lat) - 10, dimensions.height - 180)}px`,
              }}
            >
              <div className="text-slate-200 text-xs font-bold mb-2 pb-1 border-b border-slate-800">
                Configure: {node.name}
              </div>
              <div className="space-y-1 text-[11px]">
                <button
                  onClick={() => selectAsSource(node.id)}
                  className={`w-full text-left py-1 px-2 rounded hover:bg-slate-800 transition-colors flex justify-between ${
                    sourceNode === node.id ? "text-blue-400 font-bold bg-blue-950/40" : "text-slate-300"
                  }`}
                >
                  <span>Set Evacuation Origin</span>
                  <span>[A]</span>
                </button>
                <button
                  onClick={() => selectAsTarget(node.id)}
                  className={`w-full text-left py-1 px-2 rounded hover:bg-slate-800 transition-colors flex justify-between ${
                    targetNode === node.id ? "text-purple-400 font-bold bg-purple-950/40" : "text-slate-300"
                  }`}
                >
                  <span>Set Safe Shelter Exit</span>
                  <span>[B]</span>
                </button>

                <div className="pt-2 mt-2 border-t border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 font-mono">
                    Emergency Condition:
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      onClick={() => {
                        onUpdateNodeStatus(node.id, "Safe");
                        setConfigMenuNode(null);
                      }}
                      className={`py-1 rounded text-center font-mono font-bold text-[9px] border ${
                        node.status === "Safe"
                          ? "bg-emerald-950/40 text-emerald-400 border-emerald-800"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800"
                      }`}
                    >
                      Safe
                    </button>
                    <button
                      onClick={() => {
                        onUpdateNodeStatus(node.id, "Threatened");
                        setConfigMenuNode(null);
                      }}
                      className={`py-1 rounded text-center font-mono font-bold text-[9px] border ${
                        node.status === "Threatened"
                          ? "bg-amber-950/40 text-amber-400 border-amber-800"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800"
                      }`}
                    >
                      Warn
                    </button>
                    <button
                      onClick={() => {
                        onUpdateNodeStatus(node.id, "Active Fire");
                        setConfigMenuNode(null);
                      }}
                      className={`py-1 rounded text-center font-mono font-bold text-[9px] border ${
                        node.status === "Active Fire"
                          ? "bg-rose-950/40 text-rose-400 border-rose-800 animate-pulse"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800"
                      }`}
                    >
                      Fire
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setConfigMenuNode(null)}
                className="w-full text-center mt-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[10px] text-slate-400 font-medium transition-colors border border-slate-700"
              >
                Close Menu
              </button>
            </div>
          );
        })()}
      </div>

      {/* Map Legend */}
      <div className="px-4 py-3 bg-slate-900/90 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-sans text-slate-300 z-10">
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border border-emerald-300 flex-shrink-0"></span>
          <span>Safe Exit / Shelter</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded-full bg-amber-500 border border-amber-300 flex-shrink-0"></span>
          <span>Threatened Sector</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3.5 h-3.5 rounded-full bg-rose-500 border border-rose-300 animate-pulse flex-shrink-0"></span>
          <span>Active Wildfire</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-5 h-1 bg-emerald-400 inline-block rounded flex-shrink-0"></span>
          <span>Evacuation Corridor</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-5 h-1 bg-slate-700 inline-block rounded flex-shrink-0"></span>
          <span>Open Road Segment</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-5 h-1 border-t-2 border-dashed border-rose-600 inline-block flex-shrink-0"></span>
          <span className="text-rose-400 font-medium">Road Blockage</span>
        </div>
        <div className="flex items-center space-x-2 col-span-2">
          <HelpCircle className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
          <span>Click location to configure Origin/Destination or fire status. Click road to toggle blockages.</span>
        </div>
      </div>
    </div>
  );
};

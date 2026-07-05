import React, { useState } from "react";
import { BenchmarkResponse } from "../types";
import { Zap, Cpu, Flame, Database, Loader2, ArrowRight } from "lucide-react";

export const Benchmarker: React.FC = () => {
  const [selectedSize, setSelectedSize] = useState<number>(1000000);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BenchmarkResponse | null>({
    rowCount: 1000000,
    cpuTimeSecs: 4.85,
    gpuTimeSecs: 0.105,
    speedupFactor: 46.2,
    gpuThroughput: 9.52,
    cpuThroughput: 0.21,
  });

  const rowOptions = [
    { label: "10,000 Rows (Small scale)", value: 10000, desc: "Testing overhead latency" },
    { label: "100,000 Rows (Medium scale)", value: 100000, desc: "Testing baseline gains" },
    { label: "1,000,000 Rows (Giga scale)", value: 1000000, desc: "Standard VIIRS hourly cache" },
    { label: "5,000,000 Rows (Enterprise)", value: 5000000, desc: "Multi-satellite fusion" },
    { label: "10,000,000 Rows (Extreme)", value: 10000000, desc: "Full seasonal historic data" },
  ];

  const handleRunBenchmark = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/simulation/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rowCount: selectedSize }),
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Block */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <h3 className="font-sans font-bold text-base text-slate-100 flex items-center mb-2">
          <Zap className="w-5 h-5 mr-2 text-yellow-400" />
          NVIDIA cuDF GPU ETL Benchmarking Engine
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Wildfire evacuation routing relies on real-time spatial transformations (calculating Haversine distances to communities, joining elevation rasters, and calculating wind angles) across millions of satellite rows. In CPU-only infrastructures, this creates massive bottlenecks.
          <br className="mb-1" />
          NVIDIA RAPIDS <code className="text-emerald-400">cuDF</code> binds directly to GPU memory pools, allowing parallel data preprocessing that scales quadratically with dataset size.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Control Panel */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
          <div>
            <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
              Select Dataset Size:
            </label>
            <div className="space-y-2">
              {rowOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setSelectedSize(opt.value)}
                  className={`w-full text-left p-3 rounded-lg border text-xs transition-all flex justify-between items-center ${
                    selectedSize === opt.value
                      ? "bg-orange-500/10 border-orange-500 text-orange-400"
                      : "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300"
                  }`}
                >
                  <div>
                    <div className="font-bold">{opt.label}</div>
                    <div className="text-[10px] text-slate-500">{opt.desc}</div>
                  </div>
                  <Database className={`w-4 h-4 ${selectedSize === opt.value ? "text-orange-400" : "text-slate-600"}`} />
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleRunBenchmark}
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:opacity-50 text-slate-950 font-bold py-3 rounded-lg text-xs transition-colors flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Compiling CUDA Kernels...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                <span>Compute GPU Speedup</span>
              </>
            )}
          </button>
        </div>

        {/* Right Dashboard Results */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-col justify-between">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 space-y-3">
              <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
              <div className="text-center">
                <p className="text-sm font-bold text-slate-200">Processing Spatial ETL Pipelines...</p>
                <p className="text-xs text-slate-500 font-mono">Simulating RAPIDS memory pooling & CUDA haversine grids</p>
              </div>
            </div>
          ) : result ? (
            <div className="space-y-6">
              {/* Giant Metric Banner */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-center relative overflow-hidden">
                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                    Dataset Size Tested
                  </div>
                  <div className="text-xl font-bold font-mono text-slate-200">
                    {result.rowCount.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Satellite Points</div>
                </div>

                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-center relative overflow-hidden">
                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                    NVIDIA GPU Speedup
                  </div>
                  <div className="text-2xl font-bold font-mono text-emerald-400">
                    {result.speedupFactor}x
                  </div>
                  <div className="text-[10px] text-emerald-500/80 mt-1 font-bold">FASTER WITH GPU</div>
                </div>

                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-center relative overflow-hidden">
                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                    CUDA Throughput
                  </div>
                  <div className="text-xl font-bold font-mono text-cyan-400">
                    {result.gpuThroughput} M
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Rows processed / sec</div>
                </div>
              </div>

              {/* Graphical representation */}
              <div className="space-y-4">
                <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                  ETL Execution Time Comparison:
                </h4>

                {/* CPU Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center text-slate-300">
                      <Cpu className="w-4 h-4 mr-1.5 text-slate-500" />
                      CPU Execution (Pandas)
                    </span>
                    <span className="font-mono text-slate-400">{result.cpuTimeSecs} seconds</span>
                  </div>
                  <div className="w-full h-5 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 flex items-center pr-3">
                    <div className="bg-slate-700 h-full transition-all duration-500" style={{ width: "100%" }}></div>
                    <span className="text-[10px] font-mono text-slate-500 ml-2">Base</span>
                  </div>
                </div>

                {/* GPU Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center text-emerald-400 font-bold">
                      <Zap className="w-4 h-4 mr-1.5 text-emerald-400" />
                      GPU Execution (NVIDIA cuDF)
                    </span>
                    <span className="font-mono text-emerald-400 font-bold">{result.gpuTimeSecs} seconds</span>
                  </div>
                  <div className="w-full h-5 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 flex items-center pr-3">
                    <div
                      className="bg-emerald-500 h-full transition-all duration-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                      style={{ width: `${Math.max(2, (result.gpuTimeSecs / result.cpuTimeSecs) * 100)}%` }}
                    ></div>
                    <span className="text-[10px] font-mono text-emerald-400 ml-2 font-bold">
                      {(result.cpuTimeSecs / result.gpuTimeSecs).toFixed(1)}x faster
                    </span>
                  </div>
                </div>
              </div>

              {/* Architecture Note */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-400 space-y-1">
                <div className="text-slate-300 font-bold text-xs mb-1">
                  Architectural Insights (NVIDIA G2 GPU):
                </div>
                {result.rowCount <= 10000 ? (
                  <p className="text-orange-300">
                    ⚠️ At small scales (&lt; 10,000 rows), PCI-Express bus transfer overhead dominates. Loading data onto the GPU memory takes longer than the actual processing, demonstrating why batching or scaling up is essential for CUDA workflows.
                  </p>
                ) : (
                  <p className="text-emerald-300/90">
                    🚀 Massive GPU speedup! At {result.rowCount.toLocaleString()} rows, parallel spatial computations utilize 2,304 CUDA cores inside the NVIDIA G2 instance. Zero-copy transfers bypass standard file read-write delays entirely, allowing real-time GIS updates.
                  </p>
                )}
                <div className="flex justify-between items-center pt-1.5 border-t border-slate-800 text-[10px] text-slate-500 mt-1">
                  <span>Device: NVIDIA Tensor Core G2 GPU</span>
                  <span>Unified Memory Pool: RMM (Active)</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-20 text-slate-500 text-xs font-mono">
              Select a size on the left and run benchmark to see metrics.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from "react";
import { TrainingResponse } from "../types";
import { Sliders, Cpu, Activity, Play, CheckCircle2, Loader2, Award } from "lucide-react";

export const MLTrainer: React.FC = () => {
  const [learningRate, setLearningRate] = useState<number>(0.1);
  const [maxDepth, setMaxDepth] = useState<number>(6);
  const [nEstimators, setNEstimators] = useState<number>(100);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrainingResponse | null>({
    hyperparameters: { learningRate: 0.1, maxDepth: 6, nEstimators: 100 },
    epochs: [
      { iteration: 1, trainLoss: 0.693, valLoss: 0.693 },
      { iteration: 10, trainLoss: 0.521, valLoss: 0.534 },
      { iteration: 25, trainLoss: 0.384, valLoss: 0.402 },
      { iteration: 50, trainLoss: 0.210, valLoss: 0.245 },
      { iteration: 75, trainLoss: 0.115, valLoss: 0.168 },
      { iteration: 100, trainLoss: 0.082, valLoss: 0.124 },
    ],
    metrics: {
      accuracy: 0.945,
      rocAuc: 0.978,
      precision: 0.938,
      recall: 0.952,
      f1: 0.945,
    },
    confusionMatrix: {
      truePositive: 428,
      falseNegative: 22,
      trueNegative: 517,
      falsePositive: 33,
    },
    trainingBenchmark: {
      cpuSecs: 24.5,
      gpuSecs: 1.12,
      speedup: 21.9,
    },
  });

  const handleTrainModel = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/simulation/train", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lr: learningRate, depth: maxDepth, estimators: nEstimators }),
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
      {/* Introduction Banner */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <h3 className="font-sans font-bold text-base text-slate-100 flex items-center mb-2">
          <Activity className="w-5 h-5 mr-2 text-rose-500 animate-pulse" />
          NVIDIA cuML GPU-Accelerated XGBoost Classifier
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Evacuation routers must know the rate of wildfire boundary progression. In our ML pipeline, we feed BigQuery satellite data (VIIRS 375m) and meteorological logs into a highly optimized gradient boosted tree classifier. 
          Using <code className="text-rose-400 font-bold">cuML's XGBoost</code>, training completes in milliseconds on GPUs, allowing rapid hyperparameter grid searches directly on live data.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hyperparameter Inputs */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-6 flex flex-col justify-between">
          <div className="space-y-5">
            <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider flex items-center border-b border-slate-800 pb-2">
              <Sliders className="w-4 h-4 mr-1.5 text-orange-400" />
              cuML Hyperparameters:
            </h4>

            {/* Learning Rate Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">Learning Rate (eta)</span>
                <span className="text-orange-400 font-bold">{learningRate}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.5"
                step="0.01"
                value={learningRate}
                onChange={(e) => setLearningRate(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>0.01 (Slow)</span>
                <span>0.5 (Aggressive)</span>
              </div>
            </div>

            {/* Max Tree Depth Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">Max Tree Depth</span>
                <span className="text-orange-400 font-bold">{maxDepth}</span>
              </div>
              <input
                type="range"
                min="3"
                max="12"
                step="1"
                value={maxDepth}
                onChange={(e) => setMaxDepth(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>3 (Underfit)</span>
                <span>12 (Overfit)</span>
              </div>
            </div>

            {/* Estimators Input */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">Boosting Iterations</span>
                <span className="text-orange-400 font-bold">{nEstimators}</span>
              </div>
              <input
                type="range"
                min="10"
                max="300"
                step="10"
                value={nEstimators}
                onChange={(e) => setNEstimators(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>10 iterations</span>
                <span>300 iterations</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleTrainModel}
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:opacity-50 text-slate-950 font-bold py-3 rounded-lg text-xs transition-colors flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>CUDA Memory Pooling...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Train on NVIDIA GPU</span>
              </>
            )}
          </button>
        </div>

        {/* Training Results Dashboard */}
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-xl flex flex-col items-center justify-center min-h-[350px] space-y-3">
              <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
              <div className="text-center font-mono">
                <p className="text-sm font-bold text-slate-200">Fitting XGBoost Gradient Boosting Forest...</p>
                <p className="text-xs text-slate-500">Allocating DeviceQuantileDMatrix structures on Tensor Cores</p>
              </div>
            </div>
          ) : result ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Metrics Column */}
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
                <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider flex items-center border-b border-slate-800 pb-2">
                  <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-400" />
                  Model Accuracy Metrics:
                </h4>

                <div className="space-y-3.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">ROC-AUC Score</span>
                    <span className="font-mono text-sm font-bold text-cyan-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {result.metrics.rocAuc}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Total F1-Score</span>
                    <span className="font-mono text-sm font-bold text-emerald-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {result.metrics.f1}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Classification Accuracy</span>
                    <span className="font-mono text-sm font-bold text-slate-200 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {result.metrics.accuracy}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Precision</span>
                    <span className="font-mono text-sm text-slate-300">
                      {result.metrics.precision}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Recall (Sensitivity)</span>
                    <span className="font-mono text-sm text-slate-300">
                      {result.metrics.recall}
                    </span>
                  </div>
                </div>

                {/* Training benchmark logs */}
                <div className="mt-4 p-3 bg-slate-950 border border-slate-800 rounded-lg text-[10px] font-mono text-slate-400 space-y-1">
                  <div className="text-slate-300 font-bold mb-1">
                    Fitting Speed comparison:
                  </div>
                  <div className="flex justify-between">
                    <span>CPU Fit (scikit-learn):</span>
                    <span>{result.trainingBenchmark.cpuSecs}s</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-400">
                    <span>NVIDIA GPU Fit (cuML):</span>
                    <span>{result.trainingBenchmark.gpuSecs}s</span>
                  </div>
                  <div className="flex justify-between text-yellow-400 font-bold border-t border-slate-800 pt-1 mt-1">
                    <span>XGBoost Speedup Gain:</span>
                    <span>{result.trainingBenchmark.speedup}x Faster</span>
                  </div>
                </div>
              </div>

              {/* Confusion Matrix Column */}
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
                <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider flex items-center border-b border-slate-800 pb-2">
                  <Award className="w-4 h-4 mr-1.5 text-cyan-400" />
                  Validation Confusion Matrix:
                </h4>

                {/* Matrix structure */}
                <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono">
                  {/* True Negatives */}
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                    <div className="text-emerald-400 font-bold text-sm">
                      {result.confusionMatrix.trueNegative}
                    </div>
                    <div className="text-[9px] text-slate-500 uppercase mt-1">True Negative</div>
                    <div className="text-[8px] text-slate-400">Correctly Predicted Safe</div>
                  </div>

                  {/* False Positives */}
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                    <div className="text-rose-500 font-bold text-sm">
                      {result.confusionMatrix.falsePositive}
                    </div>
                    <div className="text-[9px] text-slate-500 uppercase mt-1">False Positive</div>
                    <div className="text-[8px] text-slate-400">Safe, Flagged At Risk</div>
                  </div>

                  {/* False Negatives */}
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                    <div className="text-rose-500 font-bold text-sm">
                      {result.confusionMatrix.falseNegative}
                    </div>
                    <div className="text-[9px] text-slate-500 uppercase mt-1">False Negative</div>
                    <div className="text-[8px] text-slate-400">At Risk, Flagged Safe</div>
                  </div>

                  {/* True Positives */}
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                    <div className="text-emerald-400 font-bold text-sm">
                      {result.confusionMatrix.truePositive}
                    </div>
                    <div className="text-[9px] text-slate-500 uppercase mt-1">True Positive</div>
                    <div className="text-[8px] text-slate-400">Correctly Predicted Hazard</div>
                  </div>
                </div>

                {/* Training Loss Converge Chart (SVG representation) */}
                <div className="space-y-1 pt-2">
                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex justify-between">
                    <span>Validation Loss Convergence</span>
                    <span className="text-slate-400">Best: {result.epochs[result.epochs.length - 1].valLoss}</span>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2 h-20 flex items-end justify-between space-x-1">
                    {result.epochs.map((ep) => {
                      const maxLoss = 0.7;
                      const heightPercent = ((maxLoss - ep.valLoss) / maxLoss) * 100;
                      return (
                        <div key={ep.iteration} className="flex-1 flex flex-col items-center">
                          <div className="text-[8px] font-mono text-slate-500 mb-1">{ep.valLoss}</div>
                          <div
                            className="w-full bg-cyan-500/60 hover:bg-cyan-400 rounded-t transition-all"
                            style={{ height: `${Math.max(5, heightPercent)}px` }}
                          ></div>
                          <div className="text-[8px] font-mono text-slate-500 mt-1">It.{ep.iteration}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-xl flex items-center justify-center min-h-[350px] text-slate-500 font-mono text-xs">
              Configure hyperparameters and click train to proceed.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

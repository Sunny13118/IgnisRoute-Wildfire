export interface Node {
  id: number;
  name: string;
  lat: number;
  lng: number;
  status: "Safe" | "Threatened" | "Active Fire";
  fuelLoad: number;
  elevation: number;
}

export interface Edge {
  id: string;
  source: number;
  target: number;
  distance: number;
  baseSlope: number;
  baseRisk: number;
  dynamicRisk?: number;
  isBlocked?: boolean;
}

export interface RouteResponse {
  pathExists: boolean;
  path: number[];
  pathEdges: string[];
  totalDistance: number;
  avgRisk: number;
  alpha: number;
  benchmark: {
    cpuTimeMs: number;
    gpuTimeMs: number;
    speedup: number;
  };
}

export interface BenchmarkResponse {
  rowCount: number;
  cpuTimeSecs: number;
  gpuTimeSecs: number;
  speedupFactor: number;
  gpuThroughput: number;
  cpuThroughput: number;
}

export interface Epoch {
  iteration: number;
  trainLoss: number;
  valLoss: number;
}

export interface TrainingResponse {
  hyperparameters: {
    learningRate: number;
    maxDepth: number;
    nEstimators: number;
  };
  epochs: Epoch[];
  metrics: {
    accuracy: number;
    rocAuc: number;
    precision: number;
    recall: number;
    f1: number;
  };
  confusionMatrix: {
    truePositive: number;
    falseNegative: number;
    trueNegative: number;
    falsePositive: number;
  };
  trainingBenchmark: {
    cpuSecs: number;
    gpuSecs: number;
    speedup: number;
  };
}

export interface SimulationState {
  activeState?: string;
  nodes: Node[];
  edges: Edge[];
  activeBlockages: string[];
  windAngle: number;
  windSpeed: number;
  temperature?: number;
  humidity?: number;
  lastWeatherUpdate?: string;
  isRealTimeWeatherActive?: boolean;
  indiaStatesWeather?: IndiaStateWeather[];
}

export interface IndiaStateWeather {
  state: string;
  capital: string;
  latitude: number;
  longitude: number;
  temperature: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  condition: string;
}


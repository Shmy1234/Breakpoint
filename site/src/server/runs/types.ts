export interface DependencyEdge {
  Caller: string;
  Callee: string;
  Calls: number;
  Failures: number;
  Mutates: boolean;
  Idempotent: boolean;
}

export interface DependencyGraph {
  Services: string[];
  Edges: DependencyEdge[];
}

export interface FaultSpec {
  Caller: string;
  Callee: string;
  Kind: string;
}

export interface ViolationRecord {
  Invariant: string;
  Detail: string;
}

export interface ExperimentRecord {
  Fault: FaultSpec;
  Violations: ViolationRecord[] | null;
}

export interface OrderRecord {
  ID: string;
  SKU: string;
  Qty: number;
}

export interface ReductionStep {
  count: number;
  orders: string[];
}

export interface MinimizedFailure {
  invariant: string;
  detail: string;
  trigger: FaultSpec;
  originalOrders: OrderRecord[];
  minimalOrders: OrderRecord[];
  minimalFaults: FaultSpec[];
  command: string;
  reductionSteps: ReductionStep[];
}

export interface StrategyComparison {
  Strategy: string;
  Seeds: number;
  Found: number;
  MeanToFirst: number;
  MeanDistinct: number;
}

export interface BaselineSpan {
  traceId: string;
  spanId: string;
  parentSpanId: string;
  caller: string;
  callee: string;
  name: string;
  startTimeUnixNano: number;
  durationNano: number;
  mutates: boolean;
  idempotent: boolean;
  status: string;
}

export interface BreakpointRun {
  id: string;
  title: string;
  kind: string;
  seed: number;
  strategy: string;
  budget: number;
  orderCount: number;
  experimentsRun: number;
  firstFailureIndex: number | null;
  distinctFailures: number;
  graph: DependencyGraph;
  experiments: ExperimentRecord[];
  failures: MinimizedFailure[];
  comparison: StrategyComparison[];
  comparisonBudget: number;
  baselineSpans: BaselineSpan[];
  cliCommand: string;
  cliOutput?: string[];
}

export interface RunSummary {
  id: string;
  title: string;
  seed: number;
  strategy: string;
  budget: number;
  orderCount: number;
  experimentsRun: number;
  firstFailureIndex: number | null;
  distinctFailures: number;
  kind: string;
}

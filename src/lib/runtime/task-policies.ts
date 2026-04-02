export const QUANT_TASK_KINDS = [
  'portfolio_sync',
  'ai_digest',
  'risk_snapshot',
  'alert_evaluation',
] as const;

export type QuantTaskKind = (typeof QUANT_TASK_KINDS)[number];

export const QUANT_TASK_STATUSES = [
  'queued',
  'running',
  'completed',
  'failed',
  'cancelled',
] as const;

export type QuantTaskStatus = (typeof QUANT_TASK_STATUSES)[number];

export type QuantTaskQueue = 'portfolio' | 'analysis' | 'alerts';
export type QuantTaskSensitivity = 'credentialed' | 'financial' | 'notification';

export interface QuantTaskPolicy {
  kind: QuantTaskKind;
  displayName: string;
  description: string;
  queue: QuantTaskQueue;
  defaultMaxAttempts: number;
  requiresFreshPortfolio: boolean;
  storesAiOutput: boolean;
  sensitivity: QuantTaskSensitivity;
  stepLabels: readonly string[];
}

export const QUANT_TASK_POLICIES: Record<QuantTaskKind, QuantTaskPolicy> = {
  portfolio_sync: {
    kind: 'portfolio_sync',
    displayName: 'Portfolio Sync',
    description: 'Fetches exchange balances, prices holdings, and persists a fresh snapshot.',
    queue: 'portfolio',
    defaultMaxAttempts: 2,
    requiresFreshPortfolio: false,
    storesAiOutput: false,
    sensitivity: 'credentialed',
    stepLabels: ['load_connection', 'fetch_balances', 'price_assets', 'persist_snapshot'],
  },
  ai_digest: {
    kind: 'ai_digest',
    displayName: 'AI Digest',
    description: 'Builds a market-aware digest from the latest snapshot and context inputs.',
    queue: 'analysis',
    defaultMaxAttempts: 2,
    requiresFreshPortfolio: true,
    storesAiOutput: true,
    sensitivity: 'financial',
    stepLabels: ['load_snapshot', 'load_market_context', 'generate_digest', 'persist_digest'],
  },
  risk_snapshot: {
    kind: 'risk_snapshot',
    displayName: 'Risk Snapshot',
    description: 'Computes volatility and exposure metrics for the portfolio dashboard.',
    queue: 'analysis',
    defaultMaxAttempts: 3,
    requiresFreshPortfolio: true,
    storesAiOutput: false,
    sensitivity: 'financial',
    stepLabels: ['load_history', 'calculate_metrics', 'persist_metrics'],
  },
  alert_evaluation: {
    kind: 'alert_evaluation',
    displayName: 'Alert Evaluation',
    description: 'Evaluates user alert rules and emits notifications when thresholds are met.',
    queue: 'alerts',
    defaultMaxAttempts: 3,
    requiresFreshPortfolio: true,
    storesAiOutput: false,
    sensitivity: 'notification',
    stepLabels: ['load_alerts', 'evaluate_thresholds', 'emit_notifications'],
  },
};

export function getQuantTaskPolicy(kind: QuantTaskKind): QuantTaskPolicy {
  return QUANT_TASK_POLICIES[kind];
}

import type { PortfolioData } from '@/lib/exchange/types';
import type { QuantTaskRun } from '@/lib/runtime/task-runs';

export interface SerializedPortfolioData
  extends Omit<PortfolioData, 'lastSyncedAt'> {
  lastSyncedAt: string | Date;
}

export interface PortfolioSyncResponseData {
  portfolio: SerializedPortfolioData;
  taskRun: QuantTaskRun;
}

export function normalizePortfolioData(
  portfolio: SerializedPortfolioData,
): PortfolioData {
  return {
    ...portfolio,
    lastSyncedAt:
      portfolio.lastSyncedAt instanceof Date
        ? portfolio.lastSyncedAt
        : new Date(portfolio.lastSyncedAt),
  };
}

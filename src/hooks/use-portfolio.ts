'use client';

import { useState, useCallback } from 'react';
import { PortfolioData } from '@/lib/exchange/types';
import {
  createQueuedTaskRun,
  markTaskRunFailed,
  markTaskRunRunning,
} from '@/lib/runtime/task-runs';
import {
  normalizePortfolioData,
  type PortfolioSyncResponseData,
} from '@/lib/runtime/portfolio-sync';
import { useAppStore } from '@/stores/app-store';

interface UsePortfolioReturn {
  portfolio: PortfolioData | null;
  loading: boolean;
  error: string | null;
  syncPortfolio: () => Promise<void>;
}

/**
 * Hook to fetch and cache portfolio data.
 * Triggers a sync from the user's connected exchange.
 */
export function usePortfolio(): UsePortfolioReturn {
  const [loading, setLoading] = useState(false);
  const {
    portfolio,
    portfolioError,
    setPortfolio,
    setPortfolioError,
    setTaskRun,
  } = useAppStore();

  const syncPortfolio = useCallback(async () => {
    setLoading(true);
    setPortfolioError(null);

    const queuedRun = createQueuedTaskRun({
      userId: 'local-session',
      kind: 'portfolio_sync',
      metadata: { source: 'dashboard_manual_sync' },
    });
    const runningRun = markTaskRunRunning(queuedRun, {
      message: 'Starting live portfolio sync',
    });
    setTaskRun(runningRun);

    try {
      const response = await fetch('/api/portfolio/sync', {
        method: 'POST',
      });

      const data = (await response.json()) as {
        success: boolean;
        data?: PortfolioSyncResponseData | { taskRun?: typeof runningRun };
        error?: { message?: string };
      };

      if (!data.success) {
        const taskRun = data.data?.taskRun
          ? data.data.taskRun
          : markTaskRunFailed(
              runningRun,
              data.error?.message || 'Failed to sync portfolio',
            );
        setTaskRun(taskRun);
        setPortfolioError(data.error?.message || 'Failed to sync portfolio');
        return;
      }

      const result = data.data as PortfolioSyncResponseData;
      setPortfolio(normalizePortfolioData(result.portfolio));
      setTaskRun(result.taskRun);
    } catch {
      setTaskRun(
        markTaskRunFailed(runningRun, 'Network error. Please try again.', {
          code: 'NETWORK_ERROR',
        }),
      );
      setPortfolioError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [setPortfolio, setPortfolioError, setTaskRun]);

  return { portfolio, loading, error: portfolioError, syncPortfolio };
}

// Demo portfolio data for development/screenshots
export const DEMO_PORTFOLIO: PortfolioData = {
  holdings: [
    {
      symbol: 'BTC',
      coinId: 'bitcoin',
      quantity: 0.00082,
      priceUsd: 87000,
      priceInr: 7308000,
      valueUsd: 71.34,
      valueInr: 5992.56,
      allocationPct: 42.3,
      change24h: 2.15,
    },
    {
      symbol: 'ETH',
      coinId: 'ethereum',
      quantity: 0.012,
      priceUsd: 3200,
      priceInr: 268800,
      valueUsd: 38.4,
      valueInr: 3225.6,
      allocationPct: 22.8,
      change24h: -1.32,
    },
    {
      symbol: 'MATIC',
      coinId: 'matic-network',
      quantity: 45,
      priceUsd: 0.72,
      priceInr: 60.48,
      valueUsd: 32.4,
      valueInr: 2721.6,
      allocationPct: 19.2,
      change24h: 4.56,
    },
    {
      symbol: 'SOL',
      coinId: 'solana',
      quantity: 0.15,
      priceUsd: 176,
      priceInr: 14784,
      valueUsd: 26.4,
      valueInr: 2217.6,
      allocationPct: 15.7,
      change24h: -0.89,
    },
  ],
  totalValueUsd: 168.54,
  totalValueInr: 14157.36,
  totalChange24hPct: 1.42,
  lastSyncedAt: new Date(),
  exchange: 'coindcx',
};

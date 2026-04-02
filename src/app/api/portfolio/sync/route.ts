import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { exchangeConnections, portfolioSnapshots } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { createExchangeClient } from '@/lib/exchange';
import { priceCacheService } from '@/lib/prices/cache';
import { decrypt } from '@/lib/utils/crypto';
import { SYMBOL_TO_COINGECKO } from '@/lib/utils/constants';
import { apiSuccess, apiError, PocketQuantError } from '@/lib/utils/errors';
import { ExchangeHolding, PortfolioData } from '@/lib/exchange/types';
import {
  advanceTaskRunStep,
  createQueuedTaskRun,
  markTaskRunCompleted,
  markTaskRunFailed,
  markTaskRunRunning,
  type QuantTaskRun,
} from '@/lib/runtime/task-runs';
import type { PortfolioSyncResponseData } from '@/lib/runtime/portfolio-sync';

/**
 * POST /api/portfolio/sync
 *
 * Pull latest balances from the user's connected exchange,
 * map to current prices, compute portfolio values, and return
 * the full portfolio data.
 */
export async function POST() {
  let taskRun: QuantTaskRun | null = null;

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return apiError(new PocketQuantError('Unauthorized', 'UNAUTHORIZED', 401));
    }

    const userId = session.user.id;
    taskRun = markTaskRunRunning(
      createQueuedTaskRun({
        userId,
        kind: 'portfolio_sync',
        metadata: { trigger: 'manual' },
      }),
      { message: 'Loading active exchange connection' }
    );

    // Get user's active exchange connection
    const connections = await db
      .select()
      .from(exchangeConnections)
      .where(
        and(
          eq(exchangeConnections.userId, userId),
          eq(exchangeConnections.isActive, true)
        )
      )
      .limit(1);

    if (connections.length === 0) {
      const error = new PocketQuantError(
        'No exchange connected',
        'NO_EXCHANGE',
        400
      );
      const failedRun = markTaskRunFailed(taskRun, error.message, {
        code: error.code,
        retryable: false,
      });
      return apiError(
        error,
        { taskRun: failedRun }
      );
    }

    const connection = connections[0];
    taskRun = advanceTaskRunStep(taskRun, 'load_connection', {
      message: `Loaded ${connection.exchange} connection`,
    });

    // Decrypt API keys (only at sync time)
    const apiKey = decrypt(connection.apiKeyEncrypted);
    const apiSecret = decrypt(connection.apiSecretEncrypted);

    // Create exchange client and fetch balances
    const client = createExchangeClient(connection.exchange, apiKey, apiSecret);
    const balances = await client.getBalances();
    taskRun = advanceTaskRunStep(taskRun, 'fetch_balances', {
      message: `Fetched ${balances.length} balances from ${connection.exchange}`,
    });

    // Map symbols to CoinGecko IDs
    const coinIds = balances
      .map((b) => SYMBOL_TO_COINGECKO[b.symbol])
      .filter(Boolean);

    // Fetch current prices
    const prices = await priceCacheService.getLatestPrices(coinIds);
    const priceMap = new Map(prices.map((p) => [p.coinId, p]));

    // Build portfolio holdings
    let totalValueUsd = 0;
    let totalValueInr = 0;
    const holdings: ExchangeHolding[] = [];

    for (const balance of balances) {
      const coinId = SYMBOL_TO_COINGECKO[balance.symbol];
      if (!coinId) continue;

      const price = priceMap.get(coinId);
      if (!price) continue;

      const valueUsd = balance.total * price.priceUsd;
      const valueInr = balance.total * price.priceInr;

      totalValueUsd += valueUsd;
      totalValueInr += valueInr;

      holdings.push({
        symbol: balance.symbol,
        coinId,
        quantity: balance.total,
        priceUsd: price.priceUsd,
        priceInr: price.priceInr,
        valueUsd,
        valueInr,
        allocationPct: 0, // Computed below
        change24h: price.change24h,
      });
    }

    // Compute allocation percentages
    for (const h of holdings) {
      h.allocationPct = totalValueUsd > 0
        ? (h.valueUsd / totalValueUsd) * 100
        : 0;
    }

    // Sort by value descending
    holdings.sort((a, b) => b.valueUsd - a.valueUsd);
    taskRun = advanceTaskRunStep(taskRun, 'price_assets', {
      message: `Priced ${holdings.length} holdings with market data`,
    });

    // Compute 24h weighted change
    const totalChange24hPct = holdings.reduce(
      (acc, h) => acc + h.change24h * (h.allocationPct / 100),
      0
    );

    const syncedAt = new Date();
    const snapshotDate = syncedAt.toISOString().split('T')[0];

    // Update last synced timestamp on connection
    await db
      .update(exchangeConnections)
      .set({ lastSyncedAt: syncedAt })
      .where(eq(exchangeConnections.id, connection.id));

    // Persist or refresh today's snapshot so downstream digest/risk jobs have a source of truth.
    await db
      .insert(portfolioSnapshots)
      .values({
        userId,
        snapshotDate,
        holdings,
        totalValueUsd: String(totalValueUsd),
        totalValueInr: String(totalValueInr),
        metrics: {},
      })
      .onConflictDoUpdate({
        target: [portfolioSnapshots.userId, portfolioSnapshots.snapshotDate],
        set: {
          holdings,
          totalValueUsd: String(totalValueUsd),
          totalValueInr: String(totalValueInr),
          metrics: {},
        },
      });
    taskRun = advanceTaskRunStep(taskRun, 'persist_snapshot', {
      message: `Saved snapshot for ${snapshotDate}`,
    });

    const portfolio: PortfolioData = {
      holdings,
      totalValueUsd,
      totalValueInr,
      totalChange24hPct,
      lastSyncedAt: syncedAt,
      exchange: connection.exchange,
    };
    const completedRun = markTaskRunCompleted(taskRun, {
      message: 'Portfolio sync completed',
      output: {
        exchange: connection.exchange,
        holdingsCount: holdings.length,
        snapshotDate,
        totalValueInr,
        totalValueUsd,
      },
    });
    const responseData: PortfolioSyncResponseData = {
      portfolio,
      taskRun: completedRun,
    };

    return apiSuccess(responseData);
  } catch (error) {
    if (error instanceof PocketQuantError) {
      return apiError(
        error,
        taskRun
          ? {
              taskRun: markTaskRunFailed(taskRun, error.message, {
                code: error.code,
                retryable: error.statusCode >= 500,
              }),
            }
          : undefined
      );
    }
    console.error('Portfolio sync error:', error);
    const syncError = new PocketQuantError(
      'Failed to sync portfolio',
      'SYNC_ERROR',
      500
    );
    return apiError(
      syncError,
      taskRun
        ? {
            taskRun: markTaskRunFailed(taskRun, syncError.message, {
              code: syncError.code,
            }),
          }
        : undefined
    );
  }
}

'use client';

import { useMemo } from 'react';
import { PortfolioSummary } from '@/components/dashboard/portfolio-summary';
import { HoldingsPieChart } from '@/components/dashboard/holdings-pie-chart';
import { HoldingsTable } from '@/components/dashboard/holdings-table';
import {
  PerformanceChart,
  generateDemoPerformanceData,
} from '@/components/dashboard/performance-chart';
import { DEMO_PORTFOLIO, usePortfolio } from '@/hooks/use-portfolio';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TaskRunPanel } from '@/components/dashboard/task-run-panel';
import { useAppStore } from '@/stores/app-store';
import { AlertCircle, RefreshCw, Zap } from 'lucide-react';

export default function DashboardPage() {
  const { portfolio: livePortfolio, loading, error, syncPortfolio } = usePortfolio();
  const { portfolioMode, setPortfolioMode, taskRuns } = useAppStore();
  const useDemoData = portfolioMode === 'demo';
  const portfolio = useDemoData ? DEMO_PORTFOLIO : livePortfolio;
  const syncTaskRun = taskRuns.portfolio_sync ?? null;

  const performanceData = useMemo(() => {
    if (!useDemoData) return [];
    return generateDemoPerformanceData();
  }, [useDemoData]);

  async function handleSync() {
    setPortfolioMode('live');
    await syncPortfolio();
  }

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Portfolio Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Overview of your crypto portfolio performance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={`cursor-pointer transition-colors ${
              useDemoData
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            }`}
            onClick={() => setPortfolioMode(useDemoData ? 'live' : 'demo')}
          >
            <Zap className="mr-1 h-3 w-3" />
            {useDemoData ? 'Demo Mode' : 'Live Mode'}
          </Badge>
          <Button
            size="sm"
            className="bg-emerald-600 text-white hover:bg-emerald-500"
            disabled={loading}
            onClick={() => void handleSync()}
          >
            <RefreshCw
              className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            {loading ? 'Syncing…' : useDemoData ? 'Switch to Live Sync' : 'Sync Now'}
          </Button>
        </div>
      </div>

      {error && !useDemoData && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <TaskRunPanel
        taskKind="portfolio_sync"
        taskRun={useDemoData ? null : syncTaskRun}
        title={useDemoData ? 'Live Sync Preview' : 'Latest Sync Run'}
        emptyMessage={
          useDemoData
            ? 'Demo data is active. Switch to live mode to fetch balances from your exchange and persist a snapshot.'
            : 'No live sync has run yet. Start one to populate the dashboard with your exchange balances.'
        }
      />

      {/* Summary cards */}
      <PortfolioSummary
        totalValueInr={portfolio?.totalValueInr ?? 0}
        totalValueUsd={portfolio?.totalValueUsd ?? 0}
        change24hPct={portfolio?.totalChange24hPct ?? 0}
        riskScore={null}
        sentiment={null}
      />

      {/* Allocation + Holdings */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Pie chart */}
        <div className="rounded-xl border border-white/10 bg-[#1E293B] p-6 lg:col-span-2">
          <h2 className="mb-4 text-sm font-medium text-slate-400">Allocation</h2>
          <HoldingsPieChart holdings={portfolio?.holdings ?? []} />
        </div>

        {/* Holdings table */}
        <div className="rounded-xl border border-white/10 bg-[#1E293B] p-6 lg:col-span-3">
          <h2 className="mb-4 text-sm font-medium text-slate-400">Holdings</h2>
          <HoldingsTable holdings={portfolio?.holdings ?? []} />
        </div>
      </div>

      {/* Performance chart */}
      <div className="rounded-xl border border-white/10 bg-[#1E293B] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-medium text-slate-400">
            Performance (30 days)
          </h2>
          <div className="flex gap-1">
            {['7d', '30d', '90d'].map((period) => (
              <button
                key={period}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  period === '30d'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
        {useDemoData ? (
          <PerformanceChart data={performanceData} />
        ) : (
          <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#0F172A] text-center text-sm text-slate-500">
            Historical portfolio performance will appear here once daily snapshots accumulate.
          </div>
        )}
      </div>
    </div>
  );
}

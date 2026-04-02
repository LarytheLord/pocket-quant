'use client';

import { TaskRunPanel } from '@/components/dashboard/task-run-panel';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/stores/app-store';
import { formatRelativeTime } from '@/lib/utils/format';

export default function RiskPage() {
  const { lastSyncedAt, portfolio, portfolioMode, taskRuns } = useAppStore();
  const syncTaskRun = taskRuns.portfolio_sync ?? null;
  const riskTaskRun = taskRuns.risk_snapshot ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Risk Dashboard</h1>
        <p className="mt-1 text-sm text-slate-400">
          Quantitative risk metrics for your portfolio
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#1E293B] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-white">Risk pipeline status</p>
            <p className="mt-1 text-sm text-slate-400">
              The risk dashboard is now aligned to the same task-run model as portfolio sync and is waiting on historical snapshots.
            </p>
          </div>
          <Badge
            variant="outline"
            className={
              portfolioMode === 'demo'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                : portfolio && syncTaskRun?.status === 'completed'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-slate-400'
            }
          >
            {portfolioMode === 'demo'
              ? 'Demo only'
              : portfolio && syncTaskRun?.status === 'completed'
                ? 'Snapshot ready'
                : 'Needs sync'}
          </Badge>
        </div>
        <p className="mt-4 text-sm text-slate-300">
          {portfolioMode === 'demo'
            ? 'Use live sync to start collecting the daily snapshots that feed volatility, drawdown, and correlation metrics.'
            : portfolio && syncTaskRun?.status === 'completed'
              ? `Latest portfolio snapshot synced ${lastSyncedAt ? formatRelativeTime(lastSyncedAt) : 'recently'}. Risk calculations can now be attached as a background job.`
              : 'A completed live sync is required before quantitative risk jobs have a source snapshot to analyze.'}
        </p>
      </div>

      <TaskRunPanel
        taskKind="risk_snapshot"
        taskRun={riskTaskRun}
        title="Risk Snapshot Pipeline"
        emptyMessage="Risk calculations are staged behind the live sync pipeline and will become executable once historical return computation is added."
      />

      {/* Composite risk score */}
      <div className="rounded-xl border border-white/10 bg-[#1E293B] p-6">
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Overall Risk Score
          </p>
          <div className="mt-4 flex h-32 w-32 items-center justify-center rounded-full border-4 border-slate-600">
            <span className="text-3xl font-bold text-slate-500">—</span>
          </div>
          <p className="mt-3 text-sm text-slate-500">
            Requires at least 7 days of portfolio data
          </p>
        </div>
      </div>

      {/* Metric cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { name: 'Volatility (σ)', description: 'Annualized portfolio volatility' },
          { name: 'Sharpe Ratio', description: 'Risk-adjusted returns' },
          { name: 'Max Drawdown', description: 'Largest peak-to-trough decline' },
          { name: 'BTC Correlation', description: 'Pearson correlation with Bitcoin' },
          { name: 'Value at Risk (95%)', description: 'Maximum expected daily loss' },
          { name: 'Sortino Ratio', description: 'Downside risk-adjusted returns' },
        ].map((metric) => (
          <div
            key={metric.name}
            className="rounded-xl border border-white/10 bg-[#1E293B] p-5"
          >
            <p className="text-sm font-medium text-white">{metric.name}</p>
            <p className="mt-3 text-3xl font-bold text-slate-500">—</p>
            <p className="mt-2 text-xs text-slate-500">{metric.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

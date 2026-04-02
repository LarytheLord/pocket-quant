'use client';

import { TaskRunPanel } from '@/components/dashboard/task-run-panel';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/stores/app-store';
import { formatRelativeTime } from '@/lib/utils/format';

export default function DigestPage() {
  const { lastSyncedAt, portfolio, portfolioMode, taskRuns } = useAppStore();
  const syncTaskRun = taskRuns.portfolio_sync ?? null;
  const digestTaskRun = taskRuns.ai_digest ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">AI Daily Digest</h1>
        <p className="mt-1 text-sm text-slate-400">
          AI-powered portfolio analysis and market insights
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#1E293B] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-white">Digest readiness</p>
            <p className="mt-1 text-sm text-slate-400">
              Daily digests depend on a fresh portfolio snapshot and a background generation worker.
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
                ? 'Sync ready'
                : 'Needs sync'}
          </Badge>
        </div>
        <p className="mt-4 text-sm text-slate-300">
          {portfolioMode === 'demo'
            ? 'Switch to live mode on the dashboard and run a sync to unlock real digest generation.'
            : portfolio && syncTaskRun?.status === 'completed'
              ? `Latest live snapshot synced ${lastSyncedAt ? formatRelativeTime(lastSyncedAt) : 'recently'}. The digest worker is the next piece to wire.`
              : 'No completed portfolio sync is available yet, so digest generation stays in a planned state.'}
        </p>
      </div>

      <TaskRunPanel
        taskKind="ai_digest"
        taskRun={digestTaskRun}
        title="Digest Pipeline"
        emptyMessage="The digest pipeline is designed and ready to attach to the latest synced snapshot once the generation route is added."
      />

      {/* Latest digest placeholder */}
      <div className="rounded-xl border border-white/10 bg-[#1E293B] p-6">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10">
            <span className="text-3xl">🤖</span>
          </div>
          <h2 className="mt-4 text-lg font-medium text-white">No digest yet</h2>
          <p className="mt-2 max-w-md text-center text-sm text-slate-400">
            Your daily AI digest will appear here once your portfolio data has
            been synced and analyzed. Digests are generated every morning at 8:00 AM IST.
          </p>
        </div>
      </div>

      {/* Digest history placeholder */}
      <div>
        <h2 className="mb-3 text-sm font-medium text-slate-400">Past Digests</h2>
        <div className="rounded-xl border border-white/10 bg-[#1E293B] p-6 text-center text-sm text-slate-500">
          No past digests available
        </div>
      </div>
    </div>
  );
}

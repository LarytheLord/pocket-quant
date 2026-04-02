import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { getQuantTaskPolicy, type QuantTaskKind } from '@/lib/runtime/task-policies';
import type { QuantTaskRun } from '@/lib/runtime/task-runs';
import { formatRelativeTime } from '@/lib/utils/format';
import {
  AlertCircle,
  CheckCircle2,
  CircleDotDashed,
  LoaderCircle,
} from 'lucide-react';

interface TaskRunPanelProps {
  taskKind: QuantTaskKind;
  taskRun?: QuantTaskRun | null;
  title?: string;
  emptyMessage?: string;
  className?: string;
}

function getStatusMeta(taskRun?: QuantTaskRun | null) {
  if (!taskRun) {
    return {
      label: 'Planned',
      icon: CircleDotDashed,
      badgeClassName: 'border-white/10 bg-white/5 text-slate-400',
      iconClassName: 'text-slate-500',
    };
  }

  switch (taskRun.status) {
    case 'running':
      return {
        label: 'Running',
        icon: LoaderCircle,
        badgeClassName: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
        iconClassName: 'animate-spin text-sky-300',
      };
    case 'completed':
      return {
        label: 'Completed',
        icon: CheckCircle2,
        badgeClassName: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
        iconClassName: 'text-emerald-300',
      };
    case 'failed':
      return {
        label: 'Failed',
        icon: AlertCircle,
        badgeClassName: 'border-red-500/30 bg-red-500/10 text-red-300',
        iconClassName: 'text-red-300',
      };
    case 'queued':
    case 'cancelled':
    default:
      return {
        label: taskRun.status === 'cancelled' ? 'Cancelled' : 'Queued',
        icon: CircleDotDashed,
        badgeClassName: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
        iconClassName: 'text-amber-300',
      };
  }
}

export function TaskRunPanel({
  taskKind,
  taskRun = null,
  title,
  emptyMessage,
  className,
}: TaskRunPanelProps) {
  const policy = getQuantTaskPolicy(taskKind);
  const status = getStatusMeta(taskRun);
  const StatusIcon = status.icon;
  const activeStepLabel =
    taskRun?.progress.stepLabels[taskRun.progress.currentStep] ?? null;
  const statusMessage =
    taskRun?.progress.message ??
    taskRun?.error?.message ??
    emptyMessage ??
    `No ${policy.displayName.toLowerCase()} run has started yet.`;

  return (
    <div className={cn('rounded-xl border border-white/10 bg-[#1E293B] p-5', className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">
            {title ?? policy.displayName}
          </h2>
          <p className="mt-1 text-sm text-slate-400">{policy.description}</p>
        </div>
        <Badge variant="outline" className={status.badgeClassName}>
          <StatusIcon className={cn('h-3.5 w-3.5', status.iconClassName)} />
          {status.label}
        </Badge>
      </div>

      <p className="mt-4 text-sm text-slate-300">{statusMessage}</p>

      {taskRun?.updatedAt && (
        <p className="mt-1 text-xs text-slate-500">
          Updated {formatRelativeTime(taskRun.updatedAt)}
        </p>
      )}

      <div className="mt-4 grid gap-2">
        {policy.stepLabels.map((stepLabel, index) => {
          const isCompleted = taskRun?.progress.completedSteps.includes(stepLabel) ?? false;
          const isActive = !isCompleted && stepLabel === activeStepLabel;

          return (
            <div
              key={stepLabel}
              className={cn(
                'flex items-center justify-between rounded-lg border px-3 py-2 text-xs',
                isCompleted
                  ? 'border-emerald-500/15 bg-emerald-500/5 text-emerald-300'
                  : isActive
                    ? 'border-sky-500/15 bg-sky-500/5 text-sky-300'
                    : 'border-white/5 bg-[#0F172A] text-slate-500'
              )}
            >
              <span className="font-medium capitalize">
                {String(index + 1).padStart(2, '0')}. {stepLabel.replaceAll('_', ' ')}
              </span>
              <span>
                {isCompleted ? 'Done' : isActive ? 'Active' : 'Pending'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

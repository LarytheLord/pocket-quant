import {
  getQuantTaskPolicy,
  type QuantTaskKind,
  type QuantTaskSensitivity,
  type QuantTaskStatus,
} from './task-policies';

export type QuantJsonPrimitive = string | number | boolean | null;
export type QuantJsonValue =
  | QuantJsonPrimitive
  | { [key: string]: QuantJsonValue }
  | QuantJsonValue[];
export type QuantJsonObject = { [key: string]: QuantJsonValue };

export interface QuantTaskProgress {
  currentStep: number;
  totalSteps: number;
  completedSteps: string[];
  stepLabels: string[];
  percentage: number;
  message: string | null;
}

export interface QuantTaskError {
  code: string;
  message: string;
  retryable: boolean;
}

export interface QuantTaskRun {
  id: string;
  userId: string;
  kind: QuantTaskKind;
  queue: string;
  sensitivity: QuantTaskSensitivity;
  status: QuantTaskStatus;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  lastHeartbeatAt: string | null;
  progress: QuantTaskProgress;
  metadata: QuantJsonObject;
  output: QuantJsonObject | null;
  error: QuantTaskError | null;
}

export type QuantTaskRunMap = Partial<Record<QuantTaskKind, QuantTaskRun>>;

export interface CreateQuantTaskRunInput {
  userId: string;
  kind: QuantTaskKind;
  id?: string;
  metadata?: Record<string, unknown>;
  now?: Date;
  maxAttempts?: number;
}

export interface QuantTaskRunUpdateOptions {
  now?: Date;
  message?: string | null;
}

export interface CompleteQuantTaskRunOptions extends QuantTaskRunUpdateOptions {
  output?: Record<string, unknown> | null;
}

export interface FailQuantTaskRunOptions extends QuantTaskRunUpdateOptions {
  code?: string;
  retryable?: boolean;
}

function toIsoString(date: Date): string {
  return date.toISOString();
}

function createRunId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `qtr_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeJsonValue(value: unknown): QuantJsonValue | undefined {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map((entry) => sanitizeJsonValue(entry))
      .filter((entry): entry is QuantJsonValue => entry !== undefined);
  }

  if (typeof value === 'object') {
    const sanitizedEntries = Object.entries(value as Record<string, unknown>)
      .map(([key, entry]) => {
        const sanitized = sanitizeJsonValue(entry);
        return sanitized === undefined ? null : [key, sanitized];
      })
      .filter((entry): entry is [string, QuantJsonValue] => entry !== null);

    return Object.fromEntries(sanitizedEntries);
  }

  return undefined;
}

function sanitizeJsonObject(value: Record<string, unknown> | null | undefined): QuantJsonObject {
  const sanitized = sanitizeJsonValue(value ?? {});
  if (!sanitized || Array.isArray(sanitized) || typeof sanitized !== 'object') {
    return {};
  }
  return sanitized as QuantJsonObject;
}

function createProgress(stepLabels: readonly string[]): QuantTaskProgress {
  return {
    currentStep: 0,
    totalSteps: stepLabels.length,
    completedSteps: [],
    stepLabels: [...stepLabels],
    percentage: 0,
    message: null,
  };
}

function withProgressMessage(progress: QuantTaskProgress, message?: string | null): QuantTaskProgress {
  return {
    ...progress,
    message: message ?? progress.message,
  };
}

export function createQueuedTaskRun(input: CreateQuantTaskRunInput): QuantTaskRun {
  const policy = getQuantTaskPolicy(input.kind);
  const now = input.now ?? new Date();
  const timestamp = toIsoString(now);

  return {
    id: input.id ?? createRunId(),
    userId: input.userId,
    kind: input.kind,
    queue: policy.queue,
    sensitivity: policy.sensitivity,
    status: 'queued',
    attempts: 0,
    maxAttempts: input.maxAttempts ?? policy.defaultMaxAttempts,
    createdAt: timestamp,
    updatedAt: timestamp,
    startedAt: null,
    finishedAt: null,
    lastHeartbeatAt: null,
    progress: createProgress(policy.stepLabels),
    metadata: sanitizeJsonObject(input.metadata),
    output: null,
    error: null,
  };
}

export function markTaskRunRunning(
  run: QuantTaskRun,
  options: QuantTaskRunUpdateOptions = {},
): QuantTaskRun {
  const now = options.now ?? new Date();
  const timestamp = toIsoString(now);

  return {
    ...run,
    status: 'running',
    attempts: run.startedAt ? run.attempts : run.attempts + 1,
    updatedAt: timestamp,
    startedAt: run.startedAt ?? timestamp,
    lastHeartbeatAt: timestamp,
    error: null,
    progress: withProgressMessage(run.progress, options.message ?? 'Task started'),
  };
}

export function advanceTaskRunStep(
  run: QuantTaskRun,
  stepLabel: string,
  options: QuantTaskRunUpdateOptions = {},
): QuantTaskRun {
  const now = options.now ?? new Date();
  const timestamp = toIsoString(now);
  const completedSteps = run.progress.completedSteps.includes(stepLabel)
    ? run.progress.completedSteps
    : [...run.progress.completedSteps, stepLabel];
  const currentStep = Math.min(completedSteps.length, run.progress.totalSteps);
  const percentage =
    run.progress.totalSteps === 0
      ? 100
      : Math.round((currentStep / run.progress.totalSteps) * 100);

  return {
    ...run,
    updatedAt: timestamp,
    lastHeartbeatAt: timestamp,
    progress: {
      ...run.progress,
      currentStep,
      completedSteps,
      percentage,
      message: options.message ?? `Completed ${stepLabel}`,
    },
  };
}

export function markTaskRunCompleted(
  run: QuantTaskRun,
  options: CompleteQuantTaskRunOptions = {},
): QuantTaskRun {
  const now = options.now ?? new Date();
  const timestamp = toIsoString(now);

  return {
    ...run,
    status: 'completed',
    updatedAt: timestamp,
    finishedAt: timestamp,
    lastHeartbeatAt: timestamp,
    output:
      options.output === null || options.output === undefined
        ? run.output
        : sanitizeJsonObject(options.output),
    error: null,
    progress: {
      ...run.progress,
      currentStep: run.progress.totalSteps,
      completedSteps: [...run.progress.stepLabels],
      percentage: 100,
      message: options.message ?? 'Task completed',
    },
  };
}

export function markTaskRunFailed(
  run: QuantTaskRun,
  errorMessage: string,
  options: FailQuantTaskRunOptions = {},
): QuantTaskRun {
  const now = options.now ?? new Date();
  const timestamp = toIsoString(now);
  const retryable = options.retryable ?? run.attempts < run.maxAttempts;

  return {
    ...run,
    status: 'failed',
    updatedAt: timestamp,
    finishedAt: timestamp,
    lastHeartbeatAt: timestamp,
    error: {
      code: options.code ?? 'task_failed',
      message: errorMessage,
      retryable,
    },
    progress: withProgressMessage(run.progress, options.message ?? errorMessage),
  };
}

export function canRetryTaskRun(run: QuantTaskRun): boolean {
  return run.status === 'failed' && Boolean(run.error?.retryable) && run.attempts < run.maxAttempts;
}

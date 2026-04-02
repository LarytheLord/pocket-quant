import { describe, expect, it } from 'vitest';

import {
  advanceTaskRunStep,
  canRetryTaskRun,
  createQueuedTaskRun,
  markTaskRunCompleted,
  markTaskRunFailed,
  markTaskRunRunning,
} from './task-runs';

describe('task run runtime', () => {
  it('creates queued runs from task policies', () => {
    const run = createQueuedTaskRun({
      userId: 'user_123',
      kind: 'ai_digest',
      id: 'run_digest',
      now: new Date('2026-04-02T08:00:00.000Z'),
      metadata: {
        scope: 'daily',
        portfolioId: 'portfolio_1',
        nested: {
          keep: true,
          drop: undefined,
        },
      },
    });

    expect(run.status).toBe('queued');
    expect(run.queue).toBe('analysis');
    expect(run.sensitivity).toBe('financial');
    expect(run.progress.stepLabels).toEqual([
      'load_snapshot',
      'load_market_context',
      'generate_digest',
      'persist_digest',
    ]);
    expect(run.metadata).toEqual({
      scope: 'daily',
      portfolioId: 'portfolio_1',
      nested: {
        keep: true,
      },
    });
  });

  it('tracks running state and step progress', () => {
    const queued = createQueuedTaskRun({
      userId: 'user_123',
      kind: 'portfolio_sync',
      id: 'run_sync',
      now: new Date('2026-04-02T08:00:00.000Z'),
    });

    const running = markTaskRunRunning(queued, {
      now: new Date('2026-04-02T08:01:00.000Z'),
      message: 'Opening exchange connection',
    });
    const advanced = advanceTaskRunStep(running, 'load_connection', {
      now: new Date('2026-04-02T08:02:00.000Z'),
      message: 'Connection loaded',
    });

    expect(running.status).toBe('running');
    expect(running.attempts).toBe(1);
    expect(running.startedAt).toBe('2026-04-02T08:01:00.000Z');
    expect(advanced.progress.currentStep).toBe(1);
    expect(advanced.progress.percentage).toBe(25);
    expect(advanced.progress.completedSteps).toEqual(['load_connection']);
  });

  it('marks completed runs with full progress and sanitized output', () => {
    const queued = createQueuedTaskRun({
      userId: 'user_123',
      kind: 'risk_snapshot',
      id: 'run_risk',
      now: new Date('2026-04-02T08:00:00.000Z'),
    });

    const completed = markTaskRunCompleted(queued, {
      now: new Date('2026-04-02T08:05:00.000Z'),
      output: {
        var95: 12.5,
        notes: undefined,
        metrics: {
          volatility: 0.44,
        },
      },
    });

    expect(completed.status).toBe('completed');
    expect(completed.progress.percentage).toBe(100);
    expect(completed.progress.completedSteps).toEqual(completed.progress.stepLabels);
    expect(completed.output).toEqual({
      var95: 12.5,
      metrics: {
        volatility: 0.44,
      },
    });
  });

  it('marks failures and exposes retry decisions', () => {
    const running = markTaskRunRunning(
      createQueuedTaskRun({
        userId: 'user_123',
        kind: 'alert_evaluation',
        id: 'run_alerts',
        now: new Date('2026-04-02T08:00:00.000Z'),
        maxAttempts: 1,
      }),
      {
        now: new Date('2026-04-02T08:01:00.000Z'),
      },
    );

    const failed = markTaskRunFailed(running, 'Notification provider timeout', {
      now: new Date('2026-04-02T08:02:00.000Z'),
      code: 'provider_timeout',
    });

    expect(failed.status).toBe('failed');
    expect(failed.error).toEqual({
      code: 'provider_timeout',
      message: 'Notification provider timeout',
      retryable: false,
    });
    expect(canRetryTaskRun(failed)).toBe(false);
  });
});

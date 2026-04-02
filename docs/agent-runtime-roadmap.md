# Pocket Quant Runtime Roadmap

This is the clean-room runtime foundation for bringing more capable agent-style orchestration into Pocket Quant without rewriting the app first.

## What This Adds

- task policies for the four highest-value flows: portfolio sync, AI digest, risk snapshot, and alert evaluation
- a serializable run model with status transitions, progress tracking, retry rules, and sanitized metadata
- a small unit test suite so the runtime contract can evolve safely

## Why This Matters

The current product already has the right domain seams:

- exchange connections and sync routes
- daily snapshots and metrics storage
- AI digests
- alert configuration records

What it does not have yet is a shared execution model. Right now each future workflow would need to invent its own status handling, progress messages, retry policy, and audit trail.

The runtime layer fixes that first.

## Recommended Hook-Up Order

1. Portfolio sync
   Use task runs to wrap exchange fetches, pricing, and snapshot persistence.
   This is the best first integration because every other workflow depends on fresh portfolio state.

2. AI digest generation
   Run digest generation as a tracked analysis job with explicit inputs, output capture, and retry handling.

3. Risk snapshot jobs
   Recompute risk metrics in the background and surface the latest completed run in the dashboard.

4. Alert evaluation
   Evaluate threshold rules on a schedule and keep delivery attempts visible for debugging.

## Suggested Next Schema Additions

When you're ready to wire this into the database, add a dedicated `task_runs` table with:

- run id
- user id
- task kind
- queue
- status
- attempts and max attempts
- timestamps
- progress JSON
- metadata JSON
- output JSON
- error JSON

That will let the dashboard show "sync running", "digest failed", "alerts sent", and similar states without ad hoc bookkeeping.

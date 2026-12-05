/**
 * api/client — relative /api calls (D-007 same origin).
 */
import type { ApiError, RunCreated, RunSubmit, StatsResponse } from '@kill-build/shared';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export async function fetchStats(): Promise<StatsResponse> {
  const res = await fetch('/api/stats');
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiRequestError(body?.error ?? `Stats failed (${res.status})`, res.status);
  }
  return (await res.json()) as StatsResponse;
}

export async function submitRun(payload: RunSubmit): Promise<RunCreated> {
  const res = await fetch('/api/runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiRequestError(body?.error ?? `Submit failed (${res.status})`, res.status);
  }
  return (await res.json()) as RunCreated;
}

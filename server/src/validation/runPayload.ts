/**
 * runPayload — validates POST /api/runs body (D-009).
 */
import type { RunSubmit } from '@kill-build/shared';

export type ValidationResult =
  | { ok: true; value: RunSubmit }
  | { ok: false; error: string };

function isInteger(n: unknown): n is number {
  return typeof n === 'number' && Number.isInteger(n);
}

export function validateRunPayload(body: unknown): ValidationResult {
  if (body === null || typeof body !== 'object') {
    return { ok: false, error: 'Body must be a JSON object' };
  }

  const data = body as Record<string, unknown>;
  const nicknameRaw = data.nickname;
  if (typeof nicknameRaw !== 'string') {
    return { ok: false, error: 'nickname must be a string' };
  }

  const nickname = nicknameRaw.trim();
  if (nickname.length < 1 || nickname.length > 16) {
    return { ok: false, error: 'nickname must be 1–16 characters' };
  }
  if (/[\u0000-\u001F\u007F]/.test(nickname)) {
    return { ok: false, error: 'nickname contains control characters' };
  }

  if (!isInteger(data.score) || data.score < 0) {
    return { ok: false, error: 'score must be an integer ≥ 0' };
  }
  if (!isInteger(data.kills) || data.kills < 0) {
    return { ok: false, error: 'kills must be an integer ≥ 0' };
  }
  if (!isInteger(data.timeLeft) || data.timeLeft < 0 || data.timeLeft > 120) {
    return { ok: false, error: 'timeLeft must be an integer 0–120' };
  }
  if (typeof data.saved !== 'boolean') {
    return { ok: false, error: 'saved must be a boolean' };
  }

  return {
    ok: true,
    value: {
      nickname,
      score: data.score,
      kills: data.kills,
      timeLeft: data.timeLeft,
      saved: data.saved,
    },
  };
}

/**
 * booth.ts — laptop / big-screen host UI (QR + stats). Not the player game.
 */
import type { BoothInfo, StatsResponse } from '@kill-build/shared';

async function loadBooth(): Promise<void> {
  const qr = document.getElementById('qr') as HTMLImageElement | null;
  const urlEl = document.getElementById('url');
  if (!qr || !urlEl) {
    return;
  }

  try {
    const origin = encodeURIComponent(window.location.origin);
    const res = await fetch(`/api/booth?origin=${origin}`);
    if (!res.ok) {
      throw new Error(`booth ${res.status}`);
    }
    const booth = (await res.json()) as BoothInfo;
    // QR opens the player game root — not this /booth host page.
    qr.src = booth.qrDataUrl;
    urlEl.textContent = booth.primaryUrl;
  } catch {
    urlEl.textContent = 'QR unavailable — is the server running?';
    urlEl.classList.add('error');
  }
}

async function loadStats(): Promise<void> {
  const root = document.getElementById('stats');
  if (!root) {
    return;
  }

  try {
    const res = await fetch('/api/stats');
    if (!res.ok) {
      throw new Error(`stats ${res.status}`);
    }
    const stats = (await res.json()) as StatsResponse;
    const high = stats.highScore
      ? `${stats.highScore.nickname} — ${stats.highScore.score}`
      : 'none yet';
    root.innerHTML = [
      `<div><span>Deadlines saved</span> — ${stats.totalSaved}</div>`,
      `<div><span>High score</span> — ${high}</div>`,
    ].join('');
  } catch {
    root.innerHTML = '<div class="error">Stats unavailable</div>';
  }
}

void loadBooth();
void loadStats();
// Refresh stats while the booth screen stays open.
window.setInterval(() => {
  void loadStats();
}, 15_000);

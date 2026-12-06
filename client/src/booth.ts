/**
 * booth.ts — host display: QR, winners, realtime falling failed pilots.
 */
import type {
  BoothInfo,
  RecentRunEntry,
  StatsResponse,
  TopScoreEntry,
} from '@kill-build/shared';

const MAX_CORPSES = 200;
const seenFailedIds = new Set<number>();
let bootstrappedFails = false;
let topScoresCache: TopScoreEntry[] = [];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setLiveStatus(connected: boolean): void {
  const el = document.getElementById('live');
  if (!el) {
    return;
  }
  el.classList.toggle('on', connected);
  const text = el.querySelector('span');
  if (text) {
    text.textContent = 'Live';
  }
}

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
    qr.src = booth.qrDataUrl;
    urlEl.textContent = booth.primaryUrl;
  } catch {
    urlEl.textContent = 'QR unavailable — is the server running?';
    urlEl.classList.add('error');
  }
}

function renderStats(stats: StatsResponse): void {
  const saved = document.querySelector<HTMLElement>('[data-saved]');
  const high = document.querySelector<HTMLElement>('[data-high]');
  if (saved) {
    saved.textContent = String(stats.totalSaved);
  }
  if (high) {
    high.textContent = stats.highScore
      ? `${stats.highScore.nickname} — ${stats.highScore.score}`
      : 'none yet';
  }
}

function renderLobby(lobby: {
  coopPlayers: number;
  coopRooms: number;
}): void {
  const coop = document.querySelector<HTMLElement>('[data-coop]');
  const rooms = document.querySelector<HTMLElement>('[data-rooms]');
  if (coop) {
    coop.textContent =
      lobby.coopPlayers === 0 ? 'waiting…' : `${lobby.coopPlayers} player${lobby.coopPlayers === 1 ? '' : 's'}`;
  }
  if (rooms) {
    rooms.textContent = String(lobby.coopRooms);
  }
}

function renderTopScores(scores: TopScoreEntry[]): void {
  topScoresCache = [...scores]
    .sort((a, b) => b.score - a.score || (a.id ?? 0) - (b.id ?? 0))
    .slice(0, 10);
  const root = document.getElementById('winners');
  if (!root) {
    return;
  }
  if (topScoresCache.length === 0) {
    root.innerHTML = '<h2>TOP 10 SCORES</h2><p class="empty">No scores yet…</p>';
    return;
  }
  const rows = topScoresCache
    .map(
      (entry, index) =>
        `<li>` +
        `<span class="rank">${index + 1}.</span>` +
        `<span class="nick">${escapeHtml(entry.nickname)}</span>` +
        `<span class="score">${entry.score}</span>` +
        `</li>`,
    )
    .join('');
  root.innerHTML = `<h2>TOP 10 SCORES</h2><ol>${rows}</ol>`;
}

/** Insert/replace a run in the top-10 by score (not “most recent”). */
function upsertTopScore(run: RecentRunEntry, saved: boolean): void {
  const next: TopScoreEntry = {
    id: run.id,
    nickname: run.nickname,
    score: run.score,
    saved,
  };
  const without = topScoresCache.filter((w) => w.id !== run.id);
  without.push(next);
  renderTopScores(without);
  if (saved) {
    const savedEl = document.querySelector<HTMLElement>('[data-saved]');
    if (savedEl) {
      const n = Number.parseInt(savedEl.textContent ?? '0', 10);
      if (Number.isFinite(n)) {
        savedEl.textContent = String(n + 1);
      }
    }
  }
}

function trimCorpses(root: HTMLElement): void {
  const corpses = root.querySelectorAll('.corpse');
  let overflow = corpses.length - MAX_CORPSES;
  for (const node of corpses) {
    if (overflow <= 0) {
      break;
    }
    node.remove();
    overflow -= 1;
  }
}

function spawnCorpse(entry: RecentRunEntry, animate: boolean): void {
  if (seenFailedIds.has(entry.id)) {
    return;
  }
  seenFailedIds.add(entry.id);

  const root = document.getElementById('graveyard');
  if (!root) {
    return;
  }

  const el = document.createElement('div');
  el.className = animate ? 'corpse falling' : 'corpse settled';
  el.dataset.runId = String(entry.id);
  const left = 3 + Math.random() * 94;
  // Rest near the floor; leave a little room above the BUILDS KILLED label.
  const bottom = 4 + Math.random() * 18;
  const drift = (Math.random() - 0.5) * 70;
  const duration = 1.7 + Math.random() * 1.5;
  const tilt = `${(Math.random() - 0.5) * 28}deg`;
  const size = `${32 + Math.floor(Math.random() * 10)}px`;
  el.style.left = `${left}%`;
  el.style.bottom = `${bottom}%`;
  el.style.setProperty('--fall-x', `${drift}px`);
  el.style.setProperty('--fall-ms', `${duration}s`);
  el.style.setProperty('--tilt', tilt);
  el.style.setProperty('--size', size);
  el.innerHTML = `
    <span class="corpse-nick">${escapeHtml(entry.nickname)}</span>
    <div class="corpse-body" aria-hidden="true">
      <span class="corpse-x"></span>
      <span class="corpse-ring"></span>
    </div>
  `;
  root.appendChild(el);

  if (animate) {
    el.addEventListener(
      'animationend',
      (event) => {
        if (event.animationName !== 'corpse-fall') {
          return;
        }
        el.classList.remove('falling');
        el.classList.add('settled');
      },
      { once: true },
    );
  }

  trimCorpses(root);
}

function syncGraveyard(failed: RecentRunEntry[]): void {
  if (!bootstrappedFails) {
    bootstrappedFails = true;
    const oldestFirst = [...failed].slice(0, MAX_CORPSES).reverse();
    for (const entry of oldestFirst) {
      spawnCorpse(entry, false);
    }
    return;
  }

  const newcomers = failed.filter((entry) => !seenFailedIds.has(entry.id)).reverse();
  for (const entry of newcomers) {
    spawnCorpse(entry, true);
  }
}

async function loadStats(): Promise<void> {
  try {
    const res = await fetch('/api/stats');
    if (!res.ok) {
      throw new Error(`stats ${res.status}`);
    }
    const stats = (await res.json()) as StatsResponse;
    renderStats(stats);
    renderTopScores(stats.top10 ?? []);
    syncGraveyard(stats.recentFailed ?? []);
  } catch {
    const saved = document.querySelector<HTMLElement>('[data-saved]');
    if (saved) {
      saved.textContent = '—';
      saved.classList.add('error');
    }
  }
}

function connectLiveFeed(): void {
  let retryMs = 1500;
  const connect = () => {
    setLiveStatus(false);
    const source = new EventSource('/api/booth/events');

    source.onopen = () => {
      retryMs = 1500;
      setLiveStatus(true);
    };

    source.onmessage = (message) => {
      try {
        const data = JSON.parse(message.data) as {
          type: string;
          run?: RecentRunEntry;
        };
        if (data.type === 'failed' && data.run) {
          spawnCorpse(data.run, true);
          upsertTopScore(data.run, false);
        } else if (data.type === 'saved' && data.run) {
          upsertTopScore(data.run, true);
        } else if (data.type === 'lobby') {
          renderLobby({
            coopPlayers: Number((data as { coopPlayers?: number }).coopPlayers ?? 0),
            coopRooms: Number((data as { coopRooms?: number }).coopRooms ?? 0),
          });
        }
      } catch {
        /* ignore malformed */
      }
    };

    source.onerror = () => {
      source.close();
      setLiveStatus(false);
      window.setTimeout(connect, retryMs);
      retryMs = Math.min(12_000, Math.round(retryMs * 1.6));
    };
  };
  connect();
}

async function loadLobby(): Promise<void> {
  try {
    const res = await fetch('/api/booth/live');
    if (!res.ok) {
      return;
    }
    const lobby = (await res.json()) as { coopPlayers: number; coopRooms: number };
    renderLobby(lobby);
  } catch {
    // ignore — SSE may still fill this in
  }
}

void loadBooth();
void loadStats();
void loadLobby();
connectLiveFeed();
// Poll as backup if SSE drops; keeps winners/stats fresh.
window.setInterval(() => {
  void loadStats();
  void loadLobby();
}, 8_000);

/**
 * NicknameInput — compact neon DOM menu form (nickname + Solo / Multiplayer).
 * On mobile, stays above the soft keyboard without shrinking the game host.
 */
import { getGameHost } from './domHost';
import {
  freezeLandscapeLayout,
  landscapeSize,
  unfreezeLandscapeLayout,
} from './forceLandscape';

const MAX_LEN = 16;
const STORAGE_KEY = 'kill-build-nickname';

export interface NicknameInputOptions {
  initial?: string;
  /** Multiplayer / booth CO-OP. */
  onStart?: (nickname: string) => void;
  /** Singleplayer. */
  onSolo?: (nickname: string) => void;
  /** Dev performance sandbox (only when ?sandbox=1). */
  onSandbox?: (nickname: string) => void;
  /** QR deep-link `?play=coop` — hint + auto-join when nick already stored. */
  boothCoop?: boolean;
}

export class NicknameInput {
  private readonly root: HTMLDivElement;
  private readonly input: HTMLInputElement;
  private readonly hint: HTMLDivElement;
  private readonly soloBtn: HTMLButtonElement;
  private readonly multiBtn: HTMLButtonElement;
  private readonly onViewportChange: () => void;
  private editing = false;

  constructor(parent?: HTMLElement, options: NicknameInputOptions = {}) {
    const host = parent ?? getGameHost();
    const initial =
      options.initial?.trim() ||
      (typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) ?? '' : '');

    const short = landscapeSize().height < 480;
    const showSandbox =
      typeof location !== 'undefined' &&
      new URLSearchParams(location.search).get('sandbox') === '1';

    this.root = document.createElement('div');
    this.root.className = 'kb-nick';
    if (short) {
      this.root.classList.add('kb-nick--short');
    }

    const label = document.createElement('label');
    label.textContent = 'NICKNAME';
    label.htmlFor = 'kill-build-nickname';
    label.className = 'kb-nick-label';

    this.input = document.createElement('input');
    this.input.id = 'kill-build-nickname';
    this.input.className = 'kb-nick-input';
    this.input.type = 'text';
    this.input.inputMode = 'text';
    this.input.maxLength = MAX_LEN;
    this.input.autocomplete = 'off';
    this.input.spellcheck = false;
    this.input.enterKeyHint = 'go';
    this.input.placeholder = 'YOUR NAME';
    this.input.value = initial.slice(0, MAX_LEN);
    this.input.style.fontSize = '18px';

    this.hint = document.createElement('div');
    this.hint.className = 'kb-nick-hint';

    this.soloBtn = document.createElement('button');
    this.soloBtn.type = 'button';
    this.soloBtn.className = 'kb-btn kb-btn-lime kb-nick-start';
    this.soloBtn.textContent = 'SOLO';

    this.multiBtn = document.createElement('button');
    this.multiBtn.type = 'button';
    this.multiBtn.className = 'kb-btn kb-nick-start';
    this.multiBtn.textContent = 'MULTIPLAYER';

    const row = document.createElement('div');
    row.className = 'kb-nick-actions';
    row.append(this.soloBtn, this.multiBtn);

    this.root.append(label, this.input, this.hint, row);

    let sandboxBtn: HTMLButtonElement | null = null;
    if (showSandbox && options.onSandbox) {
      sandboxBtn = document.createElement('button');
      sandboxBtn.type = 'button';
      sandboxBtn.className = 'kb-btn kb-nick-sandbox';
      sandboxBtn.textContent = 'MP SANDBOX';
      this.root.appendChild(sandboxBtn);
    }

    host.appendChild(this.root);

    let startArmed = false;
    this.soloBtn.disabled = true;
    this.multiBtn.disabled = true;
    if (sandboxBtn) {
      sandboxBtn.disabled = true;
    }

    const submit = (mode: 'coop' | 'solo' | 'sandbox') => {
      if (!startArmed) {
        return;
      }
      const nick = this.commit();
      if (nick.length < 1) {
        this.setHint('Enter a nickname (1–16 chars)');
        this.input.focus();
        return;
      }
      this.setHint('');
      if (mode === 'solo') {
        options.onSolo?.(nick);
        return;
      }
      if (mode === 'sandbox') {
        options.onSandbox?.(nick);
        return;
      }
      options.onStart?.(nick);
    };

    window.setTimeout(() => {
      startArmed = true;
      this.soloBtn.disabled = false;
      this.multiBtn.disabled = false;
      if (sandboxBtn) {
        sandboxBtn.disabled = false;
      }
      if (options.boothCoop) {
        this.setHint('Booth QR · joining CO-OP…');
        this.multiBtn.focus();
        const nick = this.input.value.trim();
        if (nick.length >= 1) {
          submit('coop');
        }
      }
    }, 350);

    this.soloBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      submit('solo');
    });
    this.multiBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      submit('coop');
    });
    sandboxBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      submit('sandbox');
    });
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit(options.boothCoop ? 'coop' : 'solo');
      }
    });
    this.input.addEventListener('focus', () => this.setEditing(true));
    this.input.addEventListener('blur', () => {
      window.setTimeout(() => {
        if (document.activeElement === this.input) {
          return;
        }
        this.setEditing(false);
      }, 120);
    });

    this.onViewportChange = () => {
      if (this.editing) {
        this.syncKeyboardLift();
      }
    };
    window.visualViewport?.addEventListener('resize', this.onViewportChange);
    window.visualViewport?.addEventListener('scroll', this.onViewportChange);

    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (!coarse) {
      window.setTimeout(() => this.input.focus({ preventScroll: true }), 0);
    }
  }

  private setEditing(on: boolean): void {
    this.editing = on;
    this.root.classList.toggle('kb-nick--editing', on);
    getGameHost().classList.toggle('kb-nick-open', on);
    if (on) {
      freezeLandscapeLayout();
      this.syncKeyboardLift();
    } else {
      this.root.style.removeProperty('--kb-lift');
      unfreezeLandscapeLayout();
    }
  }

  private syncKeyboardLift(): void {
    const vv = window.visualViewport;
    if (!vv) {
      this.root.style.removeProperty('--kb-lift');
      return;
    }
    const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    const lift = covered > 40 ? Math.min(covered * 0.35, landscapeSize().height * 0.22) : 0;
    this.root.style.setProperty('--kb-lift', `${Math.round(lift)}px`);
  }

  get value(): string {
    return this.input.value.trim().slice(0, MAX_LEN);
  }

  setHint(message: string): void {
    this.hint.textContent = message;
  }

  commit(): string {
    const nick = this.value;
    if (nick.length >= 1 && typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, nick);
    }
    return nick;
  }

  setEnabled(enabled: boolean): void {
    this.input.disabled = !enabled;
    this.soloBtn.disabled = !enabled;
    this.multiBtn.disabled = !enabled;
  }

  destroy(): void {
    this.setEditing(false);
    window.visualViewport?.removeEventListener('resize', this.onViewportChange);
    window.visualViewport?.removeEventListener('scroll', this.onViewportChange);
    this.root.remove();
  }
}

export function readStoredNickname(): string {
  if (typeof localStorage === 'undefined') {
    return '';
  }
  return (localStorage.getItem(STORAGE_KEY) ?? '').trim().slice(0, MAX_LEN);
}

/**
 * NicknameInput — compact neon DOM menu form (nickname + Start).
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
  onStart?: (nickname: string) => void;
}

export class NicknameInput {
  private readonly root: HTMLDivElement;
  private readonly input: HTMLInputElement;
  private readonly hint: HTMLDivElement;
  private readonly startBtn: HTMLButtonElement;
  private readonly onViewportChange: () => void;
  private editing = false;

  constructor(parent?: HTMLElement, options: NicknameInputOptions = {}) {
    const host = parent ?? getGameHost();
    const initial =
      options.initial?.trim() ||
      (typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) ?? '' : '');

    // Use forced-landscape height (not raw portrait innerHeight).
    const short = landscapeSize().height < 480;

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
    // Stop iOS zoom on focus (needs >= 16px) and keep taps from fighting Phaser.
    this.input.style.fontSize = '18px';

    this.hint = document.createElement('div');
    this.hint.className = 'kb-nick-hint';

    this.startBtn = document.createElement('button');
    this.startBtn.type = 'button';
    this.startBtn.className = 'kb-btn kb-btn-lime kb-nick-start';
    this.startBtn.textContent = 'START RUN';

    this.root.append(label, this.input, this.hint, this.startBtn);
    host.appendChild(this.root);

    // Ignore the gesture that just opened this menu (e.g. in-game MENU).
    let startArmed = false;
    this.startBtn.disabled = true;
    window.setTimeout(() => {
      startArmed = true;
      this.startBtn.disabled = false;
    }, 350);

    const submit = () => {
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
      options.onStart?.(nick);
    };

    this.startBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      submit();
    });
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });
    this.input.addEventListener('focus', () => this.setEditing(true));
    this.input.addEventListener('blur', () => {
      // Delay so Start tap still registers before we drop the keyboard layout.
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

    // Autofocus only on desktop — mobile keyboard would cover the field immediately.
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
      // Avoid scrollIntoView — it can shift the rotated host and open a right gap.
    } else {
      this.root.style.removeProperty('--kb-lift');
      unfreezeLandscapeLayout();
    }
  }

  /** Small vertical nudge only; host size stays frozen so the right edge cannot slide. */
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
    this.startBtn.disabled = !enabled;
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

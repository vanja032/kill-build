/**
 * NicknameInput — compact neon DOM menu form (nickname + Start).
 */
import { getGameHost } from './domHost';
import { landscapeSize } from './forceLandscape';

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

  constructor(parent?: HTMLElement, options: NicknameInputOptions = {}) {
    const host = parent ?? getGameHost();
    const initial =
      options.initial?.trim() ||
      (typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) ?? '' : '');

    // Use forced-landscape height (not raw portrait innerHeight).
    const short = landscapeSize().height < 480;

    this.root = document.createElement('div');
    this.root.style.cssText = [
      'position:absolute',
      'left:50%',
      'bottom:max(8px, env(safe-area-inset-bottom, 0px))',
      'transform:translateX(-50%)',
      'z-index:50',
      'display:flex',
      'flex-direction:column',
      'align-items:stretch',
      `gap:${short ? 6 : 10}px`,
      'width:min(400px, 92%)',
      'padding:0 8px 6px',
      'pointer-events:auto',
      'box-sizing:border-box',
    ].join(';');

    const label = document.createElement('label');
    label.textContent = 'NICKNAME';
    label.htmlFor = 'kill-build-nickname';
    label.style.cssText = [
      "font-family:'Press Start 2P',monospace",
      'font-size:9px',
      'color:#00f0ff',
      'letter-spacing:0.1em',
      'text-align:center',
      'text-shadow:0 0 8px rgba(0,240,255,0.7)',
    ].join(';');

    this.input = document.createElement('input');
    this.input.id = 'kill-build-nickname';
    this.input.type = 'text';
    this.input.maxLength = MAX_LEN;
    this.input.autocomplete = 'off';
    this.input.spellcheck = false;
    this.input.enterKeyHint = 'go';
    this.input.placeholder = 'YOUR NAME';
    this.input.value = initial.slice(0, MAX_LEN);
    this.input.style.cssText = [
      'width:100%',
      'box-sizing:border-box',
      `min-height:${short ? 44 : 48}px`,
      'padding:10px 14px',
      "font-family:'Share Tech Mono',monospace",
      'font-size:18px',
      'color:#e8f7ff',
      'background:#0a1020',
      'border:2px solid #00f0ff',
      'border-radius:0',
      'outline:none',
      'text-align:center',
      'touch-action:manipulation',
      '-webkit-appearance:none',
      'box-shadow:0 0 10px rgba(0,240,255,0.3)',
      'caret-color:#00f0ff',
    ].join(';');

    this.hint = document.createElement('div');
    this.hint.style.cssText = [
      'min-height:14px',
      "font-family:'Share Tech Mono',monospace",
      'font-size:13px',
      'color:#ff3366',
      'text-align:center',
    ].join(';');

    this.startBtn = document.createElement('button');
    this.startBtn.type = 'button';
    this.startBtn.textContent = 'START RUN';
    this.startBtn.style.cssText = [
      'width:100%',
      'box-sizing:border-box',
      `min-height:${short ? 48 : 52}px`,
      'padding:12px 16px',
      "font-family:'Press Start 2P',monospace",
      'font-size:11px',
      'color:#05060a',
      'background:#39ff14',
      'border:2px solid #39ff14',
      'border-radius:0',
      'cursor:pointer',
      'touch-action:manipulation',
      '-webkit-tap-highlight-color:transparent',
      'box-shadow:0 0 14px rgba(57,255,20,0.5), 0 3px 0 #1a8a0a',
      'letter-spacing:0.04em',
    ].join(';');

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
    this.input.addEventListener('focus', () => {
      this.input.style.borderColor = '#ff2bd6';
      this.input.style.boxShadow = '0 0 12px rgba(255,43,214,0.45)';
    });
    this.input.addEventListener('blur', () => {
      this.input.style.borderColor = '#00f0ff';
      this.input.style.boxShadow = '0 0 10px rgba(0,240,255,0.3)';
    });

    window.setTimeout(() => this.input.focus({ preventScroll: true }), 0);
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
    this.root.remove();
  }
}

export function readStoredNickname(): string {
  if (typeof localStorage === 'undefined') {
    return '';
  }
  return (localStorage.getItem(STORAGE_KEY) ?? '').trim().slice(0, MAX_LEN);
}

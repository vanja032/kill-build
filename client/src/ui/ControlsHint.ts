/**
 * ControlsHint — HTML overlay. Tap START (or the scrim) to play.
 */
import { getGameHost } from './domHost';

export class ControlsHint {
  private readonly root: HTMLElement;
  private dismissed = false;

  constructor(
    _scene: unknown,
    private readonly onDismiss: () => void,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'kb-hint';
    this.root.innerHTML = `
      <div class="kb-hint-row" aria-hidden="true">
        <div class="kb-pad-hint lime">
          <span>LEFT<br>MOVE</span>
          <div class="kb-pad-box"><i></i></div>
        </div>
        <div class="kb-pad-hint cyan">
          <span>RIGHT<br>AIM</span>
          <div class="kb-pad-box"><i></i></div>
        </div>
      </div>
      <div class="kb-hint-center">
        <button type="button" class="kb-btn kb-btn-lime" data-start>START</button>
        <p>LEFT HALF MOVES  ·  RIGHT HALF AIMS</p>
      </div>
    `;
    this.root.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      this.dismiss();
    });
    getGameHost().appendChild(this.root);
    window.setTimeout(() => this.dismiss(), 8000);
  }

  dismiss(): void {
    if (this.dismissed) {
      return;
    }
    this.dismissed = true;
    this.root.remove();
    this.onDismiss();
  }

  destroy(): void {
    if (!this.dismissed) {
      this.dismissed = true;
      this.root.remove();
    }
  }
}

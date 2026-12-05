/**
 * ControlsHint — HTML overlay. Game stays paused until the player taps.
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
      <div class="kb-hint-body">
        <div class="kb-hint-row" aria-hidden="true">
          <div class="kb-pad-hint lime">
            <span>LEFT SIDE<br>MOVEMENT</span>
            <div class="kb-pad-box"><i></i></div>
          </div>
          <div class="kb-hint-divider" aria-hidden="true"></div>
          <div class="kb-pad-hint cyan">
            <span>RIGHT SIDE<br>ROTATION</span>
            <div class="kb-pad-box"><i></i></div>
          </div>
        </div>
        <p class="kb-hint-tap">TAP TO CONTINUE</p>
      </div>
    `;
    this.root.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      this.dismiss();
    });
    getGameHost().appendChild(this.root);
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

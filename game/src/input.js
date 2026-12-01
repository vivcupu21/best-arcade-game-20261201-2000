// Ember Rebound — keyboard and mouse state.
// One job: turn DOM events into a clean per-frame picture of what the
// player is holding, pressing and pointing at. No gameplay logic here.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, justPressed: false };
    this._onKeyDown = (event) => {
      const gameKeys = [
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
        'Enter', 'KeyP', 'KeyM', 'KeyR',
      ];
      if (gameKeys.includes(event.code)) event.preventDefault();
      if (!event.repeat) {
        this.keys.add(event.code);
        this.justPressed.add(event.code);
      }
    };
    this._onKeyUp = (event) => {
      this.keys.delete(event.code);
    };
    this._onMouseMove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.mouse.x = (event.clientX - rect.left) * scaleX;
      this.mouse.y = (event.clientY - rect.top) * scaleY;
    };
    this._onMouseDown = (event) => {
      if (event.button !== 0) return;
      this._onMouseMove(event);
      this.mouse.down = true;
      this.mouse.justPressed = true;
    };
    this._onMouseUp = (event) => {
      if (event.button !== 0) return;
      this.mouse.down = false;
    };
    this._onBlur = () => {
      this.keys.clear();
      this.mouse.down = false;
    };
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
  }

  held(code) {
    return this.keys.has(code);
  }

  pressed(code) {
    return this.justPressed.has(code);
  }

  get moveX() {
    const left = this.held('ArrowLeft') || this.held('KeyA');
    const right = this.held('ArrowRight') || this.held('KeyD');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  get moveY() {
    const up = this.held('ArrowUp') || this.held('KeyW');
    const down = this.held('ArrowDown') || this.held('KeyS');
    return (down ? 1 : 0) - (up ? 1 : 0);
  }

  get throwPressed() {
    return this.mouse.justPressed || this.justPressed.has('Space');
  }

  endFrame() {
    this.justPressed.clear();
    this.mouse.justPressed = false;
  }
}

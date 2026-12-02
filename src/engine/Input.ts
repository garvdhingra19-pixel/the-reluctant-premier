import { Vector2 } from 'three';

export class Input {
  private readonly keys = new Set<string>();
  private readonly stick = new Vector2();
  private readonly drag = new Vector2();
  private readonly pointer = new Vector2();
  private readonly movement = new Vector2();
  private jumpPending = false;
  private orbitPointer?: number;
  private stickPointer?: number;
  private jumpButton: HTMLButtonElement;

  constructor(canvas: HTMLCanvasElement, mobile: HTMLElement, interact: () => void, objectives: () => void, enabled: () => boolean) {
    const joystick = document.createElement('div');
    joystick.className = 'joystick';
    joystick.setAttribute('aria-label', 'Movement joystick');
    const nub = document.createElement('span');
    joystick.append(nub);
    this.jumpButton = document.createElement('button');
    this.jumpButton.className = 'touch-jump';
    this.jumpButton.textContent = 'Jump';
    const action = document.createElement('button');
    action.className = 'touch-action';
    action.textContent = 'Interact';
    mobile.append(joystick, this.jumpButton, action);
    action.addEventListener('click', interact);
    this.jumpButton.addEventListener('pointerdown', event => {
      event.preventDefault();
      if (enabled()) this.jumpPending = true;
    });
    this.jumpButton.addEventListener('click', () => { if (enabled()) this.jumpPending = true; });

    window.addEventListener('keydown', event => {
      if (!enabled() || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.target instanceof HTMLButtonElement && ['Tab', 'Space', 'Enter'].includes(event.code)) return;
      if (['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space','KeyE','Tab'].includes(event.code)) {
        event.preventDefault();
        this.keys.add(event.code);
      }
      if (event.repeat) return;
      if (event.code === 'Space') this.jumpPending = true;
      if (event.code === 'KeyE') interact();
      if (event.code === 'Tab') objectives();
    });
    window.addEventListener('keyup', event => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.clear());
    window.addEventListener('contextmenu', event => { if (event.target === canvas) event.preventDefault(); });

    canvas.addEventListener('pointerdown', event => {
      if (!enabled() || this.orbitPointer !== undefined) return;
      this.orbitPointer = event.pointerId;
      this.pointer.set(event.clientX, event.clientY);
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId === this.orbitPointer && enabled()) {
        this.drag.x += event.clientX - this.pointer.x;
        this.drag.y += event.clientY - this.pointer.y;
        this.pointer.set(event.clientX, event.clientY);
      }
    });
    const endOrbit = (event: PointerEvent) => {
      if (event.pointerId === this.orbitPointer) this.orbitPointer = undefined;
    };
    canvas.addEventListener('pointerup', endOrbit);
    canvas.addEventListener('lostpointercapture', endOrbit);

    const setStick = (event: PointerEvent) => {
      const bounds = joystick.getBoundingClientRect();
      this.stick.set((event.clientX - bounds.left - bounds.width / 2) / (bounds.width * .37),
        (event.clientY - bounds.top - bounds.height / 2) / (bounds.height * .37)).clampLength(0, 1);
      nub.style.setProperty('--stick-x', `${this.stick.x * 34}px`);
      nub.style.setProperty('--stick-y', `${this.stick.y * 34}px`);
    };
    joystick.addEventListener('pointerdown', event => {
      if (!enabled() || this.stickPointer !== undefined) return;
      this.stickPointer = event.pointerId;
      joystick.setPointerCapture(event.pointerId);
      setStick(event);
    });
    joystick.addEventListener('pointermove', event => {
      if (event.pointerId === this.stickPointer && enabled()) setStick(event);
    });
    const endStick = (event: PointerEvent) => {
      if (event.pointerId !== this.stickPointer) return;
      this.stickPointer = undefined;
      this.stick.set(0, 0);
      nub.style.setProperty('--stick-x', '0px');
      nub.style.setProperty('--stick-y', '0px');
    };
    joystick.addEventListener('pointerup', endStick);
    joystick.addEventListener('lostpointercapture', endStick);
  }

  get direction() {
    return this.movement.set(
      Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA')) + this.stick.x,
      Number(this.keys.has('KeyS')) - Number(this.keys.has('KeyW')) + this.stick.y
    ).clampLength(0, 1);
  }
  get running() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.stick.lengthSq() > .92; }
  orbit() {
    const { x, y } = this.drag;
    this.drag.set(0, 0);
    return { x, y };
  }
  jump() {
    const pending = this.jumpPending;
    this.jumpPending = false;
    return pending;
  }
  clear() {
    this.keys.clear();
    this.stick.set(0, 0);
    this.drag.set(0, 0);
    this.jumpPending = false;
  }
}

/** Buttons on the screen, for phones and tablets. Shown only once a finger touches the game. */
const BUTTONS = [['special', 'POWER'], ['big', 'BIG POWER'], ['block', 'BLOCK'], ['hit', 'HIT']];
const DEAD = 12, REACH = 46; // how far a thumb must slide before it counts; how far the knob follows

export class TouchPad {
  /** @param {HTMLElement} root  element the pad is built in */
  constructor(root) {
    Object.assign(this, { root, held: {}, pause: false, stick: null });
    root.innerHTML = `<div class="stick"><i></i></div><div class="buttons">${BUTTONS.map(([id, text]) => `<button type="button" tabindex="-1" class="${id}">${text}</button>`).join('')}</div><button type="button" tabindex="-1" class="pause" aria-label="Pause">II</button>`;
    this.knob = root.querySelector('.stick i');
    this.#stick(root.querySelector('.stick'));
    for (const [id] of BUTTONS) this.#button(root.querySelector(`.${id}`), id);
    root.querySelector('.pause').addEventListener('pointerdown', e => { e.preventDefault(); this.pause = true; });
    root.addEventListener('contextmenu', e => e.preventDefault());
  }

  #button(node, name) {
    const set = on => { this.held[name] = on; node.classList.toggle('on', on); };
    node.addEventListener('pointerdown', e => { e.preventDefault(); node.setPointerCapture(e.pointerId); set(true); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(type, () => set(false));
  }

  #stick(zone) {
    const move = e => {
      if (!this.stick || e.pointerId !== this.stick.id) return;
      const x = e.clientX - this.stick.x, y = e.clientY - this.stick.y, far = Math.hypot(x, y), k = Math.min(1, REACH / (far || 1)), lean = far > DEAD ? 1 : 0;
      this.knob.style.transform = `translate(${x * k}px, ${y * k}px)`;
      const ax = Math.abs(x) / (far || 1), ay = Math.abs(y) / (far || 1);
      Object.assign(this.held, { left: !!lean && x < 0 && ax > 0.38, right: !!lean && x > 0 && ax > 0.38, up: !!lean && y < 0 && ay > 0.52, down: !!lean && y > 0 && ay > 0.42 });
    };
    const stop = e => {
      if (!this.stick || e.pointerId !== this.stick.id) return;
      this.stick = null; this.knob.style.transform = '';
      Object.assign(this.held, { left: false, right: false, up: false, down: false });
    };
    zone.addEventListener('pointerdown', e => {
      e.preventDefault(); zone.setPointerCapture(e.pointerId);
      const box = zone.getBoundingClientRect();
      this.stick = { id: e.pointerId, x: box.left + box.width / 2, y: box.top + box.height / 2 };
      move(e);
    });
    zone.addEventListener('pointermove', move);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, stop);
  }

  /** @param {{big?:string|null}} [o]  what the big button would do right now; it lights up when there is something */
  show(visible, { big = null } = {}) {
    if (this.root.hidden === visible) { this.root.hidden = !visible; if (!visible) this.held = {}; }
    if (this.big === big) return;
    this.big = big;
    const node = this.root.querySelector('.big');
    node.classList.toggle('ready', !!big); node.classList.toggle('full', big === 'SUPER'); node.textContent = big ?? 'BIG POWER';
  }
}

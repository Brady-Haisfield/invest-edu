/**
 * Which keys do what. Codes are places on the keyboard, so other keyboard layouts work too.
 * One player gets the easiest layout; two players share the keyboard, one at each end.
 */
export const KEYS = {
  solo: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], block: ['Space'], hit: ['KeyA'], special: ['KeyS'], big: ['KeyD'] },
  duel: [
    { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], block: ['Space'], hit: ['KeyF'], special: ['KeyG'], big: ['KeyH'] },
    { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], block: ['KeyJ', 'Numpad0'], hit: ['KeyK', 'Numpad1'], special: ['KeyL', 'Numpad2'], big: ['Semicolon', 'Numpad3'] },
  ],
};
/** How they are written on the keycaps. */
export const CAPS = {
  solo: { left: '←', right: '→', up: '↑', down: '↓', block: 'SPACE', hit: 'A', special: 'S', big: 'D' },
  duel: [
    { left: 'A', right: 'D', up: 'W', down: 'S', block: 'SPACE', hit: 'F', special: 'G', big: 'H' },
    { left: '←', right: '→', up: '↑', down: '↓', block: 'J', hit: 'K', special: 'L', big: ';' },
  ],
};
/** In menus. The first list works for either player. */
export const MENU_KEYS = {
  both: { ok: ['Enter', 'NumpadEnter', 'Space'], back: ['Escape', 'Backspace'] },
  0: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], ok: ['KeyF'], back: ['KeyG'] },
  1: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], ok: ['KeyK', 'Numpad1'], back: ['KeyL', 'Numpad2'] },
};
/** Buttons of a standard game controller. */
export const PAD = { up: [12], down: [13], left: [14], right: [15], hit: [0, 2], special: [1], big: [3], block: [4, 5, 6, 7] };

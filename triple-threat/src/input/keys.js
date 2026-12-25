/** Which keys do what. Codes are places on the keyboard, so other keyboard layouts work too. */
export const KEYS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], punch: ['KeyF'], kick: ['KeyG'], special: ['KeyH'], power: ['KeyR'], super: ['KeyT'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], punch: ['KeyK', 'Numpad1'], kick: ['KeyL', 'Numpad2'], special: ['Semicolon', 'Numpad3'], power: ['KeyO', 'Numpad4'], super: ['KeyP', 'Numpad5'] },
];
/** How they are written on the keycaps. */
export const CAPS = [
  { left: 'A', right: 'D', up: 'W', down: 'S', punch: 'F', kick: 'G', special: 'H', power: 'R', super: 'T' },
  { left: '←', right: '→', up: '↑', down: '↓', punch: 'K', kick: 'L', special: ';', power: 'O', super: 'P' },
];
/** In menus. The first list works for either player. */
export const MENU_KEYS = {
  both: { ok: ['Enter', 'NumpadEnter', 'Space'], back: ['Escape', 'Backspace'] },
  0: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], ok: ['KeyF'], back: ['KeyG'] },
  1: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], ok: ['KeyK', 'Numpad1'], back: ['KeyL', 'Numpad2'] },
};
/** Buttons of a standard game controller. */
export const PAD = { up: [12], down: [13], left: [14], right: [15], kick: [0], special: [1], punch: [2], power: [3], both: [4], super: [5, 7] };

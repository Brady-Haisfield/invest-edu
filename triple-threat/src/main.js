/** Start here: builds the parts, shows a loading bar, then hands over to the title screen. */
import { App } from './app.js';
import { Sound } from './audio/sound.js';
import { Input } from './input/input.js';
import { TouchPad } from './input/touch.js';
import { Options } from './options.js';
import { Art } from './render/art.js';
import { Title } from './screens/title.js';

const loading = document.getElementById('loading');

try {
  const small = Math.min(innerWidth, innerHeight) * Math.min(2, devicePixelRatio || 1) < 620; // phones: open drawings at a smaller size
  const options = new Options(), touch = new TouchPad(document.getElementById('pad')), sound = new Sound(options), input = new Input(window, touch);
  const art = new Art(small ? { shrink: 0.47, budget: 14e6 } : { budget: 60e6 });
  await art.first();
  const app = new App(document.getElementById('game'), { options, touch, sound, input, art });
  input.onUse = () => sound.wake();
  loading.remove();
  app.go(new Title(app));
  globalThis.game = app; // handy in the browser's console
} catch (error) {
  console.error(error);
  loading.textContent = location.protocol === 'file:' ? 'Please open the single-file version of the game (triple-threat.html).' : 'The game could not be loaded. Please reload the page.';
}

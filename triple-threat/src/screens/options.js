/** The settings list, used by the main menu and the pause menu. */
import { List } from '../ui/list.js';

const onOff = value => (value ? 'ON' : 'OFF');

export function optionsList(app, close, place) {
  const { options, sound } = app;
  const level = (name, note) => ({ text: name.toUpperCase(), note, value: () => (options[name] ? String(options[name]) : 'OFF'), turn: dir => { options.set(name, Math.max(0, Math.min(10, options[name] + dir))); sound.level(options); } });
  const flag = (name, text, note) => ({ text, note, value: () => onOff(options[name]), turn: () => options.set(name, !options[name]) });
  const items = [
    level('music', 'HOW LOUD THE MUSIC IS'), level('sounds', 'HOW LOUD HITS AND VOICES ARE'),
    flag('shake', 'SCREEN SHAKE', 'THE PICTURE JUMPS ON BIG HITS'),
    flag('flashes', 'BRIGHT FLASHES', 'SWITCH OFF IF FLASHING LIGHTS BOTHER YOU'),
    flag('items', 'ITEMS', 'POWER-UPS DROP IN DURING A ROUND'),
    { text: 'ROUND TIME', note: 'SECONDS FOR EACH ROUND', value: () => String(options.seconds), turn: () => options.set('seconds', options.seconds === 60 ? 99 : options.seconds === 99 ? 30 : 60) },
  ];
  if (document.fullscreenEnabled) items.push({ text: 'FULL SCREEN', note: 'FILL THE WHOLE SCREEN', value: () => onOff(document.fullscreenElement), turn: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { /* not allowed here */ }); } });
  return new List([...items, { text: 'BACK', note: '', act: close }], { size: 14.5, ...place });
}

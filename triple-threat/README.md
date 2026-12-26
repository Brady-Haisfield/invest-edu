# Triple Threat

A one-on-one arcade fighting game for the web browser, with three original
fighters: **Max** the triathlete, **Brady** the god and **Jon** the angler. Fight
the computer or a friend on the same keyboard. Nothing to install, no internet
needed, and it also works on phones, tablets and with game controllers.

This folder is on its own. It has nothing to do with the Meridian app in the
rest of this repository.

## Play

Build the game once (see below) and double-click `dist/triple-threat.html`.
Everything is inside that one file, so it can be copied or sent to anyone.

| | One player | Two players: 1 | Two players: 2 |
|---|---|---|---|
| Move, jump, crouch | arrow keys | `W` `A` `S` `D` | arrow keys |
| Block | `Space` | `Space` | `J`, or number pad `0` |
| Hit | `A` | `F` | `K` or `1` |
| Power, alone or with a direction | `S` | `G` | `L` or `2` |
| Big power | `D` | `H` | `;` or `3` |

- **Hit** picks the right punch or kick by itself. Keep tapping for a combo, then
  finish with power. In the air, crouching or leaning in it does something else.
- **Block** stops high and low attacks. Holding away from the opponent also blocks,
  but then sweeps must be blocked crouching and jump attacks standing.
- **Throw** someone who hides behind a block: up close, hold toward them and hit.
  Grabbed yourself? Tap block quickly.
- **Big power** is the power-up from half a bar, and the super move at a full bar.
- **Dash:** tap left or right twice. **Pause:** `Esc`

"How to play" in the main menu shows all of this, and "Practice" gives endless
power to try every move.

## Fighters

| | Max, the triathlete | Brady, the god | Jon, the angler |
|---|---|---|---|
| Power | **Disc Wheel** slings a spinning race wheel | **Thunderbolt** calls down lightning | **Cast and Hook** reels them in |
| Toward + power | **Bike Charge** rides his race bike straight into them | **Bow Down** forces them to their knees | **Tackle** goes shoulder first |
| Up or down + power | **Butterfly** bursts out of the water, beats jump attacks | **Ascend** rises in a pillar of light | **Fly Cast** snags jumpers |
| Power-up | **Race Mode** faster, stronger, shrugs off hits | **God Mode** heals, everyone must bow | **Heavy Line** reaches across the screen |
| Super | **Swim Bike Run** | **Judgment Day** | **Catch of the Day** |

Items also drop in during a round: health, power, damage, speed and a shield.

**Froth Bros Unite:** in roughly one match in three a can of stout falls, once. Whoever
catches it drinks it, the fighter who is *not* in this fight flies in, pours his own can
over the opponent, and the opponent melts. That wins the round. In "Practice", the pause
menu can drop one at any time.

## Work on it

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run build     # dist/triple-threat.html (one file) and dist/site/ (for a web host)
npm test          # rules, moves, computer opponent, files
npm run demo      # films dist/triple-threat-demo.mp4; needs ffmpeg and Playwright
```

To change the game without building, serve this folder with any web server
(for example `python3 -m http.server`) and open it in a browser. There is no
framework and no library in the finished game.

| Folder | What is in it |
|---|---|
| `src/game` | Rules only: fighters, moves, computer opponent. No drawing, no sound, runs in Node |
| `src/render` | Everything on the canvas: stages, fighters, effects, health bars |
| `src/screens`, `src/ui` | Title, fighter select, options, the fight itself |
| `src/input`, `src/audio` | Keys, controllers, touch buttons; effects, announcer, music |
| `src/art` | Poses and timing of every animation, shared by the rules and the pictures |
| `assets` | Drawings, stages, portraits, sounds, fonts |
| `tools` | One-file build, sound maker, demo recorder |
| `tests` | `npm test` |

Numbers worth playing with are in `src/game/rules.js` (health, speed, power-ups,
items), `src/game/moves.js` (every move) and `src/game/ai.js` (how good the
computer is).

## Where things come from

- **Fighters** are 3D characters made for this game in [Blender](https://www.blender.org),
  starting from the free body, clothes and textures of
  [MakeHuman](https://static.makehumancommunity.org/about/license.html) (CC0),
  and rendered to pictures. **Stages and objects** are original 3D models. The
  programs that make the pictures are not part of this folder.
- **Sounds, music and the announcer** are made from scratch by `tools/sound`.
- **Fonts** are Anton and Barlow Condensed, both under the SIL Open Font
  License; see `assets/fonts`.

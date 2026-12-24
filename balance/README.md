# Ровно! — a number balance with real machines

A game for a child who can count and knows the written numbers. He puts blocks on both sides of a machine. It works only when both sides are equal: `3 = 2 + 1`.

Russian (Fox) and English (Owl); one tap changes the language. Everything is spoken, nothing has to be read. It runs in Chrome on an Android tablet, installs to the home screen and works offline. Progress stays on the tablet.

| Machine | What he does | What it teaches |
| --- | --- | --- |
| Truck bridge | The deck tips like a seesaw. When it is level, the trucks can cross. | Parts of a number to 10; sums on either side of `=`; `2 + 2 = 3 + 1` |
| Crane | The beam is level, so the floor can be lifted onto the house. | The “number house”: all ways to split 3 to 10, in order |
| Rocket | It stands straight when both boosters carry the same. | The missing part; making ten; deciding first, then testing |
| Car ferry | It floats level and sails. | Counting one by one; five and some more; teens as ten and some more |

`=` is never “now comes the answer”. It always means “the same on both sides”, and the sign on the board is drawn from the tilt of the machine: it opens to `>` or `<` while one side is heavier.

A wrong load is not an error. The machine tips, and he can see which way.

**For grown-ups:** hold the grey gear for two seconds. There are all levels, free play, questions worth asking, settings, and a button that tries the sound. A small red sign on the gear means that the sound is switched off.

## Working on it

Plain JavaScript modules, no build step. Serve the folder and open it: `python3 -m http.server`, then `/balance/`. Add `?debug` to drive it from the console (`app`).

- `js/levels.js`: every task, in order. `js/lines.js`: every spoken line in both languages.
- `js/play.js`: the balance that all machines share. `js/bridge.js`, `crane.js`, `rocket.js`, `ferry.js`: the machines.
- `tools/make-voice.py`: records the lines and packs them into `voice/`.
- `tools/make-sw.mjs`: refreshes the list of files for offline use. **Run it after every change.**
- `tools/make-page.mjs <empty folder>`: makes the copy for a private claude.ai page. That page may not load `.glb` and `.hdr` files, so the copy carries them as text.

Models, skies, fonts and voices: see `js/credits.js`. The Russian voice may not be used commercially.

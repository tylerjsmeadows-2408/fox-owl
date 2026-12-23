# Space

The whole solar system for a preschooler: every planet and the big moons up close, black holes that bend space, Yuri Gagarin's flight, Apollo 11, and rockets to build and land anywhere. Russian first, English one tap away. It runs in Chrome on an Android tablet, installs to the home screen, and works offline.

Nothing is collected or sent anywhere. Hold the gear for two seconds for the grown-ups' panel: sound, music, subtitles, picture quality and all credits.

## Changing it

- Everything that is spoken lives in `js/lines.js`, Russian and English side by side.
- After changing a line, record it with `tools/make-voice.py` (what it needs is written at the top). Lines without a recording are read by the tablet's own voice.
- After changing any file here, run `node tools/make-sw.mjs`, so that tablets that already have the app get the new version.

## Voices

Computer voices, not recordings of the real people. Russian: [Silero](https://github.com/snakers4/silero-models), CC BY-NC-SA 4.0, so the app may not be sold with it. English: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0. Pictures, maps and models are credited in the app.

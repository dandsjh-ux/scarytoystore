# The Toy Shop After Dark

A spooky first-person 3D find-the-toy game for Year 1, built with three.js.
Tap the glowing circles to walk, drag or use the arrows to look around, and tap the toy the narrator asks for. Twenty toys to find, creepy watching toys, flickering lights and jump scares (switch to **Gentle** mode on the start screen to turn the scares off).

Play: open `index.html` from a web server (for example `python -m http.server`), or via GitHub Pages.

## Narration

All 96 lines are pre-recorded with HeyGen Voice (free) through OpenRouter (`heygen/heygen-voice-1-turbo:free`, voice "felicity") and live in `audio/`. The lines are in `js/narration.js`. To re-record:

```
set OPENROUTER_API_KEY=your-key
python tools/record_narration.py --only find_teddy   # one line
python tools/record_narration.py --force             # everything
```

The key is only read from the environment and never written into the game. Needs ffmpeg.

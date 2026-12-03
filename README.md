# Stillness — Ambient Piano Daily Practice

A calm, offline-capable Progressive Web App (PWA) for a **15-minute daily piano practice routine** focused on **ambient chord progressions** (both **major** and **minor**) and **smooth chord inversions**.

Built with zero build steps and zero external dependencies so it runs instantly from GitHub Pages, works 100% offline on an iPad or laptop at your piano, and synthesizes a warm felt-piano + lush hall reverb directly in the browser via the Web Audio API.

**Live App (GitHub Pages):** `https://wawelk.github.io/Stillness-ambient-piano/`

---

## Features

- **15-Minute Guided Daily Routine (4 Blocks)** — Alternates **Major** and **Minor** keys automatically each day:
  1. **Inversion Warm-Up (3 min)** — Practice Root Position, 1st Inversion, and 2nd Inversion of the day's tonic and companion chords.
  2. **Voice-Leading Pairs (4 min)** — Focus on smooth 2-chord transitions with **common tones** (held notes) and moving voices highlighted on the keyboard.
  3. **Ambient Progression (5 min)** — Play the full 4-chord ambient cycle with automatic minimal-movement voice leading at a slow ambient tempo.
  4. **Ambient Drift (3 min)** — Open-ended creative cooldown with rotating texture prompts (*Soft Rolled Chords*, *High Pedal Shimmer*, *Open Fifths*, *Broken Arpeggios*, etc.).
- **12 Curated Ambient Progressions Across All 12 Keys** — 6 Major ambient cycles (*Still Horizon*, *Floating Glass*, *Descending Rain*, *Quiet Meadow*, *Amber Dusk*, *Northern Sky*) and 6 Minor ambient cycles (*Velvet Mist*, *Midnight Felt*, *Drifting Snow*, *Dorian Lantern*, *Distant Shore*, *Rain on Wood*).
- **Progressive Voicing Tiers** — Switch complexity anytime:
  - **Tier 1 · Pure Triads** — Clean 3-note major/minor triads and inversions.
  - **Tier 2 · Ambient Color** — Introduces open `sus2`, `sus4`, and `add9` voicings.
  - **Tier 3 · Lush Extended** — Rich `maj7`, `m7`, and `m9` voicings.
- **Built-in Felt-Piano Synth & Ambient Reverb** — Pure Web Audio API polyphonic felt-piano voice, procedural stereo reverb (*Reverb* mix slider), *Rolled* vs. *Block* chord playback, tempo-synced progression looper, and a toggleable warm tonic *Pad Bed*.
- **Web MIDI + Acoustic Play-Along Support** — Plug in a USB/Bluetooth MIDI keyboard (Chrome/Edge) for live chord & inversion detection with sustain pedal (CC 64) support and auto-advance, or use the interactive 44-key on-screen keyboard and audio looper on acoustic pianos or iPad/iOS.
- **Free Explorer & Progress Journal** — Explore any key, mode, progression, or starting inversion freely, and track your daily streak, total minutes, and 24-key Major/Minor coverage locally in your browser.

---

## Installing & Using the App

### Option 1: Install as an App from GitHub Pages (Recommended)

Once **GitHub Pages** is enabled on this repository (`Settings → Pages → Deploy from a branch → main / (root)`), open:

`https://wawelk.github.io/Stillness-ambient-piano/`

- **iPad / iPhone (Safari):** Open the URL → tap the **Share** button → **Add to Home Screen**.
- **Desktop (Chrome / Edge):** Open the URL → click the **Install** icon in the right side of the address bar.
- **Android (Chrome):** Open the URL → tap the menu (`⋮`) → **Install app** / **Add to Home screen**.

Once installed, the service worker (`sw.js`) caches all assets so you can practice completely **offline**.

### Option 2: Run Locally on Windows (No Node.js Required)

Clone the repository and run the included lightweight PowerShell static server:

```powershell
git clone https://github.com/wawelk/Stillness-ambient-piano.git
cd Stillness-ambient-piano
powershell -ExecutionPolicy Bypass -File .\start-server.ps1
```

Then open **http://localhost:8765/** in your browser.

*(On macOS/Linux, you can serve the folder with any static server, e.g., `python3 -m http.server 8765`.)*

---

## How to Practice Each Day

1. **Open Today's Session** — Check the daily Key Center, Major/Minor focus, and progression preview. Choose your preferred **Voicing Tier** (*Triads*, *Ambient Color*, or *Lush 7/9*).
2. **Connect MIDI (Optional)** — Click **Connect MIDI** in the top-right bar if you're using a USB/Bluetooth MIDI keyboard in Chrome or Edge. On an acoustic piano or iPad, simply use **Play-Along Mode**.
3. **Click "Begin 15-Minute Routine"** — Follow the 4 timed blocks:
   - **Teal keys** show the left-hand bass/root note.
   - **Amber keys** show the right-hand inversion notes (with a small dot `•` on the lowest right-hand note of the inversion).
   - **Green (sage) keys** highlight common tones carried over from the previous chord or correctly matched live notes.
4. **Use the Audio Bar** — Tap **♪ Hear Chord** to audition a single voicing, **▶ Loop Cycle** to play along with a slow ambient loop, toggle **Rolled / Block** or **Pad: On**, and adjust **Tempo** and **Reverb** to taste.
5. **Finish & Log** — Click **✓ Finish & Log** when done to record your session, extend your streak, and mark today's key on your 24-key mastery map.

---

## Project Structure

```text
├── index.html                  # App entry & PWA metadata
├── manifest.webmanifest        # Web App Manifest for Home Screen / desktop install
├── sw.js                       # Offline-first Service Worker cache
├── start-server.ps1            # Zero-dependency local Windows HTTP server
├── icons/                      # SVG & PNG PWA icons (192x192, 512x512)
├── tests/
│   ├── music.test.js           # Unit tests for theory, voice leading, matcher & routine
│   └── test-runner.html        # Browser-based test runner (/tests/test-runner.html)
└── src/
    ├── main.js                 # App controller, routing, MIDI & timer wiring
    ├── styles/main.css         # Nocturnal "Felt & Mist" UI theme
    ├── music/                  # Pure music theory, inversions, voice leading & daily routine
    ├── audio/                  # Web Audio felt-piano synth, procedural reverb & looper
    ├── midi/                   # Web MIDI API input & sustain pedal (CC 64) manager
    ├── store/                  # localStorage persistence for settings, streak & history
    └── components/             # Dashboard, 15m Session Runner, Explorer, Progress & SVG Piano
```

---

## Running Unit Tests

Start the local server (or open your deployed site) and visit:

`http://localhost:8765/tests/test-runner.html`

The test suite verifies key-signature spelling, chord/inversion generation, progressive voicing tiers, minimal-movement voice leading, real-time MIDI chord & inversion matching, and the 15-minute daily routine generator.

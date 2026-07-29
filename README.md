# TypeRacer: Tape Mode

A Tampermonkey userscript that transforms TypeRacer's input into a smooth, scrolling tape display — fully customizable fonts, colors, sound, live WPM, pacemaker ghost, animated keymap overlay, and more.

---

## Demo

![Tape Mode in action](docs/screenshots/demo.gif)

**Live race — scrolling tape with WPM display and green semaphore border**
![In-race tape overlay](docs/screenshots/tape-in-race.png)

---

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) in your browser.
2. **[Click here to install the script](https://github.com/miyakejima/typeracer-tape-mode/raw/refs/heads/main/typeracer-tape-mode.user.js)**

Go to [play.typeracer.com](https://play.typeracer.com) — the tape will appear automatically on your next race.

> Open settings anytime with the **⚙️** button in the bottom-right corner.

---

## Features

### Tape Display
- Smooth, horizontally scrolling text strip replaces the original TypeRacer input
- **Cover Mode** — tape overlays and masks the existing text exactly
- **Smart Lock** — tape snaps to the width of the source text
- **Draggable** — free-position the tape anywhere on screen
- Configurable height, width, font, size, weight, and letter spacing

### 20 Google Fonts
Choose from 20 preloaded fonts — mono, sans, and serif — all loaded automatically:
Roboto Mono · JetBrains Mono · Fira Code · Source Code Pro · IBM Plex Mono · Space Mono · Ubuntu Mono · Inconsolata · PT Mono · Courier Prime · Oxygen Mono · Inter · Roboto · Open Sans · Montserrat · Nunito · Raleway · Merriweather · Roboto Slab · Playfair Display

### Live WPM
- Real-time WPM counter above the tape
- **Rainbow mode** — color shifts by speed tier (white → yellow → cyan → purple)
- Adjustable font size and update rate

### Pacemaker Ghost
- A ghost cursor travels at your target WPM
- Set any speed; color fully customizable

### Semaphore Border
The tape border changes color to match race state:
- 🔴 Red — countdown (3, 2)
- 🟡 Yellow — countdown (1, Go)
- 🟢 Green — ready to type

### Keymap Overlay
An on-screen keyboard rendered at the bottom of the viewport with four modes:

| Mode | Behavior |
|---|---|
| **Off** | Hidden |
| **Static** | Always visible, no highlights |
| **React** | Flashes the key you just pressed (green = correct, red = error) |
| **Next** | Highlights the next key you need to press |

Fully customizable: scale, corner radius, 3D press depth, opacity, and 7 independent colors.

### NK Cream Sound Synthesis
Synthesized mechanical keyboard audio built from filtered broadband noise — a warm mid-range "thock" inspired by the NK Cream switch profile. No samples, no external files — generated in the Web Audio API at runtime. Error keys play a lower-pitched variant. Volume adjustable.

### Visual Effects
- **Particle sparks** — color burst on each correct keypress
- **Dynamic lighting** — glow intensity follows your WPM
- **Focus mode** — dims the entire page while racing (ESC to dismiss)
- **Progress bar** — thin bottom edge fills as you advance through the text

---

## Settings

Open the settings modal with the **⚙️** button. All settings persist across sessions.

### Layout tab
![Layout settings](docs/screenshots/settings-layout.png)

### Typography tab
![Typography settings](docs/screenshots/settings-typography.png)

### Colors tab
![Colors settings](docs/screenshots/settings-colors.png)

### Visuals tab
![Visuals settings](docs/screenshots/settings-visuals.png)

### Keymap tab
![Keymap settings](docs/screenshots/settings-keymap.png)

### Behavior tab (Live WPM · Sound · Pacemaker · Animation)
![Behavior settings](docs/screenshots/settings-behavior.png)

---

## Compatibility

| Site | Status |
|---|---|
| `play.typeracer.com` | ✅ Supported |
| `staging.typeracer.com` | ✅ Supported |
| `data.typeracer.com` | ✅ Supported |

Works with Tampermonkey and Violentmonkey. Requires `GM_setValue` / `GM_getValue` for persistent settings storage.

---

## Credits

| Role | Name |
|---|---|
| Creator — Concept & Design | [miyakejima](https://www.youtube.com/@miyakejima1) |
| Pacemaker concept | [PoemOnTyperacer](https://github.com/PoemOnTyperacer/) |
| Countdown / semaphore logic | [Altrocality](https://github.com/altrocality) |

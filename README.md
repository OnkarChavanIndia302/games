# NEON RUSH — CODEVERSE

**RACE BEYOND THE LIMITS.**

A playable 3D cyberpunk arcade racing game built with **Three.js**, **HTML5**, **CSS3**, and **Vite** for **CODEVERSE**.

---

## Features

- **Genuine 3D Cyberpunk Highway (Three.js)** with optional Bloom post-processing, atmospheric fog, wet reflective asphalt with procedural roughness/puddle maps, scrolling neon lane markings, glowing skyscrapers, holographic billboards, overhead gantries, and distant sky-traffic.
- **Detailed Player Hypercar** with sculpted bodywork, cockpit canopy, GT rear wing, rotating wheels with front steering pivots, glowing headlights/brake lights, neon underglow, animated nitro flame cones, pulsing shield dome, and orbiting magnet field rings.
- **4 Playable Garage Themes** — `VAPOR-X` (Electric Cyan), `PHANTOM-9` (Neon Purple), `VALKYRIE` (Hot Pink), and `APEX-GOLD` (Solar Gold) — with live 3D turntable preview camera.
- **Dynamic Traffic & Obstacles** (object-pooled): Sports Cars, Futuristic Taxis, Cyber SUVs, Neon Trucks, Road Barriers, Roadblocks, and Laser Energy Barriers with fair lane spawning.
- **Power-Ups & Combo System**: Energy Coins, Nitro Cells, Shield Orbs, Coin Magnet, plus Near-Miss combo multipliers and difficulty level progression (`SECTOR 01` → `OVERDRIVE`).
- **Procedural Web Audio Engine**: Speed-reactive engine hum, nitro jet roar, coin chimes, near-miss whoosh, shield shatter, collision boom, level-up chord, ambient cyberpunk synth bassline, and UI sound effects.
- **Responsive Desktop & Mobile Controls**: Keyboard (`WASD` / `Arrow Keys` / `Space` / `P`) plus on-screen touch buttons for mobile devices.
- **Persistence**: High score, total coins, selected car theme, and audio/graphics settings saved via `localStorage`.

---

## How to Run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

To create a production build:

```bash
npm run build
npm run preview
```

---

## Project Structure

```
neon-rush/
  index.html          # Game screens, HUD, garage, modals & touch UI
  styles/
    style.css         # Cyberpunk glassmorphism styles & responsive layout
  src/
    main.js           # Entry point connecting game engine and UI
    config.js         # Palette, road geometry, physics, car themes, levels
    storage.js        # localStorage helpers for high scores & settings
    game.js           # Core Three.js engine, game loop, collisions, scoring
    world.js          # City skyline, wet reflective road, sky & gantries
    player.js         # Hero sports car mesh, animations & attachments
    traffic.js        # Object-pooled oncoming vehicles
    obstacles.js      # Object-pooled barriers, roadblocks & energy gates
    powerups.js       # Object-pooled coins, nitro, shield & magnet pickups
    effects.js        # Particle bursts, exhaust trails, shockwaves & rain
    controls.js       # Keyboard & mobile touch input manager
    audio.js          # Procedural Web Audio synthesizer
    ui.js             # Screen state machine, HUD updates, garage & settings
```

---

## Customizing Cars & Colours

Open `src/config.js` and edit the `CAR_THEMES` array:

- `accent` / `accentHex`: Neon trim, rim glow, and UI highlight color.
- `secondary` / `secondaryHex`: Secondary intake/accent glow.
- `body`: Metallic chassis base color.
- `underglow` & `flame`: Road reflection and nitro exhaust flame colors.
- `stats`: Garage display bars (`speed`, `handling`, `nitro`).

Add a new object to `CAR_THEMES` and it automatically appears in the Garage showroom!

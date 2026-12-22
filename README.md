# Stickman Brawl (Monigotes Cápsula)

Mobile-first 2.5D vertical squad auto-battler built with Vanilla JavaScript ES Modules, HTML5 Canvas 2D, and Web Audio API (no build step required — ready for GitHub Pages / Netlify).

## Features
- **7 Capsule Units (2.5D procedural Canvas):** Espadachín, Escudero, Lancero, Arquero, Mago, Asesino, and Curandero.
- **6 Active Synergies:** *Falange*, *Horda*, *Barrera de acero*, *Círculo arcano*, *Emboscada*, and *Muro inmortal*.
- **Hybrid Combat Flow:** Tactical deployment phase (14 starting gold) + real-time reinforcements (+0.5 gold/s, +0.5 per kill, 25 unit cap per team) to destroy the opponent's 300 HP banner.
- **5 Rotation-Symmetric Tactical Maps:**
  - `Pradera` — Open field
  - `Dos Puentes` — River with two chokepoint bridges
  - `Bosque Emboscada` — Stealth bushes + arrow-blocking rocks
  - `Colina Central` — Elevated plateau (+20% range) with two side ramps (-30% speed)
  - `Ruinas Partidas` — Broken stone walls + mud patches (-50% speed)
- **3 Game Modes:** **🏰 Defiende la Torre** (10 waves, bosses & between-wave upgrades), **⚔️ Escaramuza vs IA**, and **🌐 1v1 con Amigos** (PeerJS WebRTC room code / QR).
- **Tiny Swords Pixel Art + Synthesized Web Audio SFX**, 1x/2x speed, pause, and responsive Phone + PC war-table UI.

## Project Structure
```
stickman-brawl/
├── index.html          # App shell & HUD
├── styles.css          # Layout and button styles
└── src/
    ├── config.js       # World constants, 5 maps, 7 units, synergies
    ├── sound.js        # Web Audio API sound synthesizer
    ├── terrain.js      # Terrain queries & deploy validation
    ├── state.js        # Centralized match state (host/guest snapshot ready)
    ├── simulation.js   # Combat, AI, pathfinding, projectiles, particles
    ├── renderer.js     # 2.5D Canvas renderer with Y-sorting & 180° guest view
    ├── network.js      # PeerJS (WebRTC) host/guest room & state snapshots
    └── main.js         # Entry point, DOM/HUD wiring, pointer input, game loop
```

## Running Locally
Because the project uses native ES modules (`<script type="module">`), serve it over HTTP rather than opening `index.html` directly via `file://`:

```powershell
# With Python
python -m http.server 8080

# Or with Node
npx serve .
```

Then open `http://localhost:8080` in your browser.

## Roadmap
- [x] PeerJS (WebRTC) mobile-to-mobile multiplayer (host phone simulation + 4-letter room code / QR code for guests)
- [x] Blind preparation phase in multiplayer
- [ ] Unit balance tuning & polish

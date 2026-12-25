# Iron Banner — Tiny Swords

Vertical mobile-first + desktop cabinet real-time auto-battler and tower-defense game using authentic **Tiny Swords** pixel-art sprites. Built with **zero build step** — native browser ES modules, Tailwind CDN, HTML5 Canvas 2D, Web Audio API, and PeerJS (WebRTC) for 1v1 multiplayer.

## Features
- **7 Tiny Swords Units:** Espadachín (Swordsman), Escudero (Shieldbearer), Lancero (Lancer), Arquero (Archer), Mago (Mage), Asesino (Assassin), and Curandero (Healer).
- **6 Active Synergies:** *Falange*, *Horda*, *Barrera de acero*, *Círculo arcano*, *Emboscada*, and *Muro inmortal*.
- **24-Stage, 4-Act Campaign ("Defend the Tower"):**
  - 4 handcrafted archipelago Acts (*Pradera del Alba*, *Puentes de Piedragris*, *Sendas de Sombra*, *Bastión de Hierro*) with branching side-nodes, boss castles, and **Normal / Heroic / Iron** difficulty modes.
  - **Campaign-only Meta-Progression:** progressive unit unlocks (Stages 1–6), War Gold on victory & defeat, Troop Upgrades (Lv. 1–3), Kingdom Talents, and buildable Kingdom Structures.
  - Between-wave roguelike perks, localized ambient speech bubbles, and clickable sheep/duck easter eggs.
- **Skirmish vs AI & 1v1 Multiplayer (PeerJS):**
  - 5 tactical maps (`Pradera`, `Dos Puentes`, `Bosque Emboscada`, `Colina Central`, `Ruinas Partidas`) with all 7 units unlocked.
  - Authoritative host simulation, 4-letter room code + QR invite, blind preparation phase, and 180° rotated guest perspective.
- **Animated Home Screen & Polish:**
  - Live 11×18 Tiny Swords island with patrols and clouds, Blue vs. Red clash banner, ES/EN internationalization, synthesized Web Audio SFX + medieval music, 1x/2x speed, and pause.
- **Visual Map Editor (`preview_campaign_acts.html`):**
  - Interactive drag/add/resize/flip/export editor covering Home, Acts I–IV, and all 5 Skirmish/Battle maps (including `defensePaths`, `defenseSlots`, and 180° symmetry duplication).

## Project Structure
```text
stickman-brawl/
├── index.html                  # App shell, overlays & HUD
├── styles.css                  # Cabinet layout, Tiny Swords 9-slice UI & animations
├── preview_campaign_acts.html  # Standalone visual map editor
├── jsconfig.json               # IDE JSDoc IntelliSense config (zero build step)
├── assets/                     # Authentic Tiny Swords spritesheets & UI art
└── src/
    ├── main.js                 # Entry point, controller wiring & main loop
    ├── core/                   # Simulation, rules & config
    │   ├── config.js           # World constants, 5 maps, 7 units, synergies, defense slots/paths
    │   ├── defense.js          # 24 stages, 4 Acts, waves, Heroic/Iron rules, meta-progression
    │   ├── simulation.js       # Combat, AI, pathfinding, projectiles, particles
    │   ├── state.js            # Centralized match state (host/guest snapshot ready)
    │   ├── terrain.js          # Terrain queries & deploy validation
    │   └── types.js            # JSDoc @typedef definitions (zero runtime cost)
    ├── render/                 # Canvas & sprite rendering
    │   ├── icons.js            # Unit sprite portraits & tactical cards
    │   ├── renderer.js         # Battle entities, towers, banners, units, FX & HUD
    │   ├── rendererTerrain.js  # Battle terrain baking, paths, rocks & bushes
    │   ├── sprites.js          # Tiny Swords spritesheet loader & frame drawer
    │   └── tilemapRenderer.js  # Shared tilemap, plateau, foam, cloud shadow & patrol helpers
    ├── scenes/                 # Animated backdrop scenes & static map data
    │   ├── campaignMap.js      # 4-Act campaign map renderer, easter eggs & speech bubbles
    │   ├── campaignMapData.js  # Static Act I–IV island layouts
    │   ├── homeClash.js        # Live Blue vs. Red clash banner animation
    │   ├── homeScene.js        # Live 11×18 Home island renderer
    │   └── homeSceneData.js    # Static Home island layout & patrols
    ├── systems/                # Cross-cutting services
    │   ├── i18n.js             # ES / EN localization strings & helpers
    │   ├── network.js          # PeerJS (WebRTC) host/guest room & state snapshots
    │   └── sound.js            # Web Audio API SFX synthesizer & medieval music
    └── ui/                     # DOM overlays, HUD & canvas input
        ├── campaign.js         # Campaign map overlay, act tabs & stage launching
        ├── hud.js              # In-game HUD, unit inspector, synergies & victory banner
        ├── input.js            # Canvas viewport, deployment, drag-and-drop & defense slots
        ├── multiplayer.js      # 1v1 PeerJS modal, QR code & host/guest handlers
        └── upgrades.js         # Troop upgrades, talents, building & wave perk modals
```

## Running Locally
Because the project uses native ES modules (`<script type="module">`), serve it over HTTP rather than opening `index.html` via `file://`:

```powershell
# With Python
python -m http.server 8080

# Or with Node
npx serve .
```

- Game: `http://localhost:8080`
- Visual Map Editor: `http://localhost:8080/preview_campaign_acts.html`

## Running Tests & Balance Simulator
Zero-dependency test suite using Node's built-in `node:test` runner (module integrity, syntax/import/DOM-ID checks, core gameplay/campaign/network/i18n/balance unit tests, and headless render smoke tests across all 5 maps & 4 Acts):

```powershell
node --test
```

Run the headless Monte Carlo balance simulator across all 24 stages:

```powershell
node scripts/balanceSim.mjs --runs=5 --bot=tactical --mode=normal
node scripts/balanceSim.mjs --runs=5 --bot=upgraded --mode=normal
node scripts/balanceSim.mjs --runs=5 --bot=upgraded --mode=heroic --act=1
```

## Roadmap
- [x] PeerJS (WebRTC) 1v1 multiplayer with 4-letter room code, QR invite & blind preparation
- [x] 24-stage, 4-Act campaign with Normal / Heroic / Iron modes & meta-progression
- [x] Modular `src/` architecture & shared tilemap renderer
- [ ] Redesign / polish the 5 Skirmish & Battle maps
- [ ] Endless / Survival Wave Mode (personal best wave)
- [ ] Daily Challenge / Mutators + active Hero / Commander abilities
- [ ] Remove temporary DEV unlock button & integrate CrazyGames SDK

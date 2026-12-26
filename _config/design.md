# Design

- Look: hand-drawn parchment, but readable first. CSS variables in
  src/styles.css: `--parchment`, `--ink`, `--ink-soft`, `--panel`, `--accent`.
  Reuse them; don't add new colors for UI chrome.
- Fonts: Cinzel (`--font-display`) for headings and names, IM Fell English
  (`--font-body`) for everything else.
- Faction colors live in src/data/factions.json, never in code. Each faction
  has a color, a glyph and optionally an `altColor` (used by the color-blind
  palette toggle in the Layers menu).
- Control is shown three ways at once: fill color, glyph, and the "occupied"
  ring in the home faction's color. Unclaimed (`neutral`) is a hatch with no
  ring. Never rely on color alone.
- Layout: map plus a sidebar (Key / Territory / Changes tabs) and a top bar.
  On upright phones the map sits above the panel.
- View mode is the default. GM-only controls appear only in GM mode.
- Labels and decorations use `pointer-events: none`, so they never block a
  click on a territory.
- New screens (for example Home and Create session) use the same parchment
  panel style as the sidebar.
- War of the Five Kings map: its own look, under `.board` in src/styles.css. As
  minimalist as possible (owner). All water is one blue; a ship in the holder's
  color marks a held sea. Thick borders. No region names unless turned on in Layers.
- Dance of the Dragons map: under `.dance` in src/styles.css. Greens are green with
  gold castles and names, Blacks black with red ones, plus a small G or B badge. House
  name with the place under it; names that don't fit wait until you zoom in. The key
  shows only the three counts (owner).

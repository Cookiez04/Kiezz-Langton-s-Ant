# Minimal Modern Langton’s Ant

A full A–Z specification for a **minimal, modern, non-overstimulating Langton’s Ant** web simulation.

---

## 0. Goal

Build a single-page web app (Canvas-based) that simulates **Langton’s Ant** with:

- Classic **2‑color mode by default**
- Calm, minimal visuals
- Speed control that never goes out of control
- Step-by-step mode
- Smooth camera follow
- High performance via a sparse grid
- Advanced features hidden by default

---

## 1. Product Decisions (Locked Defaults)

### Simulation Defaults

- Mode: **Classic (2 colors)**
- Speed: **2 steps/frame**
- Camera follow: **ON**
- Grid lines: **OFF**
- Ant trail: **OFF**
- Zoom: **1x**
- Auto-zoom: **OFF**
- Max speed cap: **200 steps/frame** (hard cap)

### UI Philosophy

- Always visible:
  - Play / Pause
  - Step
  - Reset
  - Speed slider
- Everything else lives in a collapsed **Advanced** drawer

---

## 2. Visual Design Spec

### Layout

- Fullscreen canvas
- Top-left minimal toolbar
- Bottom-right micro HUD (stats)
- Bottom-left **Advanced** drawer (collapsed)

### Color Themes

#### Dark Theme (Recommended)

- Background: `#0B0D10`
- White cells: background color (empty space)
- Black cells: `#EDEFF2`
- Ant accent: `#FF2D8D`
- UI text: `#EDEFF2` @ 70% opacity
- Buttons: outline on hover, no glow

#### Light Theme (Optional)

- Background: `#FAFAFA`
- Black cells: `#1B1B1B`
- Ant accent: `#2563EB`

### Grid Styling (Optional)

- 1px lines
- 5–8% opacity
- Drawn only in visible area

### Ant Rendering

- Triangle arrow indicating direction
- Size: `cellSize × 0.8`
- Subtle outline or shadow for contrast

---

## 3. Core Simulation Rules

Grid squares are either **white** or **black**.

### Rules Per Step

- On **white** cell:
  - Turn right
  - Flip cell to black
  - Move forward
- On **black** cell:
  - Turn left
  - Flip cell to white
  - Move forward

### Direction Encoding

```
0 = up
1 = right
2 = down
3 = left
```

- Right turn: `(dir + 1) % 4`
- Left turn: `(dir + 3) % 4`

### Movement Deltas

- Up: `(0, -1)`
- Right: `(1, 0)`
- Down: `(0, 1)`
- Left: `(-1, 0)`

---

## 4. Data Structures

### Sparse Grid

Only **black cells** are stored.

- Data structure: `Set<string>`
- Key format: `"x,y"`

Operations:

- Check: `blackCells.has(key)`
- Flip to black: `blackCells.add(key)`
- Flip to white: `blackCells.delete(key)`

### Ant State

```js
{
  x: 0,
  y: 0,
  dir: 0
}
```

### Camera State

```js
{
  cx: 0,
  cy: 0,
  zoom: 1
}
```

---

## 5. Rendering Strategy

### Visibility-Based Drawing

- Do NOT render infinite grid
- Calculate visible bounds from camera + canvas size
- Draw only black cells within bounds

### Draw Order

1. Clear canvas
2. Draw black cells
3. Draw grid (if enabled)
4. Draw ant
5. Render UI overlays (HTML)

---

## 6. Animation Loop

- Use `requestAnimationFrame`
- If running:
  - Execute `stepsPerFrame`
  - Enforce hard cap: `≤ 200`

### Speed Mapping

UI slider: `0–100`

```
stepsPerFrame = floor((value / 100)^2 × 200) + 1
```

This provides fine control at low speeds.

---

## 7. Camera Behavior

### Follow Mode (Default)

- Target camera center = ant position
- Smooth interpolation:

```
camera.cx += (targetX - camera.cx) × 0.12
camera.cy += (targetY - camera.cy) × 0.12
```

### Zoom

- Range: `0.25x – 6x`
- Mouse wheel or slider (optional)

---

## 8. UI Specification

### Toolbar (Top-Left)

- Play / Pause
- Step
- Reset
- Speed slider

### HUD (Bottom-Right)

- Step counter
- Speed (steps/frame)
- Zoom level

### Advanced Drawer

- Theme toggle
- Grid toggle
- Camera follow toggle
- Zoom slider
- Max speed cap
- Export PNG (optional)
- Reset view

---

## 9. Input & Controls

### Keyboard

- `Space`: Play / Pause
- `S`: Step
- `R`: Reset
- `G`: Toggle grid
- `F`: Toggle follow
- `+ / -`: Zoom

### Mouse

- Drag to pan (follow OFF)
- Scroll to zoom

---

## 10. Reset Behavior

Reset performs:

- Clear `blackCells`
- Reset ant to origin
- Reset step counter
- Recenter camera
- Preserve UI preferences

---

## 11. Performance Guardrails

- Max steps/frame: **200**
- Auto-pause if black cell count > 2M
- Disable expensive visuals if frame time > 30ms

---

## 12. Upgrade Path (Optional / Advanced)

### Chunked Grid

- Chunk size: `64×64`
- Map structure:

```
Map<chunkKey, Set<cellKey>>
```

Only render visible chunks.

### Heatmap Trail

- Opacity-based decay
- No color changes

### Multi-Color Mode

- Hidden under Advanced
- Never default

---

## 13. File Structure

```
/langtons-ant
├─ index.html
├─ style.css
└─ app.js
```

---

## 14. Implementation Checklist (A–Z)

A. Setup fullscreen canvas B. Handle DPI scaling C. Initialize state objects D. Encode grid keys E. Implement ant step logic F. Batch step execution G. Camera smoothing H. World-to-screen transform I. Visible bounds calculation J. Render black cells K. Render ant L. Optional grid M. Animation loop N. Play/Pause logic O. Step button P. Reset logic Q. Speed curve R. HUD updates S. Keyboard shortcuts T. Theme system U. Zoom handling V. Pan handling W. Follow toggle X. Performance safety Y. Export feature Z. Final polish

---

## 15. Acceptance Criteria

- Smooth performance at default speed
- Ant always visible
- Speed feels controllable
- No visual overload
- Clean, minimal UI
- Reliable reset
- Step button executes exactly one move


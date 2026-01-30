const canvas = document.getElementById("world");
const ctx = canvas.getContext("2d");

const ui = {
  toggleRun: document.getElementById("toggleRun"),
  stepOnce: document.getElementById("stepOnce"),
  reset: document.getElementById("reset"),
  toggleFollow: document.getElementById("toggleFollow"),
  speed: document.getElementById("speed"),
  speedValue: document.getElementById("speedValue"),
  stepCount: document.getElementById("stepCount"),
  zoomValue: document.getElementById("zoomValue"),
  antCount: document.getElementById("antCount"),
  spectatingName: document.getElementById("spectatingName"),
  theme: document.getElementById("theme"),
  themeEaster: document.getElementById("themeEaster"),
  gridToggle: document.getElementById("gridToggle"),
  followToggle: document.getElementById("followToggle"),
  heatToggle: document.getElementById("heatToggle"),
  zoom: document.getElementById("zoom"),
  maxSpeed: document.getElementById("maxSpeed"),
  newAntName: document.getElementById("newAntName"),
  placeAnt: document.getElementById("placeAnt"),
  placementHint: document.getElementById("placementHint"),
  antSelect: document.getElementById("antSelect"),
  antNameInput: document.getElementById("antNameInput"),
  renameAnt: document.getElementById("renameAnt"),
  removeAnt: document.getElementById("removeAnt"),
  exportPng: document.getElementById("exportPng"),
  resetView: document.getElementById("resetView"),
  placementOverlay: document.getElementById("placementOverlay"),
  placementCursor: document.getElementById("placementCursor"),
};

const state = {
  blackCells: new Set(),
  ants: [{ id: 1, name: "Atlas", x: 0, y: 0, dir: 0 }],
  nextAntId: 2,
  spectatingId: 1,
  placingAnt: false,
  camera: { cx: 0, cy: 0, zoom: 1 },
  steps: 0,
  running: false,
  grid: false,
  follow: true,
  heat: false,
  heatMap: new Map(),
  maxSpeedCap: 200,
  stepsPerFrame: 2,
  stepAccumulator: 0,
  lastFrameTime: performance.now(),
  lastHeatDecay: performance.now(),
  dpr: window.devicePixelRatio || 1,
  viewWidth: 0,
  viewHeight: 0,
  baseCellSize: 12,
};

const themeMap = {
  dark: {
    background: "#0B0D10",
    cell: "#EDEFF2",
    ant: "#FF2D8D",
    grid: "rgba(237, 239, 242, 0.06)",
  },
  light: {
    background: "#FAFAFA",
    cell: "#1B1B1B",
    ant: "#2563EB",
    grid: "rgba(27, 27, 27, 0.08)",
  },
};

const directions = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const encodeKey = (x, y) => `${x},${y}`;

const parseKey = (key) => {
  const comma = key.indexOf(",");
  return {
    x: Number(key.slice(0, comma)),
    y: Number(key.slice(comma + 1)),
  };
};

const adjectives = [
  "Swift",
  "Silent",
  "Neon",
  "Cosmic",
  "Fuzzy",
  "Mellow",
  "Glide",
  "Nova",
  "Lunar",
  "Drift",
  "Velvet",
  "Pixel",
];

const nouns = [
  "Fox",
  "Moth",
  "Comet",
  "Glitch",
  "Signal",
  "Wave",
  "Echo",
  "Rune",
  "Orbit",
  "Spark",
  "Pulse",
  "Byte",
];

const buildRandomName = () => {
  const left = adjectives[Math.floor(Math.random() * adjectives.length)];
  const right = nouns[Math.floor(Math.random() * nouns.length)];
  return `${left} ${right}`;
};

const makeUniqueName = (base) => {
  const existing = new Set(state.ants.map((ant) => ant.name));
  if (!existing.has(base)) {
    return base;
  }
  let counter = 2;
  while (existing.has(`${base} ${counter}`)) {
    counter += 1;
  }
  return `${base} ${counter}`;
};

const createAnt = (x = 0, y = 0, dir = Math.floor(Math.random() * 4), name) => ({
  id: state.nextAntId++,
  name: makeUniqueName(name || buildRandomName()),
  x,
  y,
  dir,
});

const resizeCanvas = () => {
  const rect = canvas.getBoundingClientRect();
  state.dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * state.dpr;
  canvas.height = rect.height * state.dpr;
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  state.viewWidth = rect.width;
  state.viewHeight = rect.height;
};

const formatSpeed = (value) => {
  if (value >= 10) {
    return `${Math.round(value)}`;
  }
  if (value >= 1) {
    return value.toFixed(1);
  }
  return value.toFixed(2);
};

const updateSpeed = () => {
  const value = Number(ui.speed.value);
  const mapped = ((value / 100) ** 2) * state.maxSpeedCap;
  state.stepsPerFrame = clamp(mapped, 0, state.maxSpeedCap);
  ui.speedValue.textContent = `${formatSpeed(state.stepsPerFrame)}`;
};

const updateZoomHud = () => {
  ui.zoomValue.textContent = `${state.camera.zoom.toFixed(2)}x`;
};

const updateStepHud = () => {
  ui.stepCount.textContent = `${state.steps}`;
};

const updateAntHud = () => {
  ui.antCount.textContent = `${state.ants.length}`;
};

const updateSpectatingHud = () => {
  const ant = state.ants.find((entry) => entry.id === state.spectatingId) || state.ants[0];
  ui.spectatingName.textContent = ant ? ant.name : "-";
};

const setTheme = (theme) => {
  document.body.dataset.theme = theme;
  ui.themeEaster.textContent = theme === "dark" ? "Flashbang Here" : "";
};

const updateFollowButton = () => {
  ui.toggleFollow.textContent = state.follow ? "Roam" : "Follow";
};

const setFollow = (value) => {
  state.follow = value;
  ui.followToggle.checked = value;
  updateFollowButton();
};

const setSpectating = (id) => {
  const ant = state.ants.find((entry) => entry.id === id);
  if (!ant) {
    return;
  }
  state.spectatingId = id;
  ui.antSelect.value = `${id}`;
  ui.antNameInput.value = ant.name;
  updateSpectatingHud();
};

const updateAntSelect = () => {
  const current = state.spectatingId;
  ui.antSelect.innerHTML = "";
  state.ants.forEach((ant) => {
    const option = document.createElement("option");
    option.value = `${ant.id}`;
    option.textContent = ant.name;
    ui.antSelect.appendChild(option);
  });
  if (state.ants.length > 0) {
    setSpectating(current || state.ants[0].id);
  } else {
    ui.antNameInput.value = "";
    ui.spectatingName.textContent = "-";
  }
};

const updatePlacementState = () => {
  ui.placeAnt.textContent = state.placingAnt ? "Click canvas..." : "Plant Ant";
  ui.placementHint.textContent = state.placingAnt ? "Click anywhere to drop the ant." : "";
  ui.placementOverlay.classList.toggle("show", state.placingAnt);
};

const resetSimulation = () => {
  state.blackCells.clear();
  state.ants = state.ants.map((ant, index) => {
    if (index === 0) {
      return { ...ant, x: 0, y: 0, dir: 0 };
    }
    const offset = 4 + Math.floor(Math.random() * 6);
    const signX = Math.random() > 0.5 ? 1 : -1;
    const signY = Math.random() > 0.5 ? 1 : -1;
    return { ...ant, x: offset * signX, y: offset * signY, dir: Math.floor(Math.random() * 4) };
  });
  state.heatMap.clear();
  state.steps = 0;
  state.camera.cx = 0;
  state.camera.cy = 0;
  updateStepHud();
  updateAntHud();
  updateAntSelect();
};

const resetView = () => {
  const focus = state.ants.find((ant) => ant.id === state.spectatingId) || state.ants[0];
  state.camera.cx = focus.x;
  state.camera.cy = focus.y;
  state.camera.zoom = 1;
  ui.zoom.value = "1";
  updateZoomHud();
};

const toggleRunning = () => {
  state.running = !state.running;
  ui.toggleRun.textContent = state.running ? "Pause" : "Play";
};

const bumpHeat = (x, y) => {
  if (!state.heat) {
    return;
  }
  const key = encodeKey(x, y);
  const current = state.heatMap.get(key) || 0;
  state.heatMap.set(key, Math.min(current + 0.35, 3));
};

const stepAnt = (ant) => {
  const key = encodeKey(ant.x, ant.y);
  const isBlack = state.blackCells.has(key);
  if (isBlack) {
    state.blackCells.delete(key);
    ant.dir = (ant.dir + 3) % 4;
  } else {
    state.blackCells.add(key);
    ant.dir = (ant.dir + 1) % 4;
  }
  const delta = directions[ant.dir];
  ant.x += delta.x;
  ant.y += delta.y;
  bumpHeat(ant.x, ant.y);
};

const stepBatch = (count) => {
  for (let i = 0; i < count; i += 1) {
    state.ants.forEach((ant) => stepAnt(ant));
    if (state.blackCells.size > 2_000_000) {
      state.running = false;
      ui.toggleRun.textContent = "Play";
      break;
    }
    state.steps += 1;
  }
  updateStepHud();
};

const getTheme = () => themeMap[document.body.dataset.theme || "dark"];

const toScreen = (x, y) => {
  const cellSize = state.baseCellSize * state.camera.zoom;
  return {
    x: (x - state.camera.cx) * cellSize + state.viewWidth / 2,
    y: (y - state.camera.cy) * cellSize + state.viewHeight / 2,
  };
};

const toWorld = (screenX, screenY) => {
  const cellSize = state.baseCellSize * state.camera.zoom;
  return {
    x: Math.round((screenX - state.viewWidth / 2) / cellSize + state.camera.cx),
    y: Math.round((screenY - state.viewHeight / 2) / cellSize + state.camera.cy),
  };
};

const getVisibleBounds = () => {
  const cellSize = state.baseCellSize * state.camera.zoom;
  const halfWidth = state.viewWidth / cellSize / 2;
  const halfHeight = state.viewHeight / cellSize / 2;
  return {
    minX: Math.floor(state.camera.cx - halfWidth) - 1,
    maxX: Math.ceil(state.camera.cx + halfWidth) + 1,
    minY: Math.floor(state.camera.cy - halfHeight) - 1,
    maxY: Math.ceil(state.camera.cy + halfHeight) + 1,
  };
};

const drawCells = (theme, bounds) => {
  const cellSize = state.baseCellSize * state.camera.zoom;
  ctx.fillStyle = theme.cell;
  state.blackCells.forEach((key) => {
    const { x, y } = parseKey(key);
    if (x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY) {
      return;
    }
    const screen = toScreen(x, y);
    ctx.fillRect(screen.x, screen.y, cellSize, cellSize);
  });
};

const drawHeatmap = (theme, bounds) => {
  if (!state.heat) {
    return;
  }
  const cellSize = state.baseCellSize * state.camera.zoom;
  state.heatMap.forEach((value, key) => {
    if (value <= 0) {
      return;
    }
    const { x, y } = parseKey(key);
    if (x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY) {
      return;
    }
    const screen = toScreen(x, y);
    const alpha = clamp(value / 3, 0.05, 0.7);
    ctx.fillStyle = `rgba(255, 45, 141, ${alpha})`;
    if (document.body.dataset.theme === "light") {
      ctx.fillStyle = `rgba(37, 99, 235, ${alpha})`;
    }
    ctx.fillRect(screen.x, screen.y, cellSize, cellSize);
  });
};

const drawGrid = (theme, bounds) => {
  const cellSize = state.baseCellSize * state.camera.zoom;
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  const startX = toScreen(bounds.minX, 0).x;
  const endX = toScreen(bounds.maxX + 1, 0).x;
  const startY = toScreen(0, bounds.minY).y;
  const endY = toScreen(0, bounds.maxY + 1).y;
  ctx.beginPath();
  for (let x = bounds.minX; x <= bounds.maxX + 1; x += 1) {
    const screenX = toScreen(x, 0).x;
    ctx.moveTo(screenX, startY);
    ctx.lineTo(screenX, endY);
  }
  for (let y = bounds.minY; y <= bounds.maxY + 1; y += 1) {
    const screenY = toScreen(0, y).y;
    ctx.moveTo(startX, screenY);
    ctx.lineTo(endX, screenY);
  }
  ctx.stroke();
};

const drawAnt = (theme, ant) => {
  const cellSize = state.baseCellSize * state.camera.zoom;
  const center = toScreen(ant.x, ant.y);
  const size = cellSize * 0.8;
  const half = size / 2;
  ctx.save();
  ctx.translate(center.x + cellSize / 2, center.y + cellSize / 2);
  ctx.rotate((Math.PI / 2) * ant.dir);
  ctx.beginPath();
  ctx.moveTo(0, -half);
  ctx.lineTo(half, half);
  ctx.lineTo(-half, half);
  ctx.closePath();
  ctx.fillStyle = theme.ant;
  ctx.fill();
  ctx.strokeStyle = theme.background;
  ctx.lineWidth = Math.max(1, cellSize * 0.06);
  ctx.stroke();
  ctx.restore();
};

const render = () => {
  const theme = getTheme();
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, state.viewWidth, state.viewHeight);
  const bounds = getVisibleBounds();
  drawCells(theme, bounds);
  drawHeatmap(theme, bounds);
  if (state.grid) {
    drawGrid(theme, bounds);
  }
  state.ants.forEach((ant) => drawAnt(theme, ant));
};

const updateCamera = () => {
  if (!state.follow) {
    return;
  }
  const focus = state.ants.find((ant) => ant.id === state.spectatingId) || state.ants[0];
  state.camera.cx += (focus.x - state.camera.cx) * 0.12;
  state.camera.cy += (focus.y - state.camera.cy) * 0.12;
};

const loop = (timestamp) => {
  const delta = timestamp - state.lastFrameTime;
  state.lastFrameTime = timestamp;
  if (state.running) {
    updateSpeed();
    state.stepAccumulator += state.stepsPerFrame;
    const stepsToRun = Math.floor(state.stepAccumulator);
    if (stepsToRun > 0) {
      state.stepAccumulator -= stepsToRun;
      stepBatch(stepsToRun);
    }
  }
  if (state.heat && timestamp - state.lastHeatDecay > 200) {
    state.lastHeatDecay = timestamp;
    state.heatMap.forEach((value, key) => {
      const next = value * 0.92;
      if (next < 0.05) {
        state.heatMap.delete(key);
      } else {
        state.heatMap.set(key, next);
      }
    });
  }
  updateCamera();
  render();
  if (delta > 30 && state.grid) {
    state.grid = false;
    ui.gridToggle.checked = false;
  }
  requestAnimationFrame(loop);
};

let dragging = false;
let dragStart = { x: 0, y: 0 };
let cameraStart = { x: 0, y: 0 };

canvas.addEventListener("pointerdown", (event) => {
  if (state.placingAnt) {
    const position = toWorld(event.clientX, event.clientY);
    const requestedName = ui.newAntName.value.trim();
    const ant = createAnt(position.x, position.y, Math.floor(Math.random() * 4), requestedName);
    state.ants.push(ant);
    ui.newAntName.value = "";
    updateAntHud();
    updateAntSelect();
    setSpectating(ant.id);
    state.placingAnt = false;
    updatePlacementState();
    return;
  }
  if (state.follow) {
    return;
  }
  dragging = true;
  dragStart = { x: event.clientX, y: event.clientY };
  cameraStart = { x: state.camera.cx, y: state.camera.cy };
});

canvas.addEventListener("pointermove", (event) => {
  if (state.placingAnt) {
    ui.placementCursor.style.left = `${event.clientX}px`;
    ui.placementCursor.style.top = `${event.clientY}px`;
    return;
  }
  if (!dragging) {
    return;
  }
  const cellSize = state.baseCellSize * state.camera.zoom;
  const dx = (event.clientX - dragStart.x) / cellSize;
  const dy = (event.clientY - dragStart.y) / cellSize;
  state.camera.cx = cameraStart.x - dx;
  state.camera.cy = cameraStart.y - dy;
});

canvas.addEventListener("pointerup", () => {
  dragging = false;
});

canvas.addEventListener("pointerleave", () => {
  dragging = false;
});

canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const delta = event.deltaY * -0.001;
  const next = clamp(state.camera.zoom + delta, 0.25, 6);
  state.camera.zoom = next;
  ui.zoom.value = `${next}`;
  updateZoomHud();
});

window.addEventListener("resize", () => {
  resizeCanvas();
});

ui.toggleRun.addEventListener("click", () => {
  toggleRunning();
});

ui.stepOnce.addEventListener("click", () => {
  if (state.running) {
    toggleRunning();
  }
  stepBatch(1);
  render();
});

ui.reset.addEventListener("click", () => {
  resetSimulation();
});

ui.toggleFollow.addEventListener("click", () => {
  setFollow(!state.follow);
});

ui.speed.addEventListener("input", () => {
  updateSpeed();
});

ui.theme.addEventListener("change", (event) => {
  setTheme(event.target.value);
});

ui.gridToggle.addEventListener("change", (event) => {
  state.grid = event.target.checked;
});

ui.followToggle.addEventListener("change", (event) => {
  setFollow(event.target.checked);
});

ui.heatToggle.addEventListener("change", (event) => {
  state.heat = event.target.checked;
});

ui.zoom.addEventListener("input", (event) => {
  const next = clamp(Number(event.target.value), 0.25, 6);
  state.camera.zoom = next;
  updateZoomHud();
});

ui.maxSpeed.addEventListener("input", (event) => {
  state.maxSpeedCap = clamp(Number(event.target.value), 10, 2000);
  updateSpeed();
});

ui.placeAnt.addEventListener("click", () => {
  state.placingAnt = !state.placingAnt;
  updatePlacementState();
});

ui.antSelect.addEventListener("change", (event) => {
  setSpectating(Number(event.target.value));
});

ui.renameAnt.addEventListener("click", () => {
  const ant = state.ants.find((entry) => entry.id === state.spectatingId);
  if (!ant) {
    return;
  }
  const requested = ui.antNameInput.value.trim();
  ant.name = makeUniqueName(requested || buildRandomName());
  updateAntSelect();
});

ui.removeAnt.addEventListener("click", () => {
  if (state.ants.length <= 1) {
    return;
  }
  const index = state.ants.findIndex((entry) => entry.id === state.spectatingId);
  const removeIndex = index >= 0 ? index : state.ants.length - 1;
  state.ants.splice(removeIndex, 1);
  if (!state.ants.some((entry) => entry.id === state.spectatingId)) {
    state.spectatingId = state.ants[0].id;
  }
  updateAntHud();
  updateAntSelect();
});

ui.exportPng.addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `langtons-ant-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
});

ui.resetView.addEventListener("click", () => {
  resetView();
});

document.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    toggleRunning();
  }
  if (event.key === "s" || event.key === "S") {
    if (state.running) {
      toggleRunning();
    }
    stepBatch(1);
  }
  if (event.key === "r" || event.key === "R") {
    resetSimulation();
  }
  if (event.key === "g" || event.key === "G") {
    state.grid = !state.grid;
    ui.gridToggle.checked = state.grid;
  }
  if (event.key === "f" || event.key === "F") {
    setFollow(!state.follow);
  }
  if (event.key === "+" || event.key === "=") {
    state.camera.zoom = clamp(state.camera.zoom + 0.1, 0.25, 6);
    ui.zoom.value = `${state.camera.zoom}`;
    updateZoomHud();
  }
  if (event.key === "-" || event.key === "_") {
    state.camera.zoom = clamp(state.camera.zoom - 0.1, 0.25, 6);
    ui.zoom.value = `${state.camera.zoom}`;
    updateZoomHud();
  }
});

setTheme("dark");
resizeCanvas();
updateSpeed();
updateZoomHud();
updateStepHud();
updateAntHud();
updateFollowButton();
updateAntSelect();
updateSpectatingHud();
updatePlacementState();
resetSimulation();
requestAnimationFrame(loop);

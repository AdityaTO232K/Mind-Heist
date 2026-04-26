const state = {
  trace: 0,
  z: 20,
  solved: {
    pattern: false,
    grid: false,
    fingerprint: false,
    vault: false,
  },
  sequence: ["A", "C", "B", "D"],
  input: [],
  fragments: new Set(),
  selectedCells: [],
  logs: [],
};

const windows = [...document.querySelectorAll(".window")];
const toast = document.querySelector("#toast");
const logList = document.querySelector("#log-list");
const traceBar = document.querySelector("#trace-bar");
const traceReadout = document.querySelector("#trace-readout");
const secretStatus = document.querySelector("#secret-status");
const focusedTools = new Set(["pattern", "grid", "fingerprint", "vault"]);

function addLog(message) {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  state.logs.unshift(`[${time}] ${message}`);
  state.logs = state.logs.slice(0, 18);
  renderLogs();
}

function renderLogs() {
  logList.innerHTML = state.logs.map((line) => `<li>${line}</li>`).join("");
}

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(notify.timer);
  notify.timer = window.setTimeout(() => toast.classList.remove("show"), 2400);
  addLog(message);
}

function setTrace(value) {
  state.trace = Math.max(0, Math.min(100, value));
  traceBar.style.width = `${state.trace}%`;
  traceReadout.textContent = `${state.trace}%`;
  if (state.trace >= 100) {
    notify("Trace complete. Neural link burned. Restart the mission to try again.");
    document.body.classList.add("failed");
  }
}

function openWindow(name) {
  const win = document.querySelector(`[data-window="${name}"]`);
  if (!win) return;

  if ((name === "grid" && !state.solved.pattern) || (name === "fingerprint" && !state.solved.grid) || (name === "vault" && !state.solved.fingerprint)) {
    notify("Memory node locked. Complete the previous breach first.");
    setTrace(state.trace + 4);
    return;
  }

  if (focusedTools.has(name)) {
    focusedTools.forEach((toolName) => {
      if (toolName !== name) {
        document.querySelector(`[data-window="${toolName}"]`)?.classList.remove("active");
      }
    });
  }

  win.classList.add("active");
  positionWindow(win);
  focusWindow(win);
}

function focusWindow(win) {
  windows.forEach((item) => item.classList.remove("focused"));
  win.classList.add("focused");
  win.style.zIndex = String(++state.z);
}

function positionWindow(win) {
  if (window.matchMedia("(max-width: 900px)").matches) {
    win.style.left = "";
    win.style.top = "";
    return;
  }

  const name = win.dataset.window;
  const workspaceWidth = window.innerWidth - 280;
  const width = win.offsetWidth || 480;
  const height = win.offsetHeight || 320;
  const rightLane = Math.max(520, workspaceWidth - width - 18);
  const maxLeft = Math.max(12, workspaceWidth - width - 12);
  const maxTop = Math.max(12, window.innerHeight - height - 86);
  const layouts = {
    mission: [14, 64],
    browser: [14, 402],
    map: [rightLane, 66],
    logs: [rightLane, 382],
    pattern: [rightLane, 118],
    grid: [rightLane, 86],
    fingerprint: [rightLane, 82],
    vault: [rightLane, 150],
  };
  const [left, top] = layouts[name] || [rightLane, 110];

  win.style.left = `${Math.min(Math.max(12, left), maxLeft)}px`;
  win.style.top = `${Math.min(Math.max(52, top), maxTop)}px`;
}

function arrangeOpenWindows() {
  windows.filter((win) => win.classList.contains("active")).forEach(positionWindow);
}

function completeStep(step) {
  if (state.solved[step]) return;
  state.solved[step] = true;
  const node = document.querySelector(`.node[data-open="${step}"]`);
  if (node) {
    node.classList.remove("locked");
    node.classList.add("complete", "unlocked");
  }

  if (step === "pattern") {
    document.querySelector('.node[data-open="grid"]').classList.remove("locked");
    document.querySelector('.node[data-open="grid"]').classList.add("unlocked");
    notify("Pattern lock stabilized. Cipher grid is now reachable.");
  }

  if (step === "grid") {
    document.querySelector('.node[data-open="fingerprint"]').classList.remove("locked");
    document.querySelector('.node[data-open="fingerprint"]').classList.add("unlocked");
    notify("Cipher fragments locked. Memory imprint is now reachable.");
  }

  if (step === "fingerprint") {
    document.querySelector('.node[data-open="vault"]').classList.remove("locked");
    document.querySelector('.node[data-open="vault"]').classList.add("unlocked");
    notify("Imprint accepted. Vault door exposed.");
    document.querySelector("#vault-text").textContent = "PHRASE READY";
    document.querySelector("#vault-copy").textContent = "The secret can now be extracted from the memory vault.";
  }
}

function initDragging() {
  windows.forEach((win) => {
    const bar = win.querySelector(".window-bar");
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    win.addEventListener("pointerdown", () => focusWindow(win));

    bar.addEventListener("pointerdown", (event) => {
      if (event.target.closest(".window-close")) return;
      if (window.matchMedia("(max-width: 900px)").matches) return;
      dragging = true;
      offsetX = event.clientX - win.offsetLeft;
      offsetY = event.clientY - win.offsetTop;
      bar.setPointerCapture(event.pointerId);
    });

    bar.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const maxX = window.innerWidth - win.offsetWidth - 272;
      const maxY = window.innerHeight - win.offsetHeight - 76;
      win.style.left = `${Math.max(8, Math.min(maxX, event.clientX - offsetX))}px`;
      win.style.top = `${Math.max(8, Math.min(maxY, event.clientY - offsetY))}px`;
    });

    bar.addEventListener("pointerup", () => {
      dragging = false;
    });
  });
}

function initPatternPuzzle() {
  const display = document.querySelector("#sequence-display");
  const pad = document.querySelector("#pattern-pad");
  const playButton = document.querySelector("#play-sequence");

  display.innerHTML = state.sequence.map((tone) => `<div class="pulse" data-pulse="${tone}"></div>`).join("");

  function flash(tone, index) {
    window.setTimeout(() => {
      const pulse = document.querySelector(`[data-pulse="${tone}"]`);
      const button = document.querySelector(`[data-tone="${tone}"]`);
      pulse.classList.add("active");
      button.classList.add("flash");
      window.setTimeout(() => {
        pulse.classList.remove("active");
        button.classList.remove("flash");
      }, 360);
    }, index * 470);
  }

  playButton.addEventListener("click", () => {
    state.sequence.forEach(flash);
  });

  pad.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tone]");
    if (!button || state.solved.pattern) return;
    const tone = button.dataset.tone;
    state.input.push(tone);
    button.classList.add("flash");
    window.setTimeout(() => button.classList.remove("flash"), 160);

    const expected = state.sequence[state.input.length - 1];
    if (tone !== expected) {
      state.input = [];
      setTrace(state.trace + 12);
      notify("Pattern mismatch. Trace spike detected.");
      return;
    }

    if (state.input.length === state.sequence.length) {
      completeStep("pattern");
    }
  });
}

function initCipherPuzzle() {
  const grid = document.querySelector("#cipher-grid");
  const status = document.querySelector("#fragment-status");
  const rows = [
    "66A0V0SS",
    "E3A2D790",
    "8DF85341",
    "4F04A931",
    "6B405BD6",
    "6A387A3F",
    "E69C2118",
    "2E08D629",
  ];

  const targets = {
    V0SS: ["0-4", "0-5", "0-6", "0-7"],
    "7A3": ["5-4", "5-5", "5-6"],
  };

  grid.innerHTML = rows
    .flatMap((row, rowIndex) =>
      row.split("").map((char, colIndex) => `<button class="cipher-cell" data-id="${rowIndex}-${colIndex}">${char}</button>`)
    )
    .join("");

  function updateStatus() {
    status.textContent = `${state.fragments.size} / 2 fragments locked`;
  }

  grid.addEventListener("click", (event) => {
    const cell = event.target.closest(".cipher-cell");
    if (!cell || state.solved.grid) return;

    cell.classList.toggle("selected");
    const id = cell.dataset.id;
    if (state.selectedCells.includes(id)) {
      state.selectedCells = state.selectedCells.filter((item) => item !== id);
    } else {
      state.selectedCells.push(id);
    }

    for (const [fragment, ids] of Object.entries(targets)) {
      const hasExactMatch = ids.length === state.selectedCells.length && ids.every((targetId) => state.selectedCells.includes(targetId));
      if (hasExactMatch) {
        state.fragments.add(fragment);
        ids.forEach((targetId) => document.querySelector(`[data-id="${targetId}"]`).classList.add("locked"));
        document.querySelectorAll(".cipher-cell.selected").forEach((item) => item.classList.remove("selected"));
        state.selectedCells = [];
        notify(`Fragment ${fragment} locked.`);
        updateStatus();
      }
    }

    if (state.selectedCells.length > 4) {
      document.querySelectorAll(".cipher-cell.selected").forEach((item) => item.classList.remove("selected"));
      state.selectedCells = [];
      setTrace(state.trace + 8);
      notify("Invalid fragment selection. Trace increased.");
    }

    if (state.fragments.size === 2) {
      completeStep("grid");
    }
  });
}

function initFingerprintPuzzle() {
  const options = document.querySelector("#print-options");
  options.innerHTML = [0, 1, 2, 3]
    .map((_, index) => `<button class="print-option ${index === 2 ? "correct" : ""}" data-correct="${index === 2}"><div class="print-lines"></div></button>`)
    .join("");

  options.addEventListener("click", (event) => {
    const option = event.target.closest(".print-option");
    if (!option || state.solved.fingerprint) return;

    if (option.dataset.correct === "true") {
      option.classList.add("selected");
      completeStep("fingerprint");
    } else {
      setTrace(state.trace + 10);
      notify("False imprint. Neural defense stirred.");
    }
  });
}

function initVault() {
  document.querySelector("#extract-secret").addEventListener("click", () => {
    if (!state.solved.fingerprint) {
      notify("Vault is still encrypted.");
      setTrace(state.trace + 5);
      return;
    }

    state.solved.vault = true;
    secretStatus.textContent = "EXTRACTED";
    secretStatus.style.color = "var(--green)";
    document.querySelector("#vault-text").textContent = "SILVER HARBOR";
    document.querySelector("#vault-copy").textContent = "Vault phrase stolen. Mission complete.";
    notify("Mission complete. Secret extracted: SILVER HARBOR.");
  });
}

function initInterface() {
  document.querySelector("#boot-button").addEventListener("click", () => {
    document.querySelector("#boot-screen").classList.add("hidden");
    notify("Neural relay connected. Mission loaded.");
  });

  document.querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openWindow(button.dataset.open));
  });

  document.querySelectorAll(".window-close").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });

    button.addEventListener("click", (event) => {
      event.stopPropagation();
      event.target.closest(".window").classList.remove("active");
    });
  });

  document.querySelector("#purge-logs").addEventListener("click", () => {
    state.logs = ["[system] Noise purged. Trace unaffected."];
    renderLogs();
  });

  window.setInterval(() => {
    const now = new Date();
    document.querySelector("#clock").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }, 1000);

  window.setInterval(() => {
    if (!state.solved.vault && !document.body.classList.contains("failed")) {
      setTrace(state.trace + 1);
    }
  }, 7000);

  arrangeOpenWindows();
  window.addEventListener("resize", arrangeOpenWindows);
}

function initNeuralBackground() {
  const canvas = document.querySelector("#neural-bg");
  const ctx = canvas.getContext("2d");
  const points = Array.from({ length: 72 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.0009,
    vy: (Math.random() - 0.5) * 0.0009,
  }));

  function resize() {
    canvas.width = window.innerWidth * devicePixelRatio;
    canvas.height = window.innerHeight * devicePixelRatio;
  }

  function draw() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#03070a";
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.43;
    const cy = h * 0.48;
    ctx.strokeStyle = "rgba(72, 184, 255, 0.18)";
    ctx.lineWidth = 2 * devicePixelRatio;

    for (let i = 0; i < 26; i += 1) {
      ctx.beginPath();
      const rx = (190 + i * 7) * devicePixelRatio;
      const ry = (110 + i * 5) * devicePixelRatio;
      ctx.ellipse(cx + Math.sin(i) * 18, cy + Math.cos(i) * 10, rx, ry, Math.sin(i) * 0.3, 0, Math.PI * 2);
      ctx.stroke();
    }

    points.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > 1) p.vx *= -1;
      if (p.y < 0 || p.y > 1) p.vy *= -1;
    });

    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const a = points[i];
        const b = points[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.16) {
          ctx.strokeStyle = `rgba(34, 245, 199, ${0.14 - dist * 0.55})`;
          ctx.lineWidth = devicePixelRatio;
          ctx.beginPath();
          ctx.moveTo(a.x * w, a.y * h);
          ctx.lineTo(b.x * w, b.y * h);
          ctx.stroke();
        }
      }
    }

    points.forEach((p) => {
      ctx.fillStyle = "rgba(34, 245, 199, 0.75)";
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 2.2 * devicePixelRatio, 0, Math.PI * 2);
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize);
  resize();
  draw();
}

initNeuralBackground();
initDragging();
initPatternPuzzle();
initCipherPuzzle();
initFingerprintPuzzle();
initVault();
initInterface();
addLog("[system] NEURO/OS initialized.");
addLog("[relay] Target 001 linked: Elias Voss.");

(() => {
  "use strict";

  const { config, input, renderer, simulation } = window.Steelshift;
  const canvas = document.getElementById("game");
  const overlay = document.getElementById("overlay");
  const panelTitle = document.getElementById("panel-title");
  const panelCopy = document.getElementById("panel-copy");
  const action = document.getElementById("action");
  const actionLabel = document.getElementById("action-label");
  const actionKey = document.getElementById("action-key");
  const pauseButton = document.getElementById("pause");
  const pauseLabel = document.getElementById("pause-label");
  const speed = document.getElementById("speed");
  const speedLabel = document.getElementById("speed-label");
  const gap = document.getElementById("gap");
  const exit = document.getElementById("exit");
  const hold = document.getElementById("hold");
  const holdReading = document.getElementById("hold-reading");

  const panels = {
    ready: ["Pursuit ready", "Pass two slab trucks. Stay close behind the target for 3 seconds.", "Start chase", "Space"],
    paused: ["Paused", "", "Resume chase", "Esc"],
    won: ["Target caught", "You held position behind the target for 3 seconds.", "Run again", "Space"],
    lost: ["Target escaped", "The target reached the bypass exit first.", "Retry chase", "Space"],
  };

  const step = 1 / 120;
  const mphPerMeterPerSecond = 2.236936;
  const scene = renderer.create(canvas);
  const controls = input.create({ start, pause: togglePause });
  let state = simulation.createState();
  let previousTime = null;
  let accumulated = 0;
  let shownMode;
  let shownBoost = false;
  hold.max = config.holdSeconds;

  function start() {
    if (state.mode === "running" || state.mode === "paused") return;
    state = simulation.createState();
    state.mode = "running";
    resetFrameClock();
    canvas.focus({ preventScroll: true });
    updatePanel();
  }

  function togglePause() {
    if (state.mode === "running") {
      state.mode = "paused";
      controls.clear();
    } else if (state.mode === "paused") {
      state.mode = "running";
      canvas.focus({ preventScroll: true });
    } else {
      return;
    }
    resetFrameClock();
    updatePanel();
  }

  function resetFrameClock() {
    previousTime = null;
    accumulated = 0;
  }

  function updatePanel() {
    if (shownMode === state.mode) return;
    shownMode = state.mode;
    const panel = panels[shownMode];
    const isPaused = shownMode === "paused";
    overlay.hidden = !panel;
    pauseButton.disabled = shownMode !== "running" && !isPaused;
    pauseLabel.textContent = isPaused ? "Resume" : "Pause";
    if (!panel) return;
    const [title, copy, label, key] = panel;
    panelTitle.textContent = title;
    panelCopy.textContent = copy;
    panelCopy.hidden = !copy;
    actionLabel.textContent = label;
    actionKey.textContent = key;
    action.setAttribute("aria-keyshortcuts", isPaused ? "Escape" : "Space");
  }

  function updateHud() {
    const targetGap = state.target.z - state.player.z;
    const boostActive = state.boostTime > 0;
    if (shownBoost !== boostActive) {
      shownBoost = boostActive;
      speedLabel.textContent = boostActive ? "Boost" : "Speed";
      speedLabel.parentElement.classList.toggle("is-boosting", boostActive);
    }
    speed.textContent = Math.round(state.player.speed * mphPerMeterPerSecond);
    gap.textContent = `${targetGap < 0 ? "−" : ""}${Math.ceil(Math.abs(targetGap))}`;
    exit.textContent = Math.ceil(Math.max(0, config.length - state.target.z));
    hold.value = state.hold;
    holdReading.textContent = `${(Math.floor(state.hold * 10 + 1e-8) / 10).toFixed(1)} / ${config.holdSeconds} s`;
    hold.parentElement.classList.toggle("in-range", Boolean(state.inRange));
  }

  function frame(time) {
    const delta = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.1);
    previousTime = time;
    if (state.mode === "running") {
      accumulated += delta;
      while (accumulated >= step && state.mode === "running") {
        simulation.step(state, controls.drive, step);
        accumulated -= step;
      }
      scene.draw(state);
      updateHud();
      updatePanel();
    }
    requestAnimationFrame(frame);
  }

  action.addEventListener("click", () => {
    if (state.mode === "paused") togglePause();
    else start();
  });
  pauseButton.addEventListener("click", togglePause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.mode === "running") togglePause();
  });

  scene.draw(state);
  updateHud();
  updatePanel();
  requestAnimationFrame(frame);
})();

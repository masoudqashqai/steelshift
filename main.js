(() => {
  "use strict";

  const { config, input, renderer, simulation, audio } = window.Steelshift;
  const byId = (id) => document.getElementById(id);
  const canvas = byId("game");
  const screen = canvas.parentElement;
  const overlay = byId("overlay");
  const panelTitle = byId("panel-title");
  const panelCopy = byId("panel-copy");
  const action = byId("action");
  const actionLabel = byId("action-label");
  const actionKey = byId("action-key");
  const pauseButton = byId("pause");
  const pauseLabel = byId("pause-label");
  const soundButton = byId("sound");
  const soundState = byId("sound-state");
  const speed = byId("speed");
  const speedLabel = byId("speed-label");
  const gap = byId("gap");
  const gapUnit = byId("gap-unit");
  const deadline = byId("deadline");
  const deadlineLabel = byId("deadline-label");
  const deadlineUnit = byId("deadline-unit");
  const hud = byId("hud");
  const hudHealth = byId("hud-health");
  const healthReading = byId("health-reading");
  const healthPips = [...byId("health-bar").children];
  const encounterCue = byId("encounter-cue");
  const results = byId("results");
  const resultHits = byId("result-hits");
  const resultTime = byId("result-time");
  const resultBest = byId("result-best");

  const panels = {
    ready: ["Pursuit ready", "Weave past traffic and close to 40 m. Land three clean hits from behind.", "Start chase", "Space"],
    paused: ["Paused", "", "Resume chase", "Esc"],
    won: ["Boss disabled", "", "Run again", "Space"],
    lost: ["Target escaped", "The target reached the bypass exit.", "Retry chase", "Space"],
  };

  const step = 1 / 120;
  const kmhPerMeterPerSecond = 3.6;
  const soundKey = "steelshift.soundMuted";
  const bestKey = "steelshift.v1.2.bestTime";
  const scene = renderer.create(canvas);
  const sound = audio.create();
  const controls = input.create({ start, pause: togglePause, sound: toggleSound });
  let state = simulation.createState();
  let muted = readPreference(soundKey) === "1";
  let bestTime = Number(readPreference(bestKey));
  let previousTime = null;
  let accumulated = 0;
  let shownMode;
  let shownPhase;
  let shownBoost = false;

  if (!Number.isFinite(bestTime) || bestTime <= 0) bestTime = null;
  updateSoundButton();

  function readPreference(key) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }

  function writePreference(key, value) {
    try { window.localStorage.setItem(key, value); } catch { /* Keep the preference for this tab. */ }
  }

  function updateSoundButton() {
    sound.setMuted(muted);
    soundButton.setAttribute("aria-pressed", String(!muted));
    soundState.textContent = muted ? "Off" : "On";
  }

  function toggleSound() {
    muted = !muted;
    sound.unlock();
    updateSoundButton();
    writePreference(soundKey, muted ? "1" : "0");
  }

  function start() {
    if (state.mode === "running" || state.mode === "paused") return;
    sound.unlock();
    sound.begin();
    state = simulation.createState();
    state.mode = "running";
    resetFrameClock();
    canvas.focus({ preventScroll: true });
    updateHud();
    updatePanel();
    updateAudio();
    scene.draw(state);
  }

  function togglePause() {
    if (state.mode === "running") pause();
    else if (state.mode === "paused") {
      sound.unlock();
      state.mode = "running";
      canvas.focus({ preventScroll: true });
      resetFrameClock();
      updatePanel();
      updateAudio();
    }
  }

  function pause() {
    state.mode = "paused";
    controls.clear();
    resetFrameClock();
    updateHud();
    updatePanel();
    updateAudio();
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
    const isResult = shownMode === "won" || shownMode === "lost";
    overlay.hidden = !panel;
    results.hidden = !isResult;
    screen.classList.toggle("is-won", shownMode === "won");
    pauseButton.disabled = shownMode !== "running" && !isPaused;
    pauseLabel.textContent = isPaused ? "Resume" : "Pause";
    if (!panel) return;
    const [title, copy, label, key] = panel;
    panelTitle.textContent = title;
    panelCopy.textContent = state.failure === "timeout" ? "The boss outlasted the encounter." : copy;
    panelCopy.hidden = !panelCopy.textContent;
    actionLabel.textContent = label;
    actionKey.textContent = key;
    action.setAttribute("aria-keyshortcuts", isPaused ? "Escape" : "Space");

    if (isResult) {
      if (shownMode === "won" && (bestTime === null || state.elapsed < bestTime)) {
        bestTime = state.elapsed;
        writePreference(bestKey, String(bestTime));
      }
      resultHits.textContent = `${config.encounter.health - state.boss.hp} / ${config.encounter.health}`;
      resultTime.textContent = `${state.elapsed.toFixed(2)} s`;
      resultBest.textContent = bestTime === null ? "—" : `${bestTime.toFixed(2)} s`;
    }
  }

  function displayDistance(meters, reading, unit) {
    const magnitude = Math.abs(meters);
    const kilometers = magnitude >= 1000;
    const distance = kilometers ? (magnitude / 1000).toFixed(2) : Math.ceil(magnitude);
    reading.textContent = `${meters < 0 ? "−" : ""}${distance}`;
    unit.textContent = kilometers ? "km" : "m";
  }

  function updateHud() {
    const { boss, player, target } = state;
    const isBoss = state.phase === "boss";
    const targetGap = target.z - player.z;
    const boostActive = state.boostTime > 0;
    if (shownPhase !== state.phase) {
      shownPhase = state.phase;
      hud.classList.toggle("is-boss", isBoss);
      hudHealth.hidden = !isBoss;
      deadlineLabel.textContent = isBoss ? "Escape in" : "To deadline";
    }
    if (shownBoost !== boostActive) {
      shownBoost = boostActive;
      speedLabel.textContent = boostActive ? "Boost" : "Speed";
      speedLabel.parentElement.classList.toggle("is-boosting", boostActive);
    }
    speed.textContent = Math.round(player.speed * kmhPerMeterPerSecond);
    displayDistance(targetGap, gap, gapUnit);
    if (isBoss) {
      deadline.textContent = (Math.ceil(boss.timeLeft * 10) / 10).toFixed(1);
      deadlineUnit.textContent = "s";
    } else {
      displayDistance(Math.max(0, config.engagementDeadline - target.z), deadline, deadlineUnit);
    }
    if (!isBoss) {
      showCue("");
      return;
    }

    healthReading.textContent = `${boss.hp} / ${config.encounter.health}`;
    healthPips.forEach((pip, index) => pip.classList.toggle("filled", index < boss.hp));
    hudHealth.classList.toggle("is-critical", boss.hp <= 1);
    hudHealth.classList.toggle("is-hit", boss.hitFlash > 0);
    let cue = boss.engagedCue > 0 ? "Boss engaged" : "";
    if (boss.warning < 0) cue = "← Swerve left";
    if (boss.warning > 0) cue = "Swerve right →";
    showCue(state.mode === "running" ? cue : "");
  }

  function showCue(cue) {
    if (encounterCue.textContent === cue) return;
    encounterCue.textContent = cue;
    encounterCue.hidden = !cue;
  }

  function updateAudio() {
    const { player } = state;
    const { throttle, brake } = controls.drive;
    const speedFactor = Math.min(1, player.speed / 55);
    const scrub = speedFactor * Math.max(player.offRoad ? 0.72 : 0, brake * 0.48 + Math.abs(player.steer) * 0.52);
    sound.setScene(state.mode, state.phase);
    sound.update({ speed: player.speed, throttle, scrub });
    for (const event of state.events.splice(0)) sound.play(event);
  }

  function frame(time) {
    const delta = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.1);
    previousTime = time;
    if (state.mode === "running") {
      accumulated += delta;
      while (accumulated >= step && state.mode === "running") {
        const previousHealth = state.boss.hp;
        simulation.step(state, controls.drive, step);
        accumulated -= step;
        // Present the resolved contact pose before advancing past the impact.
        if (state.boss.hp < previousHealth) break;
      }
      scene.draw(state, controls.drive.throttle);
      updateHud();
      updatePanel();
      updateAudio();
    }
    requestAnimationFrame(frame);
  }

  action.addEventListener("click", () => {
    if (state.mode === "paused") togglePause();
    else start();
  });
  pauseButton.addEventListener("click", togglePause);
  soundButton.addEventListener("click", toggleSound);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.mode === "running") pause();
  });

  scene.draw(state);
  updateHud();
  updatePanel();
  updateAudio();
  requestAnimationFrame(frame);
})();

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
  const healthPips = Array.from({ length: config.encounter.health }, () => document.createElement("span"));
  byId("health-bar").replaceChildren(...healthPips);
  const encounterCue = byId("encounter-cue");
  const results = byId("results");
  const resultIcon = byId("result-icon");
  const resultRecord = byId("result-record");
  const resultHits = byId("result-hits");
  const resultTime = byId("result-time");
  const resultBest = byId("result-best");

  const panels = {
    ready: ["Pursuit ready", `Close to ${config.encounter.range} m, then land ${config.encounter.health} rear or side hits in ${config.encounter.duration} s.`, "Start chase", "Space"],
    paused: ["Paused", "", "Resume chase", "Esc"],
    won: ["Mission complete", "The target has stopped.", "Run again", "Space"],
    lost: ["Mission failed", "The target reached the exit before engagement.", "Retry chase", "Space"],
  };

  const step = 1 / 120;
  const kmhPerMeterPerSecond = 3.6;
  const soundKey = "steelshift.soundMuted";
  const bestKey = "steelshift.v1.6.bestTime";
  const scene = renderer.create(canvas);
  const sound = audio.create();
  const controls = input.create({ start, pause: togglePause, sound: toggleSound });
  let state = simulation.createState();
  let muted = readPreference(soundKey) === "1";
  let bestTime = Number(readPreference(bestKey));
  let previousTime = null;
  let previousPose = null;
  let accumulated = 0;
  let shownMode;
  let shownPhase;
  let shownPower;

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
    scene.draw(state);
    updateHud();
    updatePanel();
    updateAudio();
  }

  function resetFrameClock() {
    previousTime = null;
    previousPose = null;
    accumulated = 0;
  }

  function capturePose({ player, target, trucks, traffic, elapsed }) {
    const position = ({ x, z }) => ({ x, z });
    return {
      player: position(player),
      target: position(target),
      trucks: trucks.map(position),
      traffic: traffic.map(position),
      elapsed
    };
  }

  function updatePanel() {
    if (shownMode === state.mode) return;
    shownMode = state.mode;
    const panel = panels[shownMode];
    const isPaused = shownMode === "paused";
    const isWin = shownMode === "won";
    const isLoss = shownMode === "lost";
    const isResult = isWin || isLoss;
    const isRecord = isWin && (bestTime === null || state.elapsed < bestTime);
    overlay.hidden = !panel;
    results.hidden = !isResult;
    resultBest.parentElement.hidden = !isWin;
    screen.classList.toggle("is-won", isWin);
    screen.classList.toggle("is-lost", isLoss);
    resultIcon.hidden = !isResult;
    resultRecord.hidden = !isRecord;
    resultRecord.textContent = isRecord ? "New best" : "";
    pauseButton.disabled = shownMode !== "running" && !isPaused;
    pauseLabel.textContent = isPaused ? "Resume" : "Pause";
    if (!panel) return;
    const [title, copy, label, key] = panel;
    panelTitle.textContent = title;
    panelCopy.textContent = state.failure === "timeout" ? "Time ran out during the fight." : copy;
    panelCopy.hidden = !panelCopy.textContent;
    actionLabel.textContent = label;
    actionKey.textContent = key;
    action.setAttribute("aria-keyshortcuts", isPaused ? "Escape" : "Space");

    if (isResult) {
      if (isRecord) {
        bestTime = state.elapsed;
        writePreference(bestKey, String(bestTime));
      }
      resultHits.textContent = `${config.encounter.health - state.boss.hp} / ${config.encounter.health}`;
      resultTime.textContent = `${state.elapsed.toFixed(2)} s`;
      resultBest.textContent = bestTime === null ? "—" : `${bestTime.toFixed(2)} s`;
      action.focus({ preventScroll: true });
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
    const isResult = state.mode === "won" || state.mode === "lost";
    const targetGap = target.z - player.z;
    const power = player.roughTimer > 0 || player.slipTimer > 0 ? "slow" : state.boostTime > 0 ? "boost" : "";
    if (shownPhase !== state.phase) {
      shownPhase = state.phase;
      hud.classList.toggle("is-boss", isBoss);
      hudHealth.hidden = !isBoss;
    }
    if (shownPower !== power) {
      shownPower = power;
      speedLabel.textContent = power === "slow" ? "Slow" : power === "boost" ? "Boost" : "Speed";
      speedLabel.parentElement.classList.toggle("is-boosting", power === "boost");
      speedLabel.parentElement.classList.toggle("is-slowed", power === "slow");
    }
    speed.textContent = Math.round(player.speed * kmhPerMeterPerSecond);
    displayDistance(targetGap, gap, gapUnit);
    if (isResult) {
      deadlineLabel.textContent = "Chase ended";
      deadline.textContent = "—";
      deadlineUnit.textContent = "";
    } else if (isBoss) {
      deadlineLabel.textContent = "Escape in";
      deadline.textContent = (Math.ceil(boss.timeLeft * 10) / 10).toFixed(1);
      deadlineUnit.textContent = "s";
    } else {
      deadlineLabel.textContent = "To deadline";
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
    const steeringLoad = Math.max(0, (Math.abs(player.steer) - 0.18) / 0.82);
    const turning = brake * 0.64 + steeringLoad * 0.78;
    const scrub = speedFactor * Math.min(1, Math.max(player.offRoad || player.slipTimer > 0 ? 0.72 : 0, turning));
    sound.setScene(state.mode, state.phase);
    sound.update({ speed: player.speed, throttle, scrub, offRoad: player.offRoad });
    for (const event of state.events.splice(0)) sound.play(event);
  }

  function frame(time) {
    const delta = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.1);
    previousTime = time;
    if (state.mode === "running") {
      accumulated += delta;
      while (accumulated >= step && state.mode === "running") {
        const previousHealth = state.boss.hp;
        previousPose = capturePose(state);
        simulation.step(state, controls.drive, step);
        accumulated -= step;
        // Present the resolved contact pose before advancing past the impact.
        if (state.boss.hp < previousHealth) {
          previousPose = null;
          break;
        }
      }
      if (previousPose && state.mode === "running") {
        scene.draw(state, previousPose, accumulated / step);
      } else {
        scene.draw(state);
      }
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

(() => {
  "use strict";

  const { stages, input, renderer, simulation, audio } = window.Steelshift;
  const byId = (id) => document.getElementById(id);
  const canvas = byId("game");
  const screen = canvas.parentElement;
  const stageName = byId("stage-name");
  const stageLocation = byId("stage-location");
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
  const healthBar = byId("health-bar");
  const encounterCue = byId("encounter-cue");
  const results = byId("results");
  const resultIcon = byId("result-icon");
  const resultRecord = byId("result-record");
  const resultHits = byId("result-hits");
  const resultTime = byId("result-time");
  const resultBest = byId("result-best");
  const interlude = byId("interlude");
  const radioCard = byId("interlude-radio");
  const radioCaption = byId("radio-caption");
  const radioMessage = byId("radio-message");
  const arrivalCard = byId("interlude-arrival");
  const arrivalStage = byId("arrival-stage");
  const arrivalTitle = byId("arrival-title");
  const arrivalLocation = byId("arrival-location");
  const interludeBlack = byId("interlude-black");
  const splitCaption = byId("split-caption");

  const { hostname, protocol, search } = window.location;
  const localPreview = protocol === "file:" || ["127.0.0.1", "localhost", "[::1]"].includes(hostname);
  const debugStageThree = localPreview && new URLSearchParams(search).get("stage") === "3";
  const startingStage = debugStageThree ? 2 : 0;
  const panels = {
    ready: ["Pursuit ready", "", "Start chase", "Space"],
    paused: ["Paused", "", "Resume chase", "Esc"],
    won: ["Mission complete", debugStageThree ? "The Maroun Hauler has stopped." : "All three targets have stopped.", "Run again", "Space"],
    lost: ["Mission failed", "The target reached the exit before engagement.", "Retry chase", "Space"],
  };

  const step = 1 / 120;
  const kmhPerMeterPerSecond = 3.6;
  const speedLabels = { air: "Airborne", boost: "Boost", slow: "Slow" };
  const soundKey = "steelshift.soundMuted";
  const bestKeys = ["steelshift.v1.6.bestTime", "steelshift.v2.mahshahr.bestTime", "steelshift.v3.maroun.bestTime"];
  const bestTimes = bestKeys.map((key) => {
    const time = Number(readPreference(key));
    return Number.isFinite(time) && time > 0 ? time : Infinity;
  });
  const interludeTiming = { radio: 0.4, fade: 3.2, swap: 3.85, reveal: 4.05, clear: 4.7, drive: 5.55 };
  const endingDuration = 8.8;
  const dispatches = [
    ["Steelworks target stopped.", "Second car spotted at Petrochemical Unit 2. Head for Mahshahr."],
    ["Terminal target stopped.", "An oil tanker fled toward Gachsaran. Intercept it above the Maroun River."],
  ];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scene = renderer.create(canvas);
  const sound = audio.create();
  const controls = input.create({ start, pause: togglePause, sound: toggleSound });
  let state = simulation.createState(Math.random, startingStage);
  let stage = stages[startingStage];
  let muted = readPreference(soundKey) === "1";
  let healthPips;
  let shownHealth;
  let interludeTime = 0;
  let endingTime = 0;
  let finalResult;
  let nextStageIndex = 0;
  let previousTime = null;
  let previousPose = null;
  let accumulated = 0;
  let shownMode;
  let shownPhase;
  let shownPower;

  updateSoundButton();
  updateStage();

  function readPreference(key) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }

  function writePreference(key, value) {
    try { window.localStorage.setItem(key, value); } catch { /* Keep the preference for this tab. */ }
  }

  function recordWin() {
    const { stageIndex, elapsed } = state;
    const isRecord = elapsed < bestTimes[stageIndex];
    if (isRecord) {
      bestTimes[stageIndex] = elapsed;
      writePreference(bestKeys[stageIndex], String(elapsed));
    }
    return { bestTime: bestTimes[stageIndex], isRecord };
  }

  function updateStage() {
    stage = stages[state.stageIndex];
    stageName.textContent = stage.title;
    stageLocation.textContent = stage.location;
    screen.setAttribute("aria-label", `${stage.title} pursuit`);
    canvas.setAttribute("aria-label", `Rear view of the S-91 GT on ${stage.title}`);
    shownPhase = undefined;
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
    if (state.mode === "transition") {
      interludeTime = Math.max(interludeTime, interludeTiming.fade);
      return;
    }
    if (state.mode === "ending") {
      sound.begin();
      finishEnding();
      return;
    }
    if (state.mode === "running" || state.mode === "paused" || state.mode === "detaching") return;
    sound.unlock();
    sound.begin();
    const stageIndex = state.mode === "won" ? startingStage : state.stageIndex;
    const stageChanged = stageIndex !== state.stageIndex;
    finalResult = undefined;
    state = simulation.createState(Math.random, stageIndex);
    if (stageChanged) updateStage();
    state.mode = "running";
    resetFrameClock();
    canvas.focus({ preventScroll: true });
    updateHud();
    updatePanel();
    updateAudio();
    scene.draw(state);
  }

  function beginInterlude() {
    recordWin();
    nextStageIndex = state.stageIndex + 1;
    const [caption, message] = dispatches[state.stageIndex];
    radioCaption.textContent = caption;
    radioMessage.textContent = message;
    state.mode = "transition";
    controls.clear();
    interludeTime = 0;
    radioCard.hidden = true;
    arrivalCard.hidden = true;
    interludeBlack.style.opacity = "0";
    interlude.hidden = false;
  }

  function advanceInterlude(delta) {
    const { radio, fade, swap, reveal, clear, drive } = interludeTiming;
    interludeTime += delta;
    const showRadio = interludeTime >= radio && interludeTime < swap;
    if (showRadio && radioCard.hidden && interludeTime < fade) sound.play("relay");
    radioCard.hidden = !showRadio;

    if (interludeTime >= swap && state.stageIndex !== nextStageIndex) {
      state = simulation.createState(Math.random, nextStageIndex);
      state.mode = "transition";
      updateStage();
      arrivalStage.textContent = `Stage ${nextStageIndex + 1}`;
      arrivalTitle.textContent = stage.title;
      arrivalLocation.textContent = stage.location;
      arrivalCard.hidden = false;
    }

    const fadeOut = (interludeTime - fade) / (swap - fade);
    const fadeIn = (clear - interludeTime) / (clear - reveal);
    const darkness = Math.max(0, Math.min(1, fadeOut, fadeIn));
    interludeBlack.style.opacity = reducedMotion.matches ? Number(interludeTime >= swap && interludeTime < reveal) : darkness;

    // Let the stopped target smoke during the radio dispatch while the score stays final.
    const pose = state.stageIndex !== nextStageIndex ? {
      ...state,
      elapsed: state.elapsed + interludeTime,
      boss: { ...state.boss, hitFlash: Math.max(0, state.boss.hitFlash - interludeTime) },
    } : state;
    scene.draw(pose);

    if (interludeTime >= drive) {
      interlude.hidden = true;
      state.mode = "running";
      sound.begin();
      resetFrameClock();
      canvas.focus({ preventScroll: true });
    }
    updateHud();
    updatePanel();
    updateAudio();
  }

  function beginEnding() {
    finalResult = recordWin();
    state.mode = "ending";
    controls.clear();
    endingTime = 0;
  }

  function finishEnding() {
    state.mode = "won";
    scene.drawEnding(state, endingDuration, reducedMotion.matches);
    updateHud();
    updatePanel();
    updateAudio();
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

  function capturePose({ player, target, trailer, trucks, traffic, elapsed }) {
    const position = ({ x, z }) => ({ x, z });
    return {
      player: { ...position(player), airHeight: player.airHeight },
      target: position(target),
      trailer: trailer && position(trailer),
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
    const { bestTime, isRecord } = isWin ? finalResult ?? recordWin() : {};
    overlay.hidden = !panel;
    results.hidden = !isResult;
    resultBest.parentElement.hidden = !isWin;
    screen.classList.toggle("is-won", isWin);
    screen.classList.toggle("is-lost", isLoss);
    screen.classList.toggle("is-transition", ["transition", "detaching", "ending"].includes(shownMode) ||
      (isWin && Boolean(finalResult)));
    splitCaption.hidden = shownMode !== "detaching";
    resultIcon.hidden = !isResult;
    resultRecord.hidden = !isRecord;
    resultRecord.textContent = isRecord ? "New best" : "";
    pauseButton.disabled = shownMode !== "running" && !isPaused;
    pauseLabel.textContent = isPaused ? "Resume" : "Pause";
    if (!panel) return;
    const [title, copy, label, key] = panel;
    panelTitle.textContent = title;
    const { range, health, duration } = stage.encounter;
    const instructions = debugStageThree ? `Close to ${range} m. Land ${health} hits on the tanker and ${stage.encounter.secondPhase.health} on the cab.` :
      `Close to ${range} m, then land ${health} rear or side hits in ${duration} s.`;
    panelCopy.textContent = shownMode === "ready" ? instructions :
      state.failure === "timeout" ? "Time ran out during the fight." : copy;
    panelCopy.hidden = !panelCopy.textContent;
    actionLabel.textContent = label;
    actionKey.textContent = key;
    action.setAttribute("aria-keyshortcuts", isPaused ? "Escape" : "Space");

    if (isResult) {
      const totalHealth = health + (stage.encounter.secondPhase?.health ?? 0);
      const hits = (state.boss.phase === 2 ? totalHealth : health) - state.boss.hp;
      resultHits.textContent = `${hits} / ${totalHealth}`;
      resultTime.textContent = `${state.elapsed.toFixed(2)} s`;
      if (isWin) resultBest.textContent = `${bestTime.toFixed(2)} s`;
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
    const { health } = boss.phase === 2 ? stage.encounter.secondPhase : stage.encounter;
    const isBoss = state.phase === "boss";
    const isResult = state.mode === "won" || state.mode === "lost";
    const targetGap = target.z - player.z;
    const power = player.airHeight > 0 ? "air" :
      player.roughTimer > 0 || player.slipTimer > 0 ? "slow" : state.boostTime > 0 ? "boost" : "";
    if (shownPhase !== state.phase) {
      shownPhase = state.phase;
      hud.classList.toggle("is-boss", isBoss);
      hudHealth.hidden = !isBoss;
    }
    if (shownPower !== power) {
      shownPower = power;
      speedLabel.textContent = speedLabels[power] ?? "Speed";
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
      displayDistance(Math.max(0, stage.engagementDeadline - target.z), deadline, deadlineUnit);
    }
    if (!isBoss) {
      showCue("");
      return;
    }

    if (shownHealth !== health) {
      shownHealth = health;
      healthPips = Array.from({ length: health }, () => document.createElement("span"));
      healthBar.replaceChildren(...healthPips);
    }
    healthReading.textContent = `${boss.hp} / ${health}`;
    healthPips.forEach((pip, index) => pip.classList.toggle("filled", index < boss.hp));
    hudHealth.classList.toggle("is-critical", boss.hp <= 1);
    hudHealth.classList.toggle("is-hit", boss.hitFlash > 0);
    const engagementMessage = boss.phase === 2 ? "Catch the cab" :
      state.stageIndex === 0 ? "Boss engaged" : stage.bossName;
    let cue = boss.engagedCue > 0 ? engagementMessage : "";
    if (boss.brakeRecovery > 0) cue = "Cab exposed";
    if (boss.warning < 0) cue = "← Swerve left";
    if (boss.warning > 0) cue = "Swerve right →";
    if (boss.oilWarning > 0) cue = "Oil drop ahead";
    if (boss.brakeWarning > 0) cue = "Brake check · change lanes";
    if (boss.brakeActive > 0) cue = "Cab braking";
    const driving = state.mode === "running";
    showCue(driving ? cue : "", driving && (boss.brakeWarning > 0 || boss.brakeActive > 0));
  }

  function showCue(cue, brakeCheck = false) {
    encounterCue.classList.toggle("is-brake-check", brakeCheck);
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
    const scrub = player.airHeight > 0 ? 0 :
      speedFactor * Math.min(1, Math.max(player.offRoad || player.slipTimer > 0 ? 0.72 : 0, turning));
    sound.setScene(state.mode, state.phase, state.stageIndex, state.boss.phase);
    sound.update({ speed: player.speed, throttle, scrub, offRoad: player.offRoad });
    for (const event of state.events.splice(0)) {
      sound.play(event === "win" && state.mode === "ending" ? "ending" : event);
    }
  }

  function frame(time) {
    const delta = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.1);
    previousTime = time;
    if (state.mode === "transition") {
      if (!document.hidden) advanceInterlude(delta);
    } else if (state.mode === "ending") {
      if (!document.hidden) {
        endingTime += delta;
        if (endingTime >= endingDuration) finishEnding();
        else scene.drawEnding(state, endingTime, reducedMotion.matches);
      }
    } else if (state.mode === "detaching") {
      if (!document.hidden) {
        simulation.step(state, controls.drive, delta);
        const caption = state.trailer ? "Trailer detached. Stay on the cab." : "The tanker coupling is failing.";
        if (splitCaption.textContent !== caption) splitCaption.textContent = caption;
        if (state.mode === "running") resetFrameClock();
        scene.draw(state);
        updateHud();
        updatePanel();
        updateAudio();
      }
    } else if (state.mode === "running") {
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
      if (state.mode === "won") {
        if (state.stageIndex < stages.length - 1) beginInterlude();
        else beginEnding();
      }
      if (state.mode === "detaching") splitCaption.textContent = "The tanker coupling is failing.";
      if (state.mode === "ending") {
        scene.drawEnding(state, 0, reducedMotion.matches);
      } else if (previousPose && state.mode === "running") {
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

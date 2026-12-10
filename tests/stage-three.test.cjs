"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const dt = 1 / 120;
const throttle = { throttle: 1, brake: 0, steer: 0 };
const brake = { throttle: 0, brake: 1, steer: -1 };
const context = vm.createContext({ window: {} });
for (const file of ["config.js", "simulation.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
}
const { stages, simulation } = context.window.Steelshift;
const config = stages[2];

function beginStage(optionalTraps = false) {
  const state = simulation.createState(() => optionalTraps ? 0 : 1, 2);
  state.mode = "running";
  return state;
}

test("Stage 3 traffic leaves time to change lanes between successive vehicles during the chase", () => {
  const { trucks, traffic } = beginStage();
  const { player, truck, traffic: car } = config.vehicles;
  const convoy = [
    ...trucks.map((vehicle) => ({ ...vehicle, length: truck.length })),
    ...traffic.map((vehicle) => ({ ...vehicle, length: car.length })),
  ].sort((a, b) => a.z - b.z);
  const { duration, secondPhase } = config.encounter;
  const approachTime = (config.engagementDeadline - config.target.z) / config.target.speed;
  const latestFinish = approachTime + duration + secondPhase.cutsceneDuration + secondPhase.duration;
  const maxSpeed = config.maxSpeed + config.boost.speedBonus;
  for (let index = 1; index < convoy.length; index += 1) {
    const behind = convoy[index - 1];
    const ahead = convoy[index];
    assert.notEqual(Math.sign(behind.x), Math.sign(ahead.x));
    // The positions advance linearly, so the smallest gap is at one endpoint.
    const initialGap = ahead.z - behind.z;
    const finalGap = initialGap + (ahead.speed - behind.speed) * latestFinish;
    const openSpace = Math.min(initialGap, finalGap) - (ahead.length + behind.length) / 2 - player.length;
    assert.ok(openSpace / (maxSpeed - ahead.speed) >= 1.25,
      `At full boost, the lane change after traffic vehicle ${index} needs at least 1.25 seconds`);
  }
});

function steerTowardRoute(state) {
  const { player, boss, target } = state;
  let aim = state.phase === "boss" ? target.x : 0;
  if (state.phase === "approach") {
    const pad = state.boostPads.find((pad) => !pad.collected && pad.z > player.z && pad.z - player.z < 130);
    if (pad) aim = pad.x;
    if (target.z - player.z < 100) aim = target.x;
    if (player.z >= config.ramp.z - 120 && player.z <= config.ramp.z + config.ramp.length / 2) aim = config.ramp.x;
  }
  const traffic = [...state.trucks, ...state.traffic]
    .filter((vehicle) => vehicle.z > player.z - 9 && vehicle.z < player.z + 100)
    .sort((a, b) => a.z - b.z)[0];
  if (traffic && Math.abs(traffic.x - aim) < 2.5) aim = traffic.x > 0 ? -3 : 3;
  const hazard = state.hazards.find((hazard) => !hazard.triggered &&
    hazard.z + hazard.length / 2 > player.z && hazard.z - hazard.length / 2 < player.z + 80);
  if (hazard && Math.abs(hazard.x - aim) < 2.6) aim = hazard.x > 0 ? -3 : 3;
  if (boss.oilWarning > 0) aim = boss.oilLane > 0 ? -3 : 3;
  if (boss.brakeWarning > 0 || boss.brakeActive > 0) aim = target.x > 0 ? -3 : 3;
  return Math.abs(aim - player.x) < 0.22 ? 0 : Math.sign(aim - player.x);
}

for (const optionalTraps of [false, true]) {
  test(`Stage 3 is winnable from rest${optionalTraps ? " with all optional traps" : ""}`, () => {
    const state = beginStage(optionalTraps);
    const modes = [];
    const hits = [0, 0];
    const events = [];
    const cabEvents = [];
    const brakeWarningTimes = [];
    const { duration, secondPhase } = config.encounter;
    const maximumTime = config.engagementDeadline / config.target.speed + duration +
      secondPhase.cutsceneDuration + secondPhase.duration;
    for (let frame = 0; frame < maximumTime / dt && ["running", "detaching"].includes(state.mode); frame += 1) {
      const { mode, boss: { phase } } = state;
      simulation.step(state, { ...throttle, steer: steerTowardRoute(state) }, dt);
      if (state.mode !== mode) modes.push(state.mode);
      assert.ok(!state.boss.oilWarning || (!state.boss.brakeWarning && !state.boss.brakeActive),
        "the cab never announces oil and braking together");
      for (const event of state.events.splice(0)) {
        if (event === "bossHit") hits[phase - 1] += 1;
        if (event === "engage") assert.ok(state.target.z < config.engagementDeadline);
        if (phase === 2) cabEvents.push(event);
        if (event === "brakeWarning") {
          assert.equal(phase, 2);
          brakeWarningTimes.push(secondPhase.duration - state.boss.timeLeft);
        }
        events.push(event);
      }
    }
    assert.equal(state.mode, "won");
    assert.equal(state.failure, null);
    assert.deepEqual(modes, ["detaching", "running", "won"]);
    assert.deepEqual(hits, [9, 9]);
    assert.equal(state.target.speed, 0);
    assert.equal(state.boss.hp, 0);
    assert.equal(state.boss.disabled, true);
    assert.ok(state.boss.timeLeft > 5, "reacting to both counters should leave time for all nine cab hits");
    assert.equal(brakeWarningTimes.length, 2);
    assert.ok(brakeWarningTimes[1] - brakeWarningTimes[0] >= secondPhase.brakeCheck.interval - dt);
    assert.equal(cabEvents.filter((event) => event === "oilDrop").length, 1);
    assert.equal(cabEvents.includes("brakeCheck"), false);
    assert.equal(cabEvents.includes("brakeCounter"), false);
    for (const expected of ["engage", "rampLaunch", "rampLand", "detach", "win"]) {
      assert.equal(events.filter((event) => event === expected).length, 1);
    }
  });
}

function startDetachment() {
  const state = beginStage();
  const { x, speed } = config.target;
  const oilDrops = config.encounter.oil.maxDrops;
  state.phase = "boss";
  Object.assign(state.boss, { hp: 1, timeLeft: dt * 0.75, oilAttempts: oilDrops, oilDrops, laneFrom: x, laneTo: x });
  const bumperGap = (config.vehicles.player.length + config.vehicles.target.length) / 2;
  Object.assign(state.target, { x, z: 5500, speed: speed + 8 });
  Object.assign(state.player, { x, z: state.target.z - bumperGap - 0.05, speed: config.maxSpeed });
  simulation.step(state, throttle, dt);
  assert.equal(state.mode, "detaching", "the ninth hit can land on the last tick of the tanker timer");
  return state;
}

function startCabWarning() {
  const state = startDetachment();
  const { brakeCheck, cutsceneDuration, duration, speed } = config.encounter.secondPhase;
  simulation.step(state, throttle, cutsceneDuration);
  const { boss, player, target } = state;
  const x = target.x;
  const bumperGap = (config.vehicles.player.length + config.vehicles.targetCab.length) / 2;
  Object.assign(boss, { timeLeft: duration - brakeCheck.firstAt + dt / 2, laneFrom: x, laneTo: x });
  Object.assign(target, { z: 5500, speed: speed + 8 });
  Object.assign(player, { x, z: target.z - bumperGap - 22, speed: config.maxSpeed });
  state.events.length = 0;
  simulation.step(state, throttle, dt);
  assert.deepEqual([...state.events], ["brakeWarning"]);
  assert.equal(boss.brakeWarning, brakeCheck.warningDuration);
  return state;
}

test("a same-lane brake check telegraphs, rebounds once, and lets normal hits resume", () => {
  const state = startCabWarning();
  const { brakeCheck, oil } = config.encounter.secondPhase;
  const { boss, player, target } = state;
  const { elapsed, boss: { hp } } = state;
  // Force the oil schedule into the same window and verify that it waits.
  boss.nextOilAt = brakeCheck.firstAt;
  while (boss.brakeWarning > 0 && state.elapsed < elapsed + brakeCheck.warningDuration + 2 * dt) {
    simulation.step(state, throttle, dt);
    assert.equal(boss.oilWarning, 0);
  }
  assert.ok(state.elapsed - elapsed >= brakeCheck.warningDuration - dt);
  assert.equal(boss.brakeActive, brakeCheck.activeDuration);
  assert.deepEqual([...state.events], ["brakeWarning", "brakeCheck"]);
  while (boss.brakeActive > 0 && !state.events.includes("brakeCounter")) {
    simulation.step(state, throttle, dt);
    assert.equal(boss.oilWarning, 0);
  }
  assert.ok(target.speed < config.encounter.secondPhase.speed + 8);
  assert.equal(player.speed, target.speed - brakeCheck.rebound);
  assert.equal(boss.brakeActive, 0);
  assert.equal(boss.brakeRecovery, brakeCheck.recoveryDuration);
  assert.equal(boss.hp, hp);
  assert.equal(boss.brakeAttempts, 1);
  assert.deepEqual([...state.events], ["brakeWarning", "brakeCheck", "brakeCounter"]);
  boss.nextOilAt = oil.firstAt;
  const clearance = (config.vehicles.player.length + config.vehicles.targetCab.length) / 2;
  for (let frame = 0; frame < 5 / dt && !state.events.includes("bossHit"); frame += 1) {
    simulation.step(state, throttle, dt);
    assert.ok(target.z - player.z >= clearance - 1e-8);
    if (boss.brakeRecovery > 0) assert.equal(boss.oilWarning, 0);
  }
  assert.ok(state.events.includes("bossHit"));
  assert.equal(state.events.filter((event) => event === "brakeCounter").length, 1);
  assert.equal(state.events.filter((event) => event === "brakeCheck").length, 1);
  assert.equal(boss.hp, hp - 1);
});

for (const maneuver of ["change lanes", "slow down"]) {
  test(`the player can ${maneuver} during the warning and expose the cab`, () => {
    const state = startCabWarning();
    const { brakeCheck } = config.encounter.secondPhase;
    const { boss, player, target } = state;
    const { timeLeft, hp } = boss;
    state.mode = "paused";
    simulation.step(state, throttle, 3);
    assert.equal(boss.timeLeft, timeLeft);
    assert.equal(boss.brakeWarning, brakeCheck.warningDuration);
    state.mode = "running";
    const oppositeLane = -Math.sign(target.x) * 3;
    for (let frame = 0; frame < 2 / dt && boss.brakeWarning > 0; frame += 1) {
      const steer = Math.abs(oppositeLane - player.x) < 0.22 ? 0 : Math.sign(oppositeLane - player.x);
      const input = maneuver === "change lanes" ? { ...throttle, steer } : { throttle: 0, brake: 0.65, steer: 0 };
      simulation.step(state, input, dt);
    }
    assert.equal(boss.brakeWarning, 0);
    assert.equal(boss.brakeActive, 0);
    assert.equal(boss.brakeRecovery, brakeCheck.recoveryDuration);
    assert.equal(boss.hp, hp);
    assert.deepEqual([...state.events], ["brakeWarning"]);
  });
}

test("detachment releases one trailer and starts a fresh cab encounter after the cutscene", () => {
  const state = startDetachment();
  const { cutsceneDuration, duration, health } = config.encounter.secondPhase;
  const { elapsed, boss: rig, target: { z: rigZ } } = state;
  assert.equal(rig.hp, 0);
  assert.equal(rig.timeLeft, 0);
  assert.equal(state.trailer, null);
  let frames = 0;
  while (state.mode === "detaching" && frames < Math.ceil(cutsceneDuration / dt) + 2) {
    simulation.step(state, brake, dt);
    frames += 1;
    assert.equal(state.elapsed, elapsed);
    assert.equal(rig.timeLeft, 0);
  }
  assert.ok(Math.abs(frames * dt - cutsceneDuration) <= dt + 1e-8);
  assert.equal(state.mode, "running");
  assert.equal(state.phase, "boss");
  assert.equal(state.split, null);
  assert.ok(Math.abs(state.trailer.x) > config.roadHalfWidth);
  assert.ok(state.target.z > state.trailer.z);
  assert.ok(state.target.z > rigZ);
  assert.deepEqual([...state.events], ["bossHit", "detach"]);
  assert.equal(state.boss.phase, 2);
  assert.equal(state.boss.hp, health);
  assert.equal(state.boss.timeLeft, duration);
  assert.equal(state.boss.cooldown, 0);
  assert.equal(state.boss.oilAttempts, 0);
  assert.equal(state.boss.oilDrops, 0);
  assert.equal(state.boss.brakeAttempts, 0);
  assert.equal(state.boss.brakeWarning, 0);
  assert.equal(state.boss.laneFrom, state.target.x);

  state.mode = "paused";
  simulation.step(state, throttle, 1);
  assert.equal(state.boss.timeLeft, duration);
  assert.equal(state.elapsed, elapsed);

  state.mode = "running";
  simulation.step(state, throttle, dt);
  assert.equal(state.boss.timeLeft, duration - dt);
  assert.equal(state.elapsed, elapsed + dt);
});

test("missing the approach deadline or the cab timer allows a fresh Stage 3 attempt", () => {
  const approach = beginStage();
  approach.target.z = config.engagementDeadline - approach.target.speed * dt / 2;
  simulation.step(approach, brake, dt);
  assert.equal(approach.mode, "lost");
  assert.equal(approach.failure, "approach");
  assert.deepEqual([...approach.events], ["lose"]);

  const cab = startDetachment();
  simulation.step(cab, brake, config.encounter.secondPhase.cutsceneDuration);
  cab.boss.timeLeft = dt / 2;
  simulation.step(cab, brake, dt);
  assert.equal(cab.mode, "lost");
  assert.equal(cab.failure, "timeout");
  assert.deepEqual([...cab.events], ["bossHit", "detach", "lose"]);

  const retry = simulation.createState(() => 1, cab.stageIndex);
  assert.equal(retry.stageIndex, 2);
  assert.equal(retry.mode, "ready");
  assert.equal(retry.phase, "approach");
  assert.equal(retry.boss.phase, 1);
  assert.equal(retry.boss.hp, 9);
  assert.equal(retry.boss.timeLeft, config.encounter.duration);
  assert.equal(retry.boss.brakeAttempts, 0);
  assert.equal(retry.boss.nextBrakeAt, Infinity);
  assert.equal(retry.trailer, null);
  assert.equal(retry.failure, null);
  assert.deepEqual(retry.target, config.target);
});

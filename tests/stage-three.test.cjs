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
  if (boss.pendingDrop) aim = boss.pendingDrop.x > 0 ? -3 : 3;
  return Math.abs(aim - player.x) < 0.22 ? 0 : Math.sign(aim - player.x);
}

for (const optionalTraps of [false, true]) {
  test(`Stage 3 is winnable from rest${optionalTraps ? " with all optional traps" : ""}`, () => {
    const state = beginStage(optionalTraps);
    const modes = [];
    const hits = [0, 0];
    const events = [];
    const cabEvents = [];
    const spikeWarningTimes = [];
    const { duration, secondPhase } = config.encounter;
    const maximumTime = config.engagementDeadline / config.target.speed + duration +
      secondPhase.cutsceneDuration + secondPhase.duration;
    for (let frame = 0; frame < maximumTime / dt && ["running", "detaching"].includes(state.mode); frame += 1) {
      const { mode, boss: { phase } } = state;
      simulation.step(state, { ...throttle, steer: steerTowardRoute(state) }, dt);
      if (state.mode !== mode) modes.push(state.mode);
      for (const event of state.events.splice(0)) {
        if (event === "bossHit") hits[phase - 1] += 1;
        if (event === "engage") assert.ok(state.target.z < config.engagementDeadline);
        if (phase === 2) cabEvents.push(event);
        if (event === "spikesWarning") {
          assert.equal(phase, 2);
          spikeWarningTimes.push(secondPhase.duration - state.boss.timeLeft);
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
    assert.equal(spikeWarningTimes.length, 2);
    assert.ok(spikeWarningTimes[1] - spikeWarningTimes[0] >= secondPhase.spikes.interval - dt);
    assert.equal(cabEvents.filter((event) => event === "oilDrop").length, 1);
    assert.equal(cabEvents.filter((event) => event === "spikesDrop").length, 2);
    assert.ok(!cabEvents.includes("spikes"), "both strips can be dodged by following the warning");
    for (const expected of ["engage", "rampLaunch", "rampLand", "detach", "win"]) {
      assert.equal(events.filter((event) => event === expected).length, 1);
    }
  });
}

function startDetachment() {
  const state = beginStage();
  const { x, speed } = config.target;
  state.phase = "boss";
  Object.assign(state.boss, { hp: 1, timeLeft: dt * 0.75, laneFrom: x, laneTo: x });
  const bumperGap = (config.vehicles.player.length + config.vehicles.target.length) / 2;
  Object.assign(state.target, { x, z: 5500, speed: speed + 8 });
  Object.assign(state.player, { x, z: state.target.z - bumperGap - 0.05, speed: config.maxSpeed });
  simulation.step(state, throttle, dt);
  assert.equal(state.mode, "detaching", "the ninth hit can land on the last tick of the tanker timer");
  return state;
}

test("the cab warns before a spike strip, then a puncture reduces acceleration for three driving seconds", () => {
  const state = startDetachment();
  const cab = config.encounter.secondPhase;
  simulation.step(state, throttle, cab.cutsceneDuration);
  const { boss, player, target } = state;
  const lane = target.x;
  Object.assign(boss, { timeLeft: cab.duration - cab.spikes.firstAt, laneFrom: lane, laneTo: lane });
  Object.assign(player, { x: lane, z: 5500, speed: 59 });
  Object.assign(target, { x: lane, z: 5510, speed: 55 });
  state.events.length = 0;
  simulation.step(state, throttle, dt);
  assert.equal(boss.pendingDrop.type, "spikes");
  assert.equal(boss.pendingDrop.x, lane);
  const warnedAt = state.elapsed;
  state.mode = "paused";
  simulation.step(state, throttle, 3);
  assert.equal(state.elapsed, warnedAt);
  assert.equal(boss.pendingDrop.elapsed, dt);
  state.mode = "running";

  // The oil attack becomes due while the strip is being prepared.
  boss.dropSchedule.find(({ type }) => type === "oil").nextAt = cab.spikes.firstAt;
  for (let frame = 0; frame < 5 / dt && !state.events.includes("spikesDrop"); frame++) {
    simulation.step(state, throttle, dt);
  }
  assert.deepEqual([...state.events], ["spikesWarning", "spikesDrop"]);
  assert.ok(state.elapsed - warnedAt >= cab.spikes.warningDuration - dt);
  const strip = state.hazards.find((hazard) => hazard.type === "spikes");
  assert.equal(strip.x, lane);
  assert.ok(strip.z - strip.length / 2 >= player.z + config.vehicles.player.length / 2 + cab.spikes.clearance - 1e-8);
  Object.assign(player, { x: lane, z: strip.z, speed: 52 });
  target.z = player.z + 140;
  simulation.step(state, throttle, dt);
  assert.equal(strip.triggered, true);
  assert.equal(player.punctureTimer, 3);
  assert.equal(player.slipTimer, 0);
  assert.ok(player.speed < 47);
  assert.equal(boss.pendingDrop.type, "oil");
  state.mode = "paused";
  simulation.step(state, throttle, 2);
  assert.equal(player.punctureTimer, 3);
  state.mode = "running";

  const healthy = structuredClone(state);
  healthy.player.punctureTimer = 0;
  for (let frame = 0; frame < 1 / dt; frame++) {
    simulation.step(state, throttle, dt);
    simulation.step(healthy, throttle, dt);
  }
  assert.ok(healthy.player.speed - player.speed > 3);
  for (let frame = 0; frame < 2 / dt + 1; frame++) simulation.step(state, throttle, dt);
  assert.equal(player.punctureTimer, 0);
  assert.equal(state.events.filter((event) => event === "spikes").length, 1);
});

test("a strip catches the edge of the car and leaves the adjacent lane clear", () => {
  for (const [offset, punctured] of [[-0.15, true], [0.15, false]]) {
    const state = startDetachment();
    const cab = config.encounter.secondPhase;
    simulation.step(state, throttle, cab.cutsceneDuration);
    const strip = { ...cab.spikes, type: "spikes", x: 2.9, z: 5500, triggered: false };
    state.hazards = [strip];
    state.target.z = strip.z + 140;
    const edge = (strip.width + config.vehicles.player.width) / 2;
    Object.assign(state.player, { x: strip.x - edge - offset, z: strip.z - 1, speed: 55 });
    simulation.step(state, throttle, dt);
    assert.equal(strip.triggered, punctured);
    assert.equal(state.player.punctureTimer > 0, punctured);
  }
});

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
  assert.deepEqual(Array.from(state.boss.dropSchedule, ({ remaining }) => remaining), [1, 2]);
  assert.equal(state.boss.pendingDrop, null);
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
  assert.equal(retry.boss.dropSchedule.some(({ type }) => type === "spikes"), false);
  assert.equal(retry.player.punctureTimer, 0);
  assert.equal(retry.trailer, null);
  assert.equal(retry.failure, null);
  assert.deepEqual(retry.target, config.target);
});

"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const dt = 1 / 120;
const throttle = { throttle: 1, brake: 0, steer: 0 };

function runup({ speed = 68, x = 3, stageIndex = 1, offset = 0.1 } = {}) {
  const context = vm.createContext({ window: {} });
  for (const file of ["config.js", "simulation.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
  }
  const game = context.window.Steelshift;
  const config = game.stages[stageIndex];
  const ramp = config.ramp ?? game.stages[1].ramp;
  const lip = ramp.z + ramp.length / 2;
  const state = game.simulation.createState(() => 1, stageIndex);
  Object.assign(state, { mode: "running", trucks: [], traffic: [], boostPads: [], hazards: [] });
  Object.assign(state.player, { x, z: lip - offset, speed });
  state.target.z = 3000;
  if (speed > config.maxSpeed) state.boostTime = config.boost.duration;
  const tick = (input = throttle, duration = dt) => game.simulation.step(state, input, duration);
  const land = (input = throttle) => {
    for (let frame = 0; frame < 180 && !state.events.includes("rampLand"); frame += 1) tick(input);
    assert.ok(state.events.includes("rampLand"), "the jump must land within its flight window");
  };
  return { game, config, ramp, lip, state, tick, land };
}

test("Stage 2 and Stage 3 share the taller ramp at its original length", () => {
  const { game } = runup();
  const { z: stageTwoPosition, ...terminalRamp } = game.stages[1].ramp;
  const { z: stageThreePosition, ...passRamp } = game.stages[2].ramp;
  assert.notEqual(stageTwoPosition, stageThreePosition);
  assert.deepEqual(terminalRamp, passRamp);
  assert.equal(terminalRamp.length, 12);
  assert.ok(terminalRamp.rise > 0.85);
  assert.ok(terminalRamp.height > 2.55);
});

for (const stageIndex of [1, 2]) {
  test(`the Stage ${stageIndex + 1} ramp clears the whole intersection and lands once at eligible speeds`, () => {
    for (const speed of [48, 68, 80]) {
      const { state, config, ramp, lip, tick } = runup({ speed, stageIndex });
      const from = state.player.z;
      tick();
      assert.ok(state.events.includes("rampLaunch"));
      assert.ok(state.player.airTime > 0);
      assert.ok(state.player.airHeight >= ramp.rise && state.player.airHeight < ramp.rise + 0.15,
        "the car takes off at the raised lip");
      const launchAt = dt * (lip - from) / (state.player.z - from);
      const launchSpeed = state.player.speed;
      let peak = state.player.airHeight;
      for (let frame = 0; frame < 180 && !state.events.includes("rampLand"); frame += 1) {
        assert.equal(state.player.speed, launchSpeed, "air speed must stay steady");
        if (Math.abs(state.player.z - config.junction.z) < config.junction.length / 2) {
          assert.ok(state.player.airHeight > 0.6, "the car must visibly clear the crossing");
        }
        tick();
        peak = Math.max(peak, state.player.airHeight);
      }
      assert.ok(Math.abs((state.elapsed - launchAt) - ramp.airTime) <= dt + 1e-8);
      assert.ok(Math.abs(peak - ramp.height) < 0.003);
      assert.equal(state.player.airHeight, 0);
      assert.equal(state.player.airTime, 0);
      assert.ok(state.player.z - config.vehicles.player.length / 2 > config.junction.z + config.junction.length / 2);
      for (let frame = 0; frame < 15; frame += 1) tick();
      assert.equal(state.events.filter((event) => event === "rampLaunch").length, 1);
      assert.equal(state.events.filter((event) => event === "rampLand").length, 1);
    }
  });
}

test("launch needs enough speed and a body aligned with the ramp", () => {
  for (const options of [{ speed: 47 }, { x: 1.6 }, { x: 4.4 }]) {
    const { state, lip, tick } = runup(options);
    for (let frame = 0; frame < 10; frame += 1) tick();
    assert.ok(state.player.z > lip);
    assert.equal(state.player.airHeight, 0);
    assert.equal(state.player.airTime, 0);
    assert.equal(state.events.includes("rampLaunch"), false);
  }
});

test("swept launch uses lateral alignment at the lip and cannot skip a fast crossing", () => {
  const eligible = runup({ x: 4.28, offset: 0.08 });
  eligible.state.player.steer = 1;
  eligible.tick({ ...throttle, steer: 1 });
  assert.ok(eligible.state.player.x > 4.32, "the end of the step has passed the alignment boundary");
  assert.ok(eligible.state.events.includes("rampLaunch"), "alignment at the lip must decide the launch");
  const late = runup({ x: 4.33, offset: 0.05 });
  late.state.player.steer = -1;
  late.tick({ ...throttle, steer: -1 });
  assert.ok(late.state.player.x < 4.32);
  assert.equal(late.state.events.includes("rampLaunch"), false);
  const fast = runup({ speed: 80, offset: 4 });
  fast.tick(throttle, 0.1);
  assert.ok(fast.state.player.z > fast.lip);
  assert.ok(fast.state.events.includes("rampLaunch"));
  assert.ok(fast.state.player.airHeight > 0);
});

test("the flight ignores braking, boost expiry and ground obstacles, with limited air steering", () => {
  const { state, config, tick, land } = runup({ speed: 80 });
  state.boostTime = 0.08;
  state.traffic = [{ x: 3, z: config.junction.z, speed: 0, style: 0 }];
  state.trucks = [{ x: 3, z: config.junction.z + 5, speed: 0 }];
  state.boostPads = [{ x: 3, z: config.junction.z, width: 4, length: 26, collected: false }];
  state.hazards = [{ type: "oil", x: 3, z: config.junction.z, width: 4, length: 26,
    speedFactor: 0.56, slipDuration: 1, triggered: false }];
  tick();
  const speed = state.player.speed;
  const startX = state.player.x;
  land({ throttle: 0, brake: 1, steer: 1 });
  assert.equal(state.player.speed, speed);
  assert.equal(state.boostTime, 0);
  assert.ok(state.player.x > startX && state.player.x - startX < 1);
  assert.equal(state.player.hitTimer, 0);
  assert.equal(state.player.slipTimer, 0);
  assert.equal(state.boostPads[0].collected, false);
  assert.equal(state.hazards[0].triggered, false);
  assert.equal(state.events.some((event) => ["trafficHit", "truckHit", "oil", "boost"].includes(event)), false);
  tick({ throttle: 0, brake: 1, steer: 0 });
  assert.ok(state.player.speed < speed, "ground braking must resume after landing");
});

test("ground Boost and hazards resume after landing", () => {
  const { state, tick, land } = runup();
  tick();
  land();
  state.boostPads = [{ x: state.player.x, z: state.player.z, width: 4, length: 2, collected: false }];
  tick();
  assert.equal(state.boostPads[0].collected, true);
  assert.ok(state.events.includes("boost"));
  state.hazards = [{ type: "repair", x: state.player.x, z: state.player.z, width: 4, length: 2,
    speedFactor: 0.8, triggered: false }];
  tick();
  assert.equal(state.hazards[0].triggered, true);
  assert.ok(state.events.includes("repair"));
});

test("pause freezes the arc and an airborne pass cannot damage the boss", () => {
  const { state, config, tick } = runup();
  state.phase = "boss";
  Object.assign(state.target, { x: 3, z: state.player.z + 5, speed: 54 });
  Object.assign(state.boss, { laneFrom: 3, laneTo: 3 });
  tick();
  const height = state.player.airHeight;
  const remaining = state.player.airTime;
  state.mode = "paused";
  for (let frame = 0; frame < 20; frame += 1) tick();
  assert.equal(state.player.airTime, remaining);
  assert.equal(state.player.airHeight, height);
  state.mode = "running";
  for (let frame = 0; frame < 30; frame += 1) {
    tick();
    assert.ok(state.target.z - state.player.z >= config.vehicles.target.length / 2 + 0.15 - 1e-8);
  }
  assert.equal(state.boss.hp, config.encounter.health);
  assert.equal(state.events.includes("bossHit"), false);
});

test("Stage1 remains grounded at the same road position with ordinary ground features", () => {
  const { state, config, tick, lip } = runup({ stageIndex: 0 });
  assert.equal(config.ramp, undefined);
  assert.equal(config.junction, undefined);
  state.boostPads = [{ x: 3, z: lip, width: 4, length: 2, collected: false }];
  for (let frame = 0; frame < 120; frame += 1) tick();
  assert.equal(state.player.airTime, 0);
  assert.equal(state.player.airHeight, 0);
  assert.equal(state.events.includes("rampLaunch"), false);
  assert.equal(state.boostPads[0].collected, true);
});

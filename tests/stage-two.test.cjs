"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const dt = 1 / 120;

function stageTwo(optionalTraps = false) {
  const context = vm.createContext({ window: {} });
  for (const file of ["config.js", "simulation.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
  }
  const game = context.window.Steelshift;
  const state = game.simulation.createState(() => optionalTraps ? 0 : 1, 1);
  state.mode = "running";
  const tick = (steer = 0) => game.simulation.step(state, { throttle: 1, brake: 0, steer }, dt);
  return { game, config: game.stages[1], state, tick };
}

test("Stage 2 state and road data remain independent of the original stage", () => {
  const { game, config, state, tick } = stageTwo();
  const original = JSON.stringify(game.config);
  assert.equal(game.config, game.stages[0]);
  assert.equal(game.simulation.createState(() => 1).stageIndex, 0);
  assert.equal(state.stageIndex, 1);
  assert.equal(state.boss.hp, 7);
  assert.equal(config.title, "Khor Musa Terminal");
  assert.notEqual(config.target.z, game.config.target.z);
  assert.ok(config.length >= config.engagementDeadline +
    (config.maxSpeed + config.boost.speedBonus) * config.encounter.duration);
  tick();
  assert.equal(JSON.stringify(game.config), original);
  assert.notEqual(state.target.z, config.target.z, "state advances without changing the route template");
});

for (const optionalTraps of [false, true]) {
  test(`Stage 2 is winnable from rest with discrete steering${optionalTraps ? " and all optional traps" : ""}`, () => {
    const { state, config, tick } = stageTwo(optionalTraps);
    let engagementTime;
    let warningTime;
    let oilDrops = 0;
    for (let frame = 0; frame < 150 / dt && state.mode === "running"; frame += 1) {
      let aim = state.phase === "boss" ? state.target.x : 0;
      if (state.phase === "approach") {
        const pad = state.boostPads.find((pad) => !pad.collected &&
          pad.z - state.player.z > 0 && pad.z - state.player.z < 130);
        if (pad) aim = pad.x;
        if (state.target.z - state.player.z < 100) aim = state.target.x;
      }
      const traffic = [...state.trucks, ...state.traffic]
        .filter((vehicle) => vehicle.z - state.player.z > -9 && vehicle.z - state.player.z < 100)
        .sort((a, b) => a.z - b.z)[0];
      if (traffic && Math.abs(traffic.x - aim) < 2.5) aim = traffic.x > 0 ? -3 : 3;
      const hazard = state.hazards.find((hazard) => !hazard.triggered &&
        hazard.z + hazard.length / 2 > state.player.z &&
        hazard.z - hazard.length / 2 - state.player.z < 80);
      if (hazard && Math.abs(hazard.x - aim) < 2.6) aim = hazard.x > 0 ? -3 : 3;
      if (state.boss.pendingDrop) aim = state.boss.pendingDrop.x > 0 ? -3 : 3;
      const eventCount = state.events.length;
      tick(Math.abs(aim - state.player.x) < 0.22 ? 0 : Math.sign(aim - state.player.x));
      for (const event of state.events.slice(eventCount)) {
        if (event === "engage") {
          engagementTime = state.elapsed;
          assert.ok(state.target.z < config.engagementDeadline);
        }
        if (event === "oilWarning") warningTime = state.elapsed;
        if (event === "oilDrop") {
          oilDrops += 1;
          assert.ok(state.elapsed - warningTime >= config.encounter.oil.warningDuration - dt);
          const patch = state.hazards.filter((hazard) => hazard.source === "boss").at(-1);
          assert.ok(patch.z - patch.length / 2 >= state.player.z +
            config.vehicles.player.length / 2 + config.encounter.oil.clearance - 1e-8);
        }
      }
    }
    assert.equal(state.mode, "won");
    assert.equal(state.boss.hp, 0);
    assert.equal(state.events.filter((event) => event === "bossHit").length, 7);
    assert.ok(state.elapsed - engagementTime <= config.encounter.duration);
    assert.equal(oilDrops, 3);
    assert.equal(state.events.filter((event) => event === "oilWarning").length, 3);
    assert.equal(state.hazards.filter((hazard) => hazard.source === "boss" && hazard.triggered).length, 0,
      "a player who follows the warning can dodge every boss oil trail");
  });
}

test("a close boss oil attack waits for safe separation and creates only a mild skid", () => {
  const { state, config, tick } = stageTwo();
  state.phase = "boss";
  state.boss.timeLeft = config.encounter.duration - config.encounter.oil.firstAt;
  state.boss.laneFrom = state.boss.laneTo = config.target.x;
  state.trucks = [];
  state.traffic = [];
  state.boostPads = [];
  state.hazards = [];
  Object.assign(state.player, { x: 0, z: 3800, speed: 68 });
  Object.assign(state.target, { x: config.target.x, z: 3804.335, speed: 54 });
  tick();
  assert.equal(state.events.includes("oilWarning"), true);
  assert.equal(state.events.includes("oilDrop"), false);
  assert.equal(state.hazards.length, 0);
  for (let frame = 0; frame < 5 / dt && state.hazards.length === 0; frame += 1) {
    tick(Math.abs(state.player.x) < 0.15 ? 0 : -Math.sign(state.player.x));
  }
  assert.equal(state.hazards.length, 1);
  const patch = state.hazards[0];
  assert.equal(patch.source, "boss");
  assert.ok(patch.z - patch.length / 2 >= state.player.z +
    config.vehicles.player.length / 2 + config.encounter.oil.clearance - 1e-8);
  Object.assign(state.player, { x: patch.x, z: patch.z, speed: 60 });
  state.target.z = patch.z + 100;
  tick();
  assert.equal(patch.triggered, true);
  assert.equal(state.events.includes("oil"), true);
  assert.ok(state.player.speed > 55 && state.player.speed < 59, "oil costs a small fraction of driving speed");
  assert.ok(state.player.slipTimer > 0 && state.player.slipTimer <= 0.75);
  for (let frame = 0; frame < 1 / dt; frame += 1) tick();
  assert.equal(state.player.slipTimer, 0, "steering grip returns after the short skid");
});

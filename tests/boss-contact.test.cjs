"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const stepTime = 1 / 120;
const throttle = { throttle: 1, brake: 0, steer: 0 };

function encounter({ playerSpeed = 68, targetSpeed = 54.5, gap, side = 0, boost = false, startZ = 5000, stageIndex = 0 } = {}) {
  const context = vm.createContext({ window: {} });
  for (const file of ["config.js", "simulation.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
  }
  const { stages, simulation } = context.window.Steelshift;
  const config = stages[stageIndex];
  const endClearance = (config.vehicles.player.length + config.vehicles.target.length) / 2;
  const sideClearance = (config.vehicles.player.width + config.vehicles.target.width) / 2;
  const state = simulation.createState(() => 1, stageIndex);
  state.mode = "running";
  state.phase = "boss";
  // The default straight after the final bend isolates impacts from road drift.
  Object.assign(state.player, { x: side, z: startZ, speed: playerSpeed });
  Object.assign(state.target, { x: 0, z: startZ + (gap ?? endClearance + 0.01), speed: targetSpeed });
  Object.assign(state.boss, { laneFrom: 0, laneTo: 0 });
  state.trucks = [];
  state.traffic = [];
  state.boostPads = [];
  state.hazards = [];
  state.boostTime = boost ? config.boost.duration : 0;
  const tick = (input = throttle) => simulation.step(state, input, stepTime);
  const run = (seconds, input = throttle) => {
    for (let frame = 0; frame < Math.ceil(seconds / stepTime) && state.mode === "running"; frame += 1) tick(input);
  };
  return { state, config, endClearance, sideClearance, tick, run };
}

test("rear bumpers separate after impact across world-coordinate roundoff", () => {
  for (const startZ of [100, 500, 5000]) {
    const { state, config, tick } = encounter({ startZ });
    tick();
    assert.equal(state.boss.hp, config.encounter.health - 1);
    let previousGap = state.target.z - state.player.z;
    for (let frame = 0; frame < 5; frame += 1) {
      tick();
      const gap = state.target.z - state.player.z;
      assert.ok(gap > previousGap + 0.03, `the post-impact gap must open at road position ${startZ}`);
      previousGap = gap;
    }
  }
});

for (const boosted of [false, true]) {
  test(`an aligned rear impact damages once${boosted ? " during Boost" : " at normal speed"}`, () => {
    const { state, config, endClearance, tick, run } = encounter({
      playerSpeed: boosted ? 80 : 68,
      boost: boosted,
    });
    tick();
    assert.equal(state.boss.hp, config.encounter.health - 1);
    assert.equal(state.events.filter((event) => event === "bossHit").length, 1);
    assert.ok(Math.abs(state.target.z - state.player.z - endClearance) < 1e-8);
    assert.ok(Math.abs(state.boss.contactZ - (state.target.z - config.vehicles.target.length / 2)) < 1e-8);
    assert.ok(state.player.speed < state.target.speed, "the impact must separate the vehicles for the next hit");
    run(0.5);
    assert.equal(state.boss.hp, config.encounter.health - 1, "a sustained contact must not drain health repeatedly");
  });
}

for (const playerSpeed of [54.5, 56]) {
  test(`full throttle recovers from a low closing-speed rear contact at ${playerSpeed} m/s`, () => {
    const { state, config, run } = encounter({ playerSpeed, gap: 4.336 });
    run(0.1);
    assert.equal(state.boss.hp, config.encounter.health, "a gentle initial nudge must not damage the boss");
    run(8);
    assert.ok(state.boss.hp < config.encounter.health, "a fresh full-throttle re-approach must produce a damaging rear impact");
  });
}

test("moderate rear impacts count with centered or partially overlapping bumpers", () => {
  for (const side of [-1.4, 0, 1.4]) {
    const { state, config, tick } = encounter({ playerSpeed: 60, side });
    tick();
    assert.equal(state.boss.hp, config.encounter.health - 1, `rear impact at lateral offset ${side} m`);
    assert.equal(state.events.filter((event) => event === "bossHit").length, 1);
  }
});

test("a short steering input can line up a damaging rear hit from either side", () => {
  for (const direction of [-1, 1]) {
    const { state, config, run, tick } = encounter({ playerSpeed: 60, gap: 6, side: direction * 2.3 });
    run(0.1, { ...throttle, steer: -direction });
    for (let frame = 0; frame < 36 && state.boss.hp === config.encounter.health; frame += 1) tick();
    assert.equal(state.boss.hp, config.encounter.health - 1);
    assert.ok(Math.abs(state.boss.contactZ - (state.target.z - config.vehicles.target.length / 2)) < 1e-8,
      "the impact must land at the rear bumper before the cars draw alongside");
  }
});

test("a glancing rear corner scrape does not damage the boss", () => {
  const { state, config, endClearance, tick } = encounter({ side: 1.68 });
  tick();
  assert.equal(state.boss.hp, config.encounter.health);
  assert.equal(state.events.includes("bossHit"), false);
  assert.ok(Math.abs(state.target.z - state.player.z - endClearance) < 1e-8);
});

test("steering firmly into the flank still damages the boss", () => {
  const { state, config, sideClearance, tick } = encounter({ playerSpeed: 60, targetSpeed: 60, gap: 3 });
  state.player.x = sideClearance + 0.01;
  state.player.steer = -1;
  tick({ throttle: 1, brake: 0, steer: -1 });
  assert.equal(state.boss.hp, config.encounter.health - 1);
  assert.equal(state.events.filter((event) => event === "bossHit").length, 1);
  assert.ok(Math.abs(state.boss.contactX - config.vehicles.target.width / 2) < 1e-8);
});

test("resting alongside the boss does not deal side damage", () => {
  const { state, config, sideClearance, tick } = encounter({ playerSpeed: 60, targetSpeed: 60, gap: 3 });
  state.player.x = sideClearance - 0.01;
  tick();
  assert.equal(state.boss.hp, config.encounter.health);
  assert.equal(state.events.includes("bossHit"), false);
});

for (const stageIndex of [0, 1]) {
  for (const boosted of [false, true]) {
    test(`a soft held flank contact separates in stage ${stageIndex + 1}${boosted ? " during Boost" : ""}`, () => {
      for (const direction of [-1, 1]) {
        const { state, config, sideClearance, endClearance, tick, run } = encounter({
          stageIndex, startZ: 7100, gap: 3,
          playerSpeed: boosted ? 80 : 60,
          targetSpeed: boosted ? 80 : 60,
          boost: boosted,
        });
        state.player.x = direction * (sideClearance + 0.005);
        state.player.steer = -direction * 0.1;
        const gentleSteering = { ...throttle, steer: -direction * 0.1 };
        tick(gentleSteering);
        assert.equal(state.boss.hp, config.encounter.health, "a gentle touch does no damage");
        run(1.2, gentleSteering);
        assert.ok(state.target.z - state.player.z > endClearance + 1.25,
          "the boss must pull fully ahead while inward steering stays held");
        assert.ok(Math.abs(state.player.x - state.target.x) < sideClearance + 0.3,
          "clearing the scrape must not require steering away from the boss");
        assert.equal(state.boss.latched, false, "longitudinal separation rearms a fresh attack");
        assert.equal(state.boss.sideEscape, 0, "continuous contact must not refresh the short burst");
        assert.ok(state.boss.sideEscapeCooldown > 0);
        assert.equal(state.boss.hp, config.encounter.health);
        assert.equal(state.boss.cooldown, 0, "soft contact must not start a damage cooldown");
        for (let frame = 0; frame < 4 / stepTime && state.boss.hp === config.encounter.health; frame += 1) {
          const steer = Math.max(-1, Math.min(1, (state.target.x - state.player.x) * 4));
          tick({ ...throttle, steer });
        }
        assert.equal(state.boss.hp, config.encounter.health - 1,
          "the player can line up a fresh damaging attack after the cars separate");
      }
    });
  }
}

test("holding a steering key after a gentle first touch does not glue the cars together", () => {
  for (const direction of [-1, 1]) {
    const { state, config, sideClearance, endClearance, tick, run } = encounter({
      playerSpeed: 60, targetSpeed: 60, gap: 3,
    });
    state.player.x = direction * (sideClearance + 0.005);
    const heldKey = { ...throttle, steer: -direction };
    tick(heldKey);
    run(0.6, heldKey);
    assert.equal(state.boss.hp, config.encounter.health, "a soft initial touch remains a scrape as steering builds");
    assert.ok(state.target.z - state.player.z > endClearance + 1.25,
      "the boss must escape before held steering can pin it alongside");
    assert.equal(state.boss.latched, false);
  }
});

test("a gentle recontact during escape recovery separates once the burst rearms", () => {
  const { state, config, sideClearance, endClearance, tick, run } = encounter({
    playerSpeed: 60, targetSpeed: 60, gap: 3,
  });
  state.boss.sideEscapeCooldown = 0.3;
  state.player.x = sideClearance + 0.005;
  state.player.steer = -0.1;
  const gentleSteering = { ...throttle, steer: -0.1 };
  tick(gentleSteering);
  assert.equal(state.boss.latched, true);
  assert.equal(state.boss.sideEscape, 0, "the short rearm delay prevents an immediate second burst");
  run(0.35, gentleSteering);
  assert.ok(state.boss.sideEscape > 0, "an already latched scrape must recover when the delay ends");
  run(1, gentleSteering);
  assert.ok(state.target.z - state.player.z > endClearance + 1.25);
  assert.equal(state.boss.latched, false);
  assert.equal(state.boss.hp, config.encounter.health);
});

test("the boss keeps its lead when a boosted player draws alongside", () => {
  const { state, config, tick } = encounter({ playerSpeed: 80, gap: 6, side: -3, boost: true });
  const minimumLead = config.vehicles.target.length / 2 + 0.15;
  for (let frame = 0; frame < 2 * 120; frame += 1) {
    tick();
    assert.ok(state.target.z - state.player.z >= minimumLead - 1e-8);
  }
  assert.equal(state.boss.hp, config.encounter.health, "pacing beside the boss must not cause phantom hits");
});

test("five separate rear hits remain achievable after an initially gentle contact", () => {
  const { state, config, run } = encounter({ playerSpeed: 55.5, gap: 4.336 });
  run(config.encounter.duration + stepTime);
  assert.equal(state.mode, "won");
  assert.equal(state.boss.hp, 0);
  assert.equal(state.events.filter((event) => event === "bossHit").length, config.encounter.health);
  assert.equal(state.events.filter((event) => event === "win").length, 1);
  assert.ok(state.elapsed <= config.encounter.duration);
});

test("rear attacks can win through the boss lane change and a road bend using steering inputs", () => {
  const { state, config, tick } = encounter({ playerSpeed: 55.5, gap: 4.336, startZ: 500 });
  state.player.x = config.target.x;
  state.target.x = config.target.x;
  state.boss.laneFrom = config.target.x;
  state.boss.laneTo = -config.target.x;
  for (let frame = 0; frame <= config.encounter.duration / stepTime && state.mode === "running"; frame += 1) {
    const { player, target } = state;
    const curve = config.segments[Math.floor(player.z / config.segmentLength)]?.curve ?? 0;
    const bendDrift = curve * Math.min(1, player.speed / config.maxSpeed) ** 2 * 3.8;
    const steeringSpeed = Math.min(11, player.speed * 0.2);
    const steer = Math.max(-1, Math.min(1,
      (target.x - player.x) * 4 - player.steer * 0.1 + bendDrift / Math.max(1, steeringSpeed)));
    tick({ throttle: 1, brake: 0, steer });
  }
  assert.equal(state.mode, "won");
  assert.equal(state.boss.hp, 0);
  assert.equal(state.target.x, -config.target.x);
  assert.ok(state.player.z > 800, "the run must reach the first bend");
  assert.equal(state.events.filter((event) => event === "bossHit").length, config.encounter.health);
});

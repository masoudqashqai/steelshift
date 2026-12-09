"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function roadFeature(type = "boost") {
  const context = vm.createContext({ window: {} });
  for (const file of ["config.js", "simulation.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
  }
  const { config, simulation } = context.window.Steelshift;
  const state = simulation.createState(() => 1);
  const area = type === "boost" ? state.boostPads[0] : {
    ...[...config.hazards, ...config.optionalTraps].find((hazard) => hazard.type === type),
    triggered: false,
  };
  state.mode = "running";
  Object.assign(state.player, { x: area.x, z: area.z, speed: 60 });
  state.target.z = area.z + 500;
  state.trucks = [];
  state.traffic = [];
  state.boostPads = type === "boost" ? [area] : [];
  state.hazards = type === "boost" ? [] : [area];
  const tick = () => simulation.step(state, { throttle: 1, brake: 0, steer: 0 }, 1 / 120);
  return { state, config, area, tick };
}

test("the car body can collect Boost while its center passes outside the green pad", () => {
  const { state, config, area, tick } = roadFeature();
  state.player.x = area.x + area.width / 2 + 0.5;
  assert.ok(state.player.x - config.vehicles.player.width / 2 < area.x + area.width / 2);
  tick();
  assert.ok(state.player.x > area.x + area.width / 2);
  assert.equal(area.collected, true);
  assert.equal(state.events.filter((event) => event === "boost").length, 1);
  tick();
  assert.equal(state.events.filter((event) => event === "boost").length, 1, "a pad awards Boost once");
});

test("the front bumper collects Boost when it reaches the green pad's leading edge", () => {
  const { state, config, area, tick } = roadFeature();
  const leadingEdge = area.z - area.length / 2;
  state.player.z = leadingEdge - config.vehicles.player.length / 2 - 0.1;
  tick();
  assert.ok(state.player.z < leadingEdge, "the car center has not entered the pad");
  assert.ok(state.player.z + config.vehicles.player.length / 2 > leadingEdge);
  assert.equal(area.collected, true);
});

test("Boost remains uncollected when the entire car narrowly clears the pad", () => {
  const { state, config, area, tick } = roadFeature();
  state.player.x = area.x + (area.width + config.vehicles.player.width) / 2 + 0.02;
  tick();
  assert.ok(state.player.x - config.vehicles.player.width / 2 > area.x + area.width / 2);
  assert.equal(area.collected, false);
  assert.equal(state.events.includes("boost"), false);
});

test("red hazards retain their existing center-based collision boundaries", () => {
  for (const type of ["slag", "repair", "oil", "steelSpill"]) {
    for (const edge of ["side", "front"]) {
      const { state, config, area, tick } = roadFeature(type);
      if (edge === "side") state.player.x = area.x + area.width / 2 + 0.5;
      else state.player.z = area.z - area.length / 2 - config.vehicles.player.length / 2 - 0.1;
      tick();
      assert.equal(area.triggered, false, `${type} must not trigger from body overlap at its ${edge}`);
      assert.equal(state.events.includes(type), false);
      Object.assign(state.player, { x: area.x, z: area.z, speed: 60 });
      tick();
      assert.equal(area.triggered, true, `${type} still triggers when the center enters`);
      assert.equal(state.events.includes(type), true);
    }
  }
});

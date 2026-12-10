(() => {
  "use strict";

  const game = window.Steelshift ??= {};
  const segmentLength = 20;
  const maxSpeed = 68;
  const boost = { duration: 2.4, speedBonus: 12 };
  const launchRamp = { x: 3, width: 4.5, length: 12, rise: 1.55, minSpeed: 48, airTime: 0.92, height: 4.05 };
  const shared = {
    width: 320,
    height: 240,
    segmentLength,
    roadHalfWidth: 6.2,
    maxSpeed,
    boost,
    vehicles: {
      player: { width: 1.86, length: 4.46 },
      target: { width: 1.78, length: 4.21 },
      truck: { width: 2.55, length: 12.4 },
      traffic: { width: 1.79, length: 4.28 },
    },
  };

  function stage(data, bends) {
    // Keep road projection available through the latest possible full boss fight.
    const { duration, secondPhase } = data.encounter;
    const totalDuration = duration + (secondPhase ? secondPhase.duration + secondPhase.cutsceneDuration : 0);
    const encounterEnd = data.engagementDeadline + (maxSpeed + boost.speedBonus) * totalDuration;
    const length = Math.max(5100, Math.ceil(encounterEnd / segmentLength) * segmentLength);
    const segments = Array.from({ length: length / segmentLength }, (_, index) => {
      const z = index * segmentLength;
      const bend = bends.find(({ start, end }) => z >= start && z < end);
      if (!bend) return { z, curve: 0 };
      const blend = Math.min(1, (z - bend.start) / bend.transition, (bend.end - z) / bend.transition);
      const ease = blend * blend * (3 - 2 * blend);
      return { z, curve: bend.curve * ease };
    });
    return { ...shared, ...data, length, segments };
  }

  const stageOne = stage({
    title: "Slab Yard Bypass",
    location: "Khuzestan Steelworks",
    bossName: "Bypass Interceptor",
    scenery: "steelworks",
    engagementDeadline: 3300,
    encounter: { range: 40, duration: 35, health: 5 },
    target: { x: 2.9, z: 710, speed: 46.5 },
    trucks: [
      { x: -3, z: 155, speed: 25 },
      { x: 3, z: 410, speed: 29 },
    ],
    traffic: [
      { x: -2.85, z: 300, speed: 28, style: 0 },
      { x: 2.85, z: 560, speed: 36, style: 1 },
      { x: -2.95, z: 890, speed: 34, style: 2 },
      { x: 2.95, z: 1240, speed: 38, style: 3 },
    ],
    boostPads: [
      { x: 3, z: 620, width: 3.2, length: 16 },
      { x: -3, z: 1860, width: 3.2, length: 16 },
      { x: 3, z: 2260, width: 3.2, length: 16 },
      { x: -3, z: 3000, width: 3.2, length: 16 },
    ],
    hazards: [
      { type: "slag", x: -3.1, z: 1172, width: 4, length: 28, speedFactor: 0.72 },
      { type: "repair", x: 3.05, z: 2145, width: 4, length: 42, speedFactor: 0.8 },
    ],
    optionalTraps: [
      { type: "oil", x: -3, z: 1440, width: 4.1, length: 13, speedFactor: 0.88, slipDuration: 0.95 },
      { type: "steelSpill", x: 3, z: 1825, width: 4.2, length: 8, speedFactor: 0.56 },
    ],
  }, [
    { start: 800, end: 1560, transition: 180, curve: 0.52 },
    { start: 2340, end: 2820, transition: 120, curve: -0.88 },
    { start: 3500, end: 4160, transition: 180, curve: 0.34 },
    { start: 4390, end: 4940, transition: 160, curve: -0.27 },
  ]);

  const stageTwo = stage({
    title: "Khor Musa Terminal",
    location: "Mahshahr, Khuzestan",
    bossName: "T-74 Breakwater",
    scenery: "terminal",
    landmarks: [
      { type: "gate", z: 430 },
      { type: "refinery", z: 1120 },
      { type: "derrick", z: 1900 },
      { type: "tank", z: 2730 },
      { type: "quay", z: 3250 },
    ],
    engagementDeadline: 3600,
    encounter: {
      range: 40,
      duration: 48,
      health: 7,
      oil: {
        maxDrops: 3,
        firstAt: 6.5,
        interval: 10,
        warningDuration: 1.6,
        maxWindup: 3.5,
        clearance: 10,
        width: 3.4,
        length: 12,
        speedFactor: 0.93,
        slipDuration: 0.75,
      },
    },
    ramp: { ...launchRamp, z: 1552 },
    junction: { z: 1578, length: 26 },
    target: { x: -2.9, z: 640, speed: 46 },
    trucks: [
      { x: 3, z: 180, speed: 27 },
      { x: -3, z: 520, speed: 31 },
      { x: 3, z: 1030, speed: 30 },
    ],
    traffic: [
      { x: -2.85, z: 330, speed: 32, style: 2 },
      { x: 2.85, z: 660, speed: 37, style: 0 },
      { x: -2.95, z: 960, speed: 35, style: 3 },
      { x: 2.95, z: 1350, speed: 39, style: 1 },
      { x: -2.85, z: 1720, speed: 36, style: 2 },
    ],
    boostPads: [
      { x: -3, z: 540, width: 3.2, length: 16 },
      { x: 3, z: 1530, width: 3.2, length: 16 },
      { x: -3, z: 2320, width: 3.2, length: 16 },
      { x: 3, z: 3160, width: 3.2, length: 16 },
    ],
    hazards: [
      { type: "repair", x: 3.05, z: 1240, width: 4, length: 30, speedFactor: 0.8 },
      { type: "slag", x: -3.1, z: 2090, width: 4, length: 24, speedFactor: 0.76 },
    ],
    optionalTraps: [
      { type: "oil", x: 3, z: 2630, width: 3.8, length: 12, speedFactor: 0.91, slipDuration: 0.75 },
      { type: "steelSpill", x: -3, z: 2850, width: 4, length: 8, speedFactor: 0.64 },
    ],
  }, [
    { start: 600, end: 1160, transition: 160, curve: -0.46 },
    { start: 1580, end: 2100, transition: 150, curve: 0.58 },
    { start: 2700, end: 3180, transition: 140, curve: -0.5 },
    { start: 3740, end: 4420, transition: 180, curve: 0.4 },
    { start: 4970, end: 5530, transition: 160, curve: -0.36 },
    { start: 6130, end: 6810, transition: 180, curve: 0.3 },
  ]);

  const marounOil = {
    maxDrops: 3,
    firstAt: 8,
    interval: 13,
    warningDuration: 1.6,
    maxWindup: 3.5,
    clearance: 12,
    width: 3.4,
    length: 12,
    speedFactor: 0.93,
    slipDuration: 0.75,
  };

  const stageThree = stage({
    title: "Maroun Pass",
    location: "Zagros • Khuzestan to Gachsaran",
    bossName: "Maroun Hauler",
    scenery: "zagros",
    bridge: { z: 980, length: 160 },
    landmarks: [
      { type: "dam", z: 1120 },
      { type: "derrick", z: 1800 },
      { type: "derrick", z: 2470 },
    ],
    engagementDeadline: 3920,
    encounter: {
      range: 40,
      duration: 66,
      health: 9,
      oil: marounOil,
      secondPhase: {
        health: 9,
        duration: 64,
        speed: 47,
        cutsceneDuration: 3.4,
        oil: { ...marounOil, maxDrops: 1, firstAt: 20 },
        brakeCheck: {
          maxChecks: 2,
          firstAt: 8.5,
          interval: 16,
          warningDuration: 1.25,
          activeDuration: 0.65,
          recoveryDuration: 1.65,
          range: 35,
          alignment: 1.55,
          speedDrop: 8,
          recoverySpeedDrop: 4,
          rebound: 3,
        },
      },
    },
    vehicles: {
      ...shared.vehicles,
      target: { width: 2.55, length: 14.8 },
      targetCab: { width: 2.45, length: 5.7 },
    },
    ramp: { ...launchRamp, z: 2234 },
    junction: { z: 2260, length: 26 },
    target: { x: -2.9, z: 705, speed: 45 },
    // Alternate lanes in road order and keep the vehicle ahead at least as fast.
    // This leaves a lane-change gap as the convoy advances through the pass.
    trucks: [
      { x: -3, z: 210, speed: 26 },
      { x: 3, z: 720, speed: 31 },
      { x: -3, z: 1050, speed: 32 },
    ],
    traffic: [
      { x: 2.85, z: 360, speed: 30, style: 3 },
      { x: -2.85, z: 560, speed: 31, style: 2 },
      { x: 2.95, z: 1290, speed: 35, style: 0 },
      { x: -2.95, z: 1630, speed: 36, style: 1 },
      { x: 2.85, z: 2070, speed: 38, style: 2 },
    ],
    boostPads: [
      { x: 3, z: 720, width: 3.2, length: 16 },
      { x: -3, z: 1450, width: 3.2, length: 16 },
      { x: 3, z: 2212, width: 3.2, length: 16 },
      { x: -3, z: 2920, width: 3.2, length: 16 },
      { x: 3, z: 3660, width: 3.2, length: 16 },
    ],
    hazards: [
      { type: "repair", x: -3.1, z: 1190, width: 4, length: 26, speedFactor: 0.8 },
      { type: "slag", x: 3.05, z: 2590, width: 4, length: 24, speedFactor: 0.76 },
    ],
    optionalTraps: [
      { type: "oil", x: 3, z: 1870, width: 3.8, length: 12, speedFactor: 0.91, slipDuration: 0.75 },
      { type: "steelSpill", x: -3, z: 3370, width: 4, length: 8, speedFactor: 0.64 },
    ],
  }, [
    { start: 250, end: 800, transition: 160, curve: -0.5 },
    { start: 1200, end: 1710, transition: 140, curve: 0.56 },
    { start: 1830, end: 2120, transition: 100, curve: -0.41 },
    { start: 2500, end: 3190, transition: 180, curve: -0.54 },
    { start: 3520, end: 4210, transition: 180, curve: 0.6 },
    { start: 4770, end: 5470, transition: 200, curve: -0.44 },
    { start: 5920, end: 6650, transition: 180, curve: 0.5 },
    { start: 7100, end: 7680, transition: 170, curve: -0.46 },
    { start: 8100, end: 8850, transition: 200, curve: 0.54 },
    { start: 9450, end: 10060, transition: 180, curve: -0.44 },
    { start: 10830, end: 11530, transition: 210, curve: 0.51 },
    { start: 12320, end: 13130, transition: 220, curve: -0.48 },
    { start: 13630, end: 14310, transition: 190, curve: 0.4 },
  ]);

  game.stages = [stageOne, stageTwo, stageThree];
  game.config = stageOne;
})();

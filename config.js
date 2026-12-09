(() => {
  "use strict";

  const game = window.Steelshift ??= {};
  const segmentLength = 20;
  const engagementDeadline = 3300;
  const maxSpeed = 68;
  const boost = { duration: 2.4, speedBonus: 12 };
  const encounter = { range: 40, duration: 35, health: 5 };
  // Cover the full fight at the speed cap after the latest possible engagement.
  const encounterEnd = engagementDeadline + (maxSpeed + boost.speedBonus) * encounter.duration;
  const length = Math.max(5100, Math.ceil(encounterEnd / segmentLength) * segmentLength);
  const bends = [
    { start: 800, end: 1560, transition: 180, curve: 0.52 },
    { start: 2340, end: 2820, transition: 120, curve: -0.88 },
    { start: 3500, end: 4160, transition: 180, curve: 0.34 },
    { start: 4390, end: 4940, transition: 160, curve: -0.27 },
  ];

  const segments = Array.from({ length: length / segmentLength }, (_, index) => {
    const z = index * segmentLength;
    const bend = bends.find(({ start, end }) => z >= start && z < end);
    if (!bend) return { z, curve: 0 };

    const blend = Math.min(1, (z - bend.start) / bend.transition, (bend.end - z) / bend.transition);
    const ease = blend * blend * (3 - 2 * blend);
    return { z, curve: bend.curve * ease };
  });

  game.config = {
    width: 320,
    height: 240,
    segmentLength,
    length,
    engagementDeadline,
    roadHalfWidth: 6.2,
    maxSpeed,
    encounter,
    segments,
    vehicles: {
      player: { width: 1.86, length: 4.46 },
      target: { width: 1.78, length: 4.21 },
      truck: { width: 2.55, length: 12.4 },
      traffic: { width: 1.79, length: 4.28 },
    },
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
    boost,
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
  };
})();

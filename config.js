(() => {
  "use strict";

  const game = window.Steelshift ??= {};
  const segmentLength = 20;
  const length = 3300;
  const bends = [
    { start: 800, end: 1560, transition: 180, curve: 0.52 },
    { start: 2340, end: 2820, transition: 120, curve: -0.88 },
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
    roadHalfWidth: 6.2,
    maxSpeed: 68,
    holdSeconds: 3,
    segments,
    vehicles: {
      player: { width: 1.86, length: 4.46 },
      target: { width: 1.78, length: 4.21 },
      truck: { width: 2.55, length: 12.4 },
    },
    target: { x: 2.9, z: 710, speed: 46.5 },
    trucks: [
      { x: -3, z: 155, speed: 25 },
      { x: 3, z: 410, speed: 29 },
    ],
    boost: { x: -3, z: 1860, radius: 1.55, duration: 2.4, speedBonus: 12 },
  };
})();

(() => {
  "use strict";

  const game = window.Steelshift;
  function createStageRenderer(stage) {
  const config = { ...game.config, ...stage };
  const coastal = config.scenery === "terminal";
  const zagros = config.scenery === "zagros";
  const { width, height, roadHalfWidth, segmentLength, segments, length, engagementDeadline, vehicles, encounter } = config;
  const horizon = 104;
  const focalLength = 154;
  const cameraHeight = 4.8;
  const followDistance = 7.5;
  const near = 4;
  const viewDistance = 760;
  const curvatureScale = 0.0025;

  const profile = [];
  let center = 0;
  let heading = 0;
  for (const segment of segments) {
    const curvature = segment.curve * curvatureScale;
    profile.push({ z: segment.z, center, heading, curvature });
    center += heading * segmentLength + curvature * segmentLength ** 2 / 2;
    heading += curvature * segmentLength;
  }

  function sampleRoad(z) {
    if (z < 0) return { center: 0, heading: 0 };
    if (z >= length) return { center: center + heading * (z - length), heading };
    const section = profile[Math.min(profile.length - 1, Math.floor(z / segmentLength))];
    const distance = z - section.z;
    return {
      center: section.center + section.heading * distance + section.curvature * distance ** 2 / 2,
      heading: section.heading + section.curvature * distance
    };
  }

  function polygon(context, color, ...points) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(Math.round(points[0]), Math.round(points[1]));
    for (let i = 2; i < points.length; i += 2) {
      context.lineTo(Math.round(points[i]), Math.round(points[i + 1]));
    }
    context.closePath();
    context.fill();
  }

  function rectangle(context, color, x, y, w, h) {
    context.fillStyle = color;
    context.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function makeArt(w, h, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d");
    draw((...args) => rectangle(context, ...args), (...args) => polygon(context, ...args));
    return canvas;
  }

  const tailLampColumns = [8, 12, 16, 46, 50, 54];
  const coupe = makeArt(64, 38, (box, poly) => {
    poly("#2b2828", 1, 33, 9, 29, 55, 29, 63, 33, 62, 37, 2, 37);
    box("#221f24", 5, 27, 9, 11);
    box("#221f24", 50, 27, 9, 11);
    poly("#27343b", 17, 0, 47, 0, 52, 5, 55, 16, 62, 19, 62, 31, 57, 35, 7, 35, 2, 31, 2, 19, 9, 16, 12, 5);
    poly("#53686e", 18, 2, 46, 2, 50, 6, 52, 16, 60, 20, 60, 30, 55, 33, 9, 33, 4, 30, 4, 20, 12, 16, 14, 6);
    poly("#73858a", 16, 8, 20, 5, 44, 5, 48, 8, 51, 16, 56, 19, 8, 19, 13, 16);
    box("#9ea9a6", 20, 6, 24, 1);
    poly("#243943", 18, 9, 46, 9, 50, 17, 14, 17);
    poly("#405967", 19, 10, 45, 10, 47, 14, 17, 14);
    box("#697f85", 20, 10, 18, 1);
    poly("#9aa9a6", 14, 17, 50, 17, 57, 20, 7, 20);
    box("#1d5357", 4, 20, 56, 4);
    box("#2b7774", 6, 20, 52, 1);
    box("#202a34", 6, 24, 52, 7);
    box("#434d56", 7, 31, 50, 3);
    box("#747d7d", 7, 31, 50, 1);
    box("#c9c4a4", 28, 26, 8, 4);
    box("#777264", 30, 27, 4, 1);
    for (const x of tailLampColumns) {
      box("#ab3539", x, 24, 2, 6);
      box("#ed6650", x, 25, 2, 3);
    }
    box("#252732", 47, 34, 7, 2);
    box("#878a84", 49, 34, 4, 1);
  });

  const brakeLights = makeArt(coupe.width, coupe.height, (box) => {
    for (const x of [7, 45]) box("#8e2d31", x, 24, 12, 7);
    for (const x of tailLampColumns) {
      box("#ff5744", x, 24, 2, 6);
      box("#ffc09a", x, 25, 2, 3);
    }
    box("#aa4242", 27, 16, 10, 2);
    box("#ff8971", 29, 16, 6, 1);
  });

  function makeTerminalBoss() {
    return Array.from({ length: encounter.health + 1 }, (_, damage) => makeArt(48, 29, (box, poly) => {
      const disabled = damage === encounter.health;
      // The Breakwater's squared roof, pearl body and wide wing have their own silhouette.
      poly("#2b3038", 0, 25, 8, 21, 40, 21, 48, 25, 44, 28, 4, 28);
      box("#19232c", 3, 19, 8, 10);
      box("#19232c", 37, 19, 8, 10);
      poly("#374955", 3, 17, 7, 12, 10, 4, 16, 1, 32, 1, 38, 4, 41, 12, 45, 17, 45, 25, 3, 25);
      poly(disabled ? "#7b827c" : "#d2d7c6", 5, 17, 9, 12, 12, 5, 17, 3, 31, 3, 36, 5, 39, 12, 43, 17, 43, 24, 5, 24);
      poly("#edf0d9", 12, 6, 17, 3, 31, 3, 36, 6, 38, 11, 10, 11);
      poly("#1b3847", 14, 7, 34, 7, 37, 13, 11, 13);
      box("#53808a", 15, 8, 18, 2);
      box("#b9d1c6", 16, 8, 12, 1);
      box(disabled ? "#8c958a" : "#a8c0b9", 8, 15, 32, 5);
      box("#f1ecd0", 10, 15, 28, 1);
      // A black wing, turquoise pinstripe and split tail lights distinguish Stage 2.
      box("#27343d", 6, 13, 3, 4);
      box("#27343d", 39, 13, 3, 4);
      poly("#172b38", 2, 12, 45, 12, 47, 14, 1, 14);
      box("#678a90", 3, 12, 42, 1);
      box("#1d535c", 6, 19, 36, 4);
      box("#60aeb1", 7, 19, 34, 1);
      for (const x of [6, 32]) {
        box("#7d3440", x, 20, 10, 3);
        box("#f47d68", x + 1, 20, 8, 1);
      }
      box("#e9d8a6", 20, 20, 8, 3);
      box("#69736d", 21, 21, 6, 1);
      box("#283c46", 4, 24, 40, 2);
      box("#829b9b", 6, 24, 36, 1);
      box("#aeb4a3", 8, 26, 5, 1);
      box("#aeb4a3", 35, 26, 5, 1);
      if (damage >= 1) {
        box("#523941", 6, 20, 8, 3);
        box("#b45952", 8, 21, 3, 1);
        poly("#79847e", 6, 23, 16, 22, 18, 25, 8, 25);
      }
      if (damage >= 2) {
        poly("#56666a", 16, 17, 20, 16, 27, 21, 34, 22, 31, 24, 23, 21);
        box("#f0e2ba", 18, 18, 4, 1);
      }
      if (damage >= 3) {
        poly("#bac6b9", 25, 7, 24, 10, 29, 11, 26, 13, 31, 12, 27, 10, 28, 7);
        box("#48636a", 33, 8, 3, 4);
      }
      if (damage >= 4) {
        poly("#455760", 9, 15, 17, 16, 22, 20, 19, 23, 11, 19);
        box("#8e9b90", 10, 16, 6, 1);
        box("#4d4a47", 18, 21, 9, 3);
      }
      if (damage >= 5) {
        box("#3d3740", 33, 20, 9, 3);
        box("#9b6155", 37, 21, 3, 1);
        poly("#626c68", 35, 17, 42, 18, 44, 23, 37, 24, 34, 21);
      }
      if (damage >= 6) {
        poly("#162c38", 28, 12, 43, 10, 47, 13, 40, 15, 30, 14);
        box("#3c474b", 8, 8, 4, 4);
        poly("#4c5657", 15, 4, 21, 3, 27, 7, 22, 10, 17, 8);
      }
      if (disabled) {
        poly("#343f45", 11, 18, 18, 15, 27, 19, 37, 23, 32, 26, 18, 24);
        box("#bc8b5b", 8, 22, 3, 2);
        box("#bc8b5b", 37, 22, 3, 2);
      }
    }));
  }

  const targetBumperRow = coastal ? 25 : 20;
  const tankerArt = encounter.secondPhase && game.makeTankerArt(makeArt, encounter.health, encounter.secondPhase.health);
  const targetCars = tankerArt ? [] : coastal ? makeTerminalBoss() : Array.from({ length: encounter.health + 1 }, (_, damage) => makeArt(42, 23, (box, poly) => {
    const disabled = damage === encounter.health;
    const wear = damage / encounter.health;
    const leftDamage = wear >= 0.2;
    const rightDamage = wear >= 0.4;
    poly("#2b2729", 0, 20, 7, 17, 35, 17, 42, 20, 38, 22, 4, 22);
    box("#292329", 4, 16, 6, 7);
    box("#292329", 32, 16, 6, 7);
    poly("#5b3739", 1, 13, 8, 10, 12, 3, 16, 1, 28, 1, 32, 3, 35, 10, 41, 13, 41, 19, 37, 21, 5, 21, 1, 19);
    poly(disabled ? "#674140" : "#c9663a", 3, 13, 9, 10, 14, 3, 30, 3, 34, 10, 39, 13, 39, 18, 36, 20, 6, 20, 3, 18);
    poly("#263b43", 14, 5, 30, 5, 33, 11, 10, 11);
    box("#53716f", 15, 5, 14, 2);
    box(disabled ? "#895a45" : "#ed9f52", 8, 12, 27, 2);
    box("#362630", 5, 14, 32, 4);
    box(leftDamage ? "#8e3b39" : "#f85f4e", 6, 15, 9, 2);
    box(rightDamage ? "#8e3b39" : "#f85f4e", 27, 15, 9, 2);
    box("#d9b789", 18, 15, 6, 3);
    if (leftDamage) {
      poly("#694044", 3, 17, 14, 17, 19, 20, 7, 20);
      box("#e28d54", 6, 18, 5, 1);
    }
    if (rightDamage) {
      poly("#513b3d", 24, 12, 29, 11, 35, 13, 39, 17, 32, 18, 27, 15);
      box("#f0ad65", 29, 13, 4, 1);
    }
    if (wear >= 0.6) {
      poly("#563534", 10, 12, 17, 12, 22, 16, 29, 16, 26, 19, 16, 18);
      box("#ae7458", 15, 16, 6, 1);
      box("#a5644d", 21, 17, 6, 1);
    }
    if (wear >= 0.8) {
      poly("#3f3637", 12, 4, 22, 4, 20, 7, 26, 10, 24, 12, 13, 10, 10, 8);
      poly("#72655a", 16, 5, 18, 5, 16, 8, 24, 10, 20, 11, 14, 8);
      box("#714039", 32, 18, 6, 2);
    }
    if (disabled) {
      poly("#342b30", 8, 14, 12, 12, 22, 14, 30, 18, 34, 21, 12, 21);
      box("#dc9f51", 10, 15, 3, 2);
      box("#dc9f51", 30, 15, 3, 2);
    }
  }));

  function makeCargoTruck(paint, highlight, shade) {
    const art = makeArt(62, 48, (box, poly) => {
      poly("#39373a", 0, 43, 9, 39, 53, 39, 62, 43, 56, 47, 6, 47);
      for (const x of [6, 47]) {
        box("#22272c", x, 32, 9, 15);
        box("#455057", x + 2, 42, 2, 4);
      }

      // The cab and cargo body share one chassis.
      poly("#30383d", 9, 20, 9, 10, 15, 3, 46, 3, 53, 10, 53, 20);
      poly(paint, 11, 19, 11, 11, 17, 5, 45, 5, 51, 11, 51, 19);
      box(highlight, 16, 6, 30, 2);
      box("#293c42", 16, 10, 30, 6);
      box("#748d8b", 17, 11, 28, 1);
      box("#39464a", 5, 13, 6, 3);
      box("#39464a", 51, 13, 6, 3);

      poly("#394247", 3, 20, 10, 14, 52, 14, 59, 20, 59, 37, 3, 37);
      poly(highlight, 4, 20, 11, 15, 51, 15, 58, 20);
      box(shade, 4, 20, 54, 17);
      box(paint, 8, 22, 46, 12);
      box(highlight, 8, 22, 46, 1);
      for (const x of [14, 30, 46]) {
        box(shade, x, 23, 2, 9);
      }
      box("#adb1a0", 27, 31, 8, 2);
      box("#75756a", 6, 35, 50, 2);
      for (const x of [8, 18, 41, 51]) box("#c3a77c", x, 35, 3, 1);

      box("#272e34", 3, 37, 56, 7);
      for (const x of [6, 48]) {
        box("#973f32", x, 38, 8, 3);
        box("#f38153", x + 1, 38, 4, 2);
      }
      box("#d7c6a0", 27, 38, 8, 3);
      box("#79868a", 4, 42, 54, 2);
    });
    return { art, bumperRow: 42, size: 1 };
  }

  function makeTankerTruck(paint, shine) {
    const art = makeArt(64, 57, (box, poly) => {
      poly("#394447", 0, 51, 10, 46, 54, 46, 64, 51, 58, 56, 6, 56);
      for (const x of [4, 49]) {
        box("#24313a", x, 38, 11, 18);
        box("#526366", x + 3, 48, 3, 6);
      }
      poly("#405c61", 5, 15, 13, 5, 24, 1, 42, 1, 53, 6, 60, 16, 60, 32, 54, 41, 12, 41, 5, 32);
      poly(paint, 7, 16, 15, 6, 24, 3, 41, 3, 51, 7, 58, 17, 58, 31, 51, 39, 14, 39, 7, 31);
      poly(shine, 9, 15, 17, 7, 25, 4, 40, 4, 49, 8, 54, 14, 43, 10, 22, 10);
      box("#b1b8a5", 10, 18, 46, 3);
      box("#bd9b66", 8, 30, 48, 6);
      box("#e1c38a", 9, 30, 46, 1);
      poly("#a45342", 32, 20, 38, 26, 32, 32, 26, 26);
      poly("#ecc18a", 32, 22, 36, 26, 32, 30, 28, 26);
      box("#66574a", 31, 24, 2, 4);
      box("#3c5a60", 47, 8, 1, 36);
      box("#3c5a60", 52, 10, 1, 34);
      for (let y = 13; y < 44; y += 6) box("#b1b49c", 48, y, 4, 1);
      box("#344a52", 6, 40, 52, 11);
      box("#7f9291", 6, 40, 52, 2);
      box("#a44f42", 7, 43, 10, 4);
      box("#a44f42", 47, 43, 10, 4);
      box("#ed9a65", 8, 43, 6, 2);
      box("#ed9a65", 50, 43, 6, 2);
      box("#e5d7af", 27, 44, 10, 4);
      box("#a5b4aa", 5, 50, 54, 3);
      box("#e0c591", 8, 50, 48, 1);
    });
    return { art, bumperRow: 51, size: 1.03 };
  }

  const truckSprites = coastal ? [makeTankerTruck("#718f89", "#c2cbb1"), makeTankerTruck("#a68b66", "#dbcc9f")] : [
    makeCargoTruck("#426a77", "#8cabaa", "#344d58"),
    makeCargoTruck("#8c5141", "#c38b71", "#583d37")
  ];

  const compact = makeArt(48, 35, (box, poly) => {
    poly("#373339", 1, 31, 8, 28, 40, 28, 47, 31, 44, 34, 4, 34);
    box("#26282e", 4, 25, 8, 9);
    box("#26282e", 36, 25, 8, 9);
    poly("#354449", 2, 22, 6, 16, 9, 7, 16, 3, 32, 3, 39, 7, 42, 16, 46, 22, 46, 29, 41, 32, 7, 32, 2, 29);
    poly("#78968a", 4, 23, 8, 17, 12, 8, 17, 5, 31, 5, 36, 8, 40, 17, 44, 23, 42, 29, 6, 29);
    poly("#a0b2a2", 13, 8, 17, 5, 31, 5, 36, 8);
    poly("#314952", 13, 9, 35, 9, 38, 19, 10, 19);
    box("#667d7b", 15, 10, 18, 2);
    box("#839f8e", 9, 20, 30, 5);
    box("#414e50", 8, 27, 32, 4);
    box("#8f453d", 5, 22, 7, 5);
    box("#8f453d", 36, 22, 7, 5);
    box("#e38362", 6, 22, 5, 2);
    box("#e38362", 37, 22, 5, 2);
    box("#d8cbb0", 20, 25, 8, 3);
    box("#768784", 7, 30, 34, 1);
  });

  const sedan = makeArt(54, 36, (box, poly) => {
    poly("#383337", 0, 31, 9, 27, 45, 27, 54, 31, 51, 35, 3, 35);
    box("#25262c", 4, 26, 9, 10);
    box("#25262c", 41, 26, 9, 10);
    poly("#3a403f", 1, 22, 8, 18, 13, 9, 19, 5, 35, 5, 41, 9, 46, 18, 53, 22, 53, 30, 48, 33, 6, 33, 1, 30);
    poly("#9e8659", 3, 23, 9, 20, 16, 10, 21, 7, 33, 7, 38, 10, 45, 20, 51, 23, 50, 29, 4, 29);
    poly("#c6ae7b", 15, 11, 20, 7, 34, 7, 39, 11);
    poly("#32464e", 17, 12, 37, 12, 43, 19, 11, 19);
    box("#6c7b76", 18, 12, 18, 2);
    poly("#b49e75", 10, 20, 44, 20, 50, 24, 4, 24);
    box("#4b4d48", 5, 29, 44, 3);
    box("#6c7166", 6, 29, 42, 1);
    box("#943d37", 5, 24, 10, 4);
    box("#943d37", 39, 24, 10, 4);
    box("#ed9a65", 5, 24, 7, 2);
    box("#ed9a65", 42, 24, 7, 2);
    box("#e2d4b8", 22, 25, 10, 3);
  });

  const pickup = makeArt(54, 40, (box, poly) => {
    poly("#362f37", 0, 34, 8, 30, 46, 30, 54, 34, 50, 39, 4, 39);
    box("#262832", 4, 29, 9, 10);
    box("#262832", 41, 29, 9, 10);
    poly("#45444f", 5, 25, 9, 8, 15, 3, 39, 3, 45, 8, 49, 25);
    poly("#8b8295", 8, 23, 12, 8, 17, 5, 37, 5, 42, 8, 46, 23);
    poly("#a99da7", 11, 10, 17, 5, 37, 5, 43, 10);
    poly("#34424d", 15, 11, 39, 11, 42, 20, 12, 20);
    box("#646f79", 16, 11, 22, 2);
    poly("#5f596a", 2, 28, 7, 19, 47, 19, 52, 28, 52, 35, 2, 35);
    poly("#292e38", 8, 27, 11, 21, 43, 21, 46, 27);
    poly("#81798a", 8, 27, 11, 21, 13, 21, 10, 27);
    poly("#81798a", 44, 27, 41, 21, 43, 21, 46, 27);
    box("#88808d", 5, 28, 44, 7);
    box("#aaa2ad", 5, 28, 44, 1);
    box("#3b4050", 23, 30, 8, 2);
    box("#8d3e3f", 4, 28, 6, 6);
    box("#8d3e3f", 44, 28, 6, 6);
    box("#e38465", 4, 29, 4, 2);
    box("#e38465", 46, 29, 4, 2);
    box("#464955", 5, 35, 44, 2);
    box("#d1c7af", 23, 34, 8, 2);
  });

  const van = makeArt(54, 48, (box, poly) => {
    poly("#373238", 0, 43, 8, 39, 46, 39, 54, 43, 51, 47, 3, 47);
    box("#272830", 4, 37, 9, 10);
    box("#272830", 41, 37, 9, 10);
    poly("#47443e", 2, 24, 5, 9, 11, 4, 43, 4, 49, 9, 52, 24, 52, 40, 48, 44, 6, 44, 2, 40);
    poly("#a37b63", 4, 24, 8, 11, 13, 6, 41, 6, 46, 11, 50, 24, 50, 38, 4, 38);
    poly("#c3a78a", 8, 12, 13, 6, 41, 6, 46, 12, 48, 19, 6, 19);
    poly("#354650", 9, 20, 45, 20, 47, 31, 7, 31);
    box("#6a7c7b", 11, 21, 30, 2);
    box("#9c725e", 26, 19, 2, 20);
    box("#c1a684", 5, 33, 44, 3);
    box("#574b47", 24, 32, 6, 2);
    box("#96453d", 5, 31, 5, 9);
    box("#96453d", 44, 31, 5, 9);
    box("#e88c65", 6, 32, 3, 3);
    box("#e88c65", 45, 32, 3, 3);
    box("#3b4548", 4, 40, 46, 3);
    box("#6f7674", 5, 40, 44, 1);
    box("#ddd1ac", 22, 38, 10, 3);
  });

  const trafficSprites = [
    { art: compact, bumperRow: 30, size: 0.92 },
    { art: sedan, bumperRow: 30, size: 1 },
    { art: pickup, bumperRow: 36, size: 1.02 },
    { art: van, bumperRow: 41, size: 1.03 },
  ];
  const trafficArtScale = coupe.width * followDistance / (focalLength * vehicles.player.width);

  const boostIcon = makeArt(17, 22, (box, poly) => {
    box("#305337", 2, 19, 13, 2);
    box("#378143", 4, 17, 9, 2);
    poly("#226333", 8, 0, 16, 7, 16, 11, 8, 17, 0, 11, 0, 7);
    poly("#81ed84", 8, 2, 14, 8, 14, 10, 8, 15, 2, 10, 2, 8);
    poly("#305c37", 8, 4, 5, 10, 8, 10, 7, 14, 12, 8, 9, 8, 10, 4);
    box("#d8f4ce", 8, 2, 2, 2);
  });

  const datePalm = makeArt(50, 82, (box, poly) => {
    poly("#a88b67", 12, 78, 28, 73, 42, 75, 50, 79, 45, 81, 13, 81);
    poly("#5d5140", 22, 79, 24, 66, 24, 47, 21, 29, 21, 20, 27, 21,
      27, 32, 30, 48, 30, 68, 32, 79);
    poly("#9d8057", 23, 77, 25, 65, 25, 47, 22, 29, 23, 23, 25, 25,
      25, 33, 28, 49, 28, 67, 29, 77);
    for (const [x, y] of [[22, 33], [23, 42], [25, 51], [25, 60], [24, 70]]) {
      box("#756047", x, y, 4, 2);
      box("#b2966b", x + 1, y + 2, 3, 1);
    }

    poly("#41574b", 24, 24, 13, 17, 7, 17, 2, 21, 0, 29, 6, 24, 11, 23, 19, 27);
    poly("#4c6551", 25, 22, 16, 11, 9, 8, 3, 9, 7, 13, 13, 14, 20, 23);
    poly("#637550", 25, 22, 20, 7, 15, 2, 11, 1, 15, 6, 17, 11, 21, 24);
    poly("#536a50", 24, 22, 26, 10, 32, 3, 39, 0, 35, 7, 31, 11, 28, 23);
    poly("#70815a", 26, 24, 34, 13, 42, 10, 49, 13, 43, 15, 38, 17, 29, 25);
    poly("#40594c", 26, 25, 36, 20, 44, 21, 49, 26, 50, 34, 45, 29, 40, 27, 29, 28);
    poly("#3e5548", 24, 25, 16, 27, 11, 33, 10, 40, 15, 36, 18, 31, 26, 29);
    poly("#597052", 25, 26, 32, 28, 37, 33, 39, 41, 34, 37, 30, 33, 24, 30);
    box("#775b3e", 22, 25, 6, 5);
    box("#b08350", 23, 26, 3, 2);
  });

  const oilSpill = makeArt(64, 34, (box, poly) => {
    poly("#a6383b", 0, 17, 9, 8, 19, 9, 27, 2, 46, 3, 61, 10, 56, 17, 64, 23, 55, 30,
      37, 29, 29, 34, 12, 30, 3, 26, 7, 21);
    poly("#26242b", 3, 17, 10, 10, 20, 11, 28, 4, 45, 5, 58, 11, 53, 17, 61, 23, 54, 28,
      37, 27, 29, 32, 13, 28, 6, 25, 10, 21);
    poly("#151922", 10, 16, 22, 14, 28, 7, 43, 7, 52, 12, 47, 21, 53, 24, 28, 29, 14, 26);
    box("#626276", 22, 12, 13, 1);
    box("#555f6c", 30, 9, 11, 1);
    box("#4a4b60", 35, 21, 10, 2);
    box("#e86a68", 10, 9, 8, 1);
    box("#e86a68", 37, 28, 9, 1);
  });

  const bossOilSpill = makeArt(64, 34, (box, poly) => {
    poly("#74516c", 1, 17, 11, 8, 20, 10, 29, 1, 46, 3, 59, 10, 55, 17, 64, 23, 54, 31, 38, 29, 29, 34, 12, 30, 3, 25, 7, 21);
    poly("#25303e", 4, 17, 12, 10, 21, 12, 30, 4, 44, 5, 56, 11, 51, 17, 60, 23, 53, 28, 37, 27, 29, 31, 14, 28, 7, 25, 10, 20);
    poly("#16232e", 11, 17, 23, 14, 29, 8, 43, 8, 50, 12, 45, 20, 52, 24, 30, 28, 15, 25);
    box("#6e8995", 23, 11, 17, 1);
    box("#77718d", 16, 22, 13, 1);
    box("#b99b6d", 32, 6, 9, 1);
    box("#636283", 33, 25, 14, 1);
    box("#e4b773", 10, 12, 5, 1);
    box("#bd8690", 40, 28, 7, 1);
  });

  const spikeStrip = makeArt(44, 9, (box, poly) => {
    box("#292c34", 0, 5, 44, 4);
    box("#bd5c4c", 1, 6, 42, 2);
    for (let x = 2; x < 42; x += 6) {
      poly("#626f74", x, 6, x + 3, 0, x + 5, 6);
      poly("#e0dbc2", x, 6, x + 3, 0, x + 2, 6);
      box("#f2c77f", x, 7, 3, 1);
    }
  });

  const droppedSteel = makeArt(64, 29, (box, poly) => {
    poly("#502c31", 1, 21, 16, 15, 59, 15, 64, 24, 54, 28, 5, 28);
    poly("#3c464b", 0, 17, 14, 7, 31, 10, 29, 20, 18, 26, 0, 23);
    poly("#9fa8a8", 0, 17, 14, 7, 31, 10, 17, 19);
    poly("#545c61", 20, 10, 26, 1, 59, 4, 53, 13, 53, 19, 20, 16);
    poly("#b0b6b3", 20, 10, 26, 1, 59, 4, 53, 13);
    poly("#465054", 25, 21, 39, 12, 63, 17, 62, 24, 42, 28, 25, 26);
    poly("#828d8e", 25, 21, 39, 12, 63, 17, 43, 23);
    box("#cb5b56", 2, 24, 7, 2);
    box("#d76a62", 49, 24, 8, 2);
  });

  const scrub = makeArt(15, 10, (box, poly) => {
    box("#9b795a", 1, 8, 13, 2);
    poly("#786e52", 1, 8, 0, 6, 4, 7, 3, 3, 7, 6, 8, 0, 10, 3, 10, 6, 15, 4, 13, 8);
    box("#a19064", 3, 6, 3, 1);
    box("#a19064", 8, 3, 1, 4);
  });

  const stone = makeArt(12, 6, (box, poly) => {
    poly("#a18468", 0, 5, 2, 2, 8, 0, 12, 3, 11, 6, 2, 6);
    poly("#c0a287", 2, 3, 7, 1, 9, 1, 10, 3);
    box("#8e755f", 7, 4, 4, 1);
  });

  const gravel = makeArt(30, 7, (box, poly) => {
    poly("#b99a73", 0, 5, 6, 3, 10, 4, 18, 1, 23, 3, 27, 2, 30, 5, 21, 6, 8, 6);
    box("#c7a983", 5, 3, 4, 1);
    box("#ccae87", 17, 1, 5, 1);
    box("#a08264", 11, 5, 2, 1);
    box("#a9896b", 22, 4, 2, 1);
  });

  const poleX = -14.5;
  const poleMeters = 3.8;
  const poleWireRow = 7.5;
  const dryPole = makeArt(17, 39, (box) => {
    box("#a78765", 1, 37, 15, 2);
    box("#665848", 7, 3, 3, 36);
    box("#a18664", 7, 5, 1, 31);
    box("#665848", 0, 7, 17, 2);
    box("#7e7566", 1, 5, 2, 3);
    box("#7e7566", 13, 5, 2, 3);
  });

  const slabStack = makeArt(70, 32, (box, poly) => {
    poly("#876d55", 0, 27, 24, 21, 65, 24, 70, 29, 65, 31, 0, 31);
    for (const y of [22, 13, 4]) {
      for (const x of [11, 46]) {
        box("#413830", x, y + 6, 11, 3);
        box("#977d58", x, y + 6, 10, 1);
      }
      poly("#7f8887", 4, y, 17, y - 4, 67, y - 4, 54, y);
      poly("#353d44", 54, y, 67, y - 4, 67, y + 2, 54, y + 6);
      box("#58646c", 4, y, 50, 6);
      box("#b9bdb2", 4, y, 50, 1);
      box("#30363c", 4, y + 5, 50, 1);
      box("#6f7878", 8, y + 2, 16, 1);
      box("#a1a39a", 39, y + 2, 5, 1);
    }
  });

  const coil = makeArt(46, 36, (box, poly) => {
    poly("#8d745b", 0, 31, 12, 26, 43, 26, 46, 30, 40, 35, 3, 35);
    poly("#5f4939", 1, 32, 5, 26, 30, 26, 37, 32);
    poly("#4c585f", 4, 10, 15, 6, 28, 2, 37, 4, 43, 11, 45, 20, 40, 27, 21, 32, 8, 27);
    poly("#7e898b", 11, 8, 28, 2, 36, 4, 37, 6, 22, 11);
    poly("#65737a", 23, 17, 43, 11, 44, 13, 24, 20);
    poly("#39454d", 21, 25, 44, 18, 44, 22, 21, 29);
    poly("#667273", 3, 11, 9, 6, 18, 6, 26, 10, 29, 16, 29, 23, 24, 29, 18, 32, 9, 31, 3, 26, 1, 20);
    poly("#abb2ad", 4, 11, 9, 7, 18, 7, 25, 11, 27, 16, 24, 14, 18, 9, 10, 9, 5, 13, 3, 21, 2, 19);
    poly("#8d9796", 6, 13, 10, 10, 18, 10, 23, 14, 26, 20, 23, 26, 18, 29, 10, 29, 5, 24, 4, 19);
    poly("#28323b", 8, 15, 11, 13, 17, 13, 21, 16, 23, 21, 20, 25, 17, 26, 11, 26, 7, 22, 6, 19);
    poly("#647178", 7, 21, 12, 23, 17, 23, 21, 19, 23, 21, 20, 25, 17, 26, 11, 26);
    poly("#adaaa0", 22, 9, 41, 5, 43, 8, 26, 12);
  });

  const shed = makeArt(94, 40, (box, poly) => {
    box("#8b6c52", 0, 37, 94, 3);
    box("#9c8973", 4, 15, 88, 23);
    box("#817365", 48, 15, 44, 22);
    poly("#786f69", 0, 15, 18, 3, 39, 0, 57, 11, 94, 12, 94, 16);
    poly("#bdad91", 0, 14, 18, 3, 39, 0, 57, 11, 92, 12, 37, 12);
    box("#6b615b", 3, 15, 90, 2);
    box("#494d4b", 15, 20, 23, 18);
    box("#63655b", 17, 22, 19, 3);
    for (const x of [6, 11, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85]) {
      box("#aa957b", x, 18, 1, 17);
    }
    box("#4e5e5a", 54, 22, 28, 6);
    box("#78877c", 55, 23, 26, 2);
  });

  const gantry = makeArt(92, 64, (box, poly) => {
    box("#997a5c", 0, 60, 92, 4);
    box("#514c46", 7, 9, 6, 54);
    box("#514c46", 79, 9, 6, 54);
    box("#a88e5d", 7, 9, 3, 53);
    box("#a88e5d", 79, 9, 3, 53);
    box("#5d5145", 1, 5, 90, 12);
    box("#b8a171", 1, 5, 90, 3);
    box("#957746", 2, 14, 88, 2);
    for (let x = 4; x < 82; x += 12) {
      poly("#ac925e", x, 8, x + 3, 8, x + 12, 14, x + 10, 14);
    }
    box("#91764e", 39, 1, 17, 8);
    box("#4d504a", 42, 2, 10, 4);
    box("#554f46", 44, 17, 2, 23);
    box("#554f46", 49, 17, 2, 23);
    box("#7c6649", 36, 38, 23, 4);
    box("#605447", 4, 60, 13, 3);
    box("#605447", 76, 60, 13, 3);
  });

  const tank = makeArt(39, 44, (box, poly) => {
    poly("#8b6d59", 0, 40, 4, 36, 34, 36, 39, 40, 35, 44, 3, 44);
    poly("#82776b", 2, 8, 7, 3, 31, 3, 36, 8, 36, 39, 31, 42, 7, 42, 2, 39);
    poly("#ac9b85", 3, 9, 7, 4, 31, 4, 35, 9, 32, 12, 7, 12);
    box("#a69783", 7, 12, 7, 28);
    box("#928676", 14, 13, 9, 28);
    box("#726b61", 26, 13, 8, 27);
    box("#615a54", 4, 30, 30, 2);
    box("#b0a18a", 5, 32, 27, 1);
    box("#6f6356", 17, 0, 4, 4);
  });

  const chevron = makeArt(26, 32, (box) => {
    for (const x of [4, 20]) {
      box("#a68a67", x - 1, 30, 5, 2);
      box("#73634e", x, 9, 2, 23);
      box("#ab9577", x, 13, 1, 17);
    }
    box("#554b41", 0, 0, 26, 12);
    box("#dac18a", 1, 1, 24, 10);
    for (const x of [1, 9, 17]) {
      [5, 4, 3, 2, 3, 4, 5].forEach((offset, y) => box("#574d40", x + offset, y + 3, 3, 1));
    }
  });

  function labelScene(art, label, x, y, span, size) {
    const context = art.getContext("2d");
    const height = size + 8;
    rectangle(context, "#263e40", x, y, span, height);
    rectangle(context, "#b2bfa4", x + 1, y + 1, span - 2, height - 2);
    rectangle(context, "#2c504c", x + 3, y + 3, span - 6, height - 6);
    context.direction = "rtl";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `bold ${size}px Tahoma, Arial, sans-serif`;
    context.fillStyle = "#fff1c8";
    context.fillText(label, x + span / 2, y + height / 2, span - 12);
    return art;
  }

  function makeTerminalScenery() {
    function billboard(label, accent = "#4a7c7d") {
      const art = makeArt(268, 112, (box, poly) => {
        poly("#b69c76", 4, 105, 30, 99, 254, 99, 268, 110, 0, 110);
        for (const x of [36, 226]) {
          box("#526a6a", x, 38, 6, 66);
          box("#93a69a", x, 40, 2, 60);
        }
        box("#3d6265", 2, 0, 264, 52);
        box("#d9d4ad", 4, 2, 260, 48);
        box(accent, 7, 5, 254, 42);
        box("#e9dcb6", 10, 9, 3, 32);
        box("#d8b15c", 251, 9, 6, 32);
        for (let x = 20; x < 249; x += 16) box("#b39d6f", x, 48, 7, 2);
      });
      const context = art.getContext("2d");
      context.direction = "rtl";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "bold 29px Tahoma, Arial, sans-serif";
      context.fillStyle = "#fff0c8";
      context.fillText(label, 133, 27, 232);
      return art;
    }

    const derrick = makeArt(92, 170, (box, poly) => {
      poly("#b9a17c", 0, 163, 19, 151, 81, 151, 92, 165, 82, 169, 5, 169);
      box("#4e5e5e", 9, 151, 65, 8);
      box("#ac9a7b", 10, 151, 62, 2);
      poly("#4c5858", 16, 151, 39, 8, 44, 8, 23, 151);
      poly("#5a6663", 61, 151, 44, 8, 49, 8, 69, 151);
      poly("#d1b582", 18, 147, 40, 12, 42, 12, 22, 147);
      poly("#a39375", 63, 147, 47, 12, 49, 17, 66, 147);
      for (let y = 27; y < 145; y += 20) {
        const left = 39 - (y - 8) * 0.155;
        const right = 49 + (y - 8) * 0.14;
        box("#485b5b", left, y, right - left, 3);
        poly("#8c8a73", left, y, left + 2, y, right + 3, y + 20, right, y + 20);
        poly("#566563", right - 2, y, right, y, left - 3, y + 20, left - 5, y + 20);
      }
      box("#536866", 33, 5, 23, 5);
      box("#c8af7c", 32, 3, 24, 2);
      box("#334e52", 38, 0, 13, 5);
      box("#5c655d", 43, 10, 1, 120);
      box("#283e46", 39, 89, 9, 14);
      box("#c5a26d", 40, 89, 7, 3);
      for (let y = 35; y < 150; y += 6) box("#bea77c", 53, y, 4, 1);
      box("#536360", 52, 34, 1, 117);
      box("#536360", 57, 34, 1, 117);
      box("#7d928c", 66, 129, 23, 23);
      box("#bfc4a9", 66, 128, 24, 3);
      box("#325861", 71, 134, 13, 7);
      box("#bad5c5", 72, 135, 10, 1);
      box("#5c7069", 70, 145, 8, 7);
      box("#d3a75c", 4, 146, 10, 7);
      box("#475a5b", 5, 148, 8, 1);
    });

    const pumpjacks = Array.from({ length: 6 }, (_, frame) => makeArt(116, 77, (box, poly) => {
      const tilt = Math.sin(frame / 6 * Math.PI * 2) * 5;
      poly("#b29a76", 0, 73, 21, 64, 106, 64, 116, 74, 108, 77, 3, 77);
      box("#536567", 21, 66, 77, 6);
      box("#c8b07e", 22, 66, 75, 2);
      poly("#455c5f", 40, 67, 55, 24, 61, 24, 77, 67, 70, 67, 58, 34, 47, 67);
      poly("#98a18b", 44, 63, 56, 29, 59, 29, 47, 63);
      box("#53615e", 36, 49, 44, 3);
      poly("#a0744e", 16, 17 + tilt, 96, 7 - tilt, 99, 15 - tilt, 18, 25 + tilt);
      poly("#ddba79", 17, 16 + tilt, 96, 6 - tilt, 97, 9 - tilt, 18, 20 + tilt);
      poly("#536360", 9, 16 + tilt, 18, 12 + tilt, 26, 19 + tilt, 24, 34 + tilt, 18, 41 + tilt, 12, 35 + tilt);
      box("#41585b", 16, 38 + tilt, 1, 27 - tilt);
      box("#d6b570", 13, 61, 7, 8);
      poly("#516361", 89, 16 - tilt, 92, 16 - tilt, 97, 55, 94, 58);
      box("#59706d", 86, 47, 18, 17);
      box("#84978b", 87, 47, 16, 3);
      box("#3d5a5c", 94, 51, 10, 9);
      box("#d5af6c", 91, 51, 5, 9);
    }));

    const flares = Array.from({ length: 5 }, (_, frame) => makeArt(46, 155, (box, poly) => {
      const bend = frame % 3 - 1;
      poly("#b79c75", 3, 148, 19, 140, 39, 145, 44, 153, 4, 154);
      box("#667876", 18, 29, 8, 118);
      box("#aeb2a0", 19, 31, 2, 114);
      for (let y = 42; y < 141; y += 24) box("#a76c56", 18, y, 8, 8);
      box("#4c6467", 11, 33, 22, 3);
      box("#405b60", 13, 27, 1, 10);
      box("#405b60", 31, 27, 1, 10);
      box("#a6ac91", 13, 27, 19, 1);
      box("#4b6261", 28, 36, 1, 109);
      box("#4b6261", 32, 36, 1, 109);
      for (let y = 40; y < 145; y += 6) box("#afaa87", 29, y, 3, 1);
      box("#394f54", 18, 23, 8, 6);
      poly("#d76c40", 18, 25, 12 + bend, 18, 18 + bend, 11, 20 + bend, 0, 25, 7, 31 + bend, 12, 28, 21, 24, 27);
      poly("#ffb95d", 19, 24, 17 + bend, 18, 22, 7 + frame % 3, 25, 15, 28, 17, 24, 25);
      poly("#ffe7a0", 21, 25, 20, 19, 23, 15, 25, 21, 23, 26);
    }));

    const refinery = labelScene(makeArt(228, 143, (box, poly) => {
      poly("#b8a17b", 0, 135, 30, 117, 207, 120, 228, 139, 221, 143, 0, 142);
      for (const [x, top, tall] of [[11, 23, 98], [47, 7, 118], [88, 30, 93], [162, 18, 110]]) {
        poly("#6b8c89", x, top + 8, x + 5, top, x + 17, top, x + 23, top + 8, x + 23, top + tall, x, top + tall);
        box("#c8cdb5", x + 3, top + 8, 6, tall - 9);
        box("#91a99b", x + 9, top + 9, 7, tall - 10);
        box("#5a7678", x + 18, top + 8, 5, tall - 8);
        for (let y = top + 17; y < top + tall - 7; y += 21) {
          box("#405e61", x - 4, y, 31, 3);
          box("#b2b59b", x - 4, y - 5, 30, 1);
          box("#657d73", x - 4, y - 5, 1, 8);
          box("#657d73", x + 25, y - 5, 1, 8);
        }
        for (let y = top + 10; y < top + tall; y += 6) box("#c5b88b", x + 24, y, 4, 1);
      }
      for (const [y, color] of [[76, "#cbb57d"], [87, "#a5b5a3"], [98, "#5c9293"]]) {
        box("#405e62", 4, y + 3, 214, 6);
        box(color, 4, y, 214, 4);
        box("#d6d4ad", 5, y, 212, 1);
        for (let x = 10; x < 217; x += 26) box("#536e6c", x, y, 2, 9);
      }
      box("#4c6667", 122, 49, 7, 75);
      box("#c6c7aa", 123, 51, 2, 72);
      poly("#688989", 127, 51, 138, 42, 153, 42, 153, 49, 140, 49, 131, 57, 131, 93, 127, 93);
      box("#d7cba0", 133, 116, 80, 14);
      box("#3e6268", 140, 120, 14, 6);
      box("#3e6268", 168, 120, 14, 6);
      box("#8eaa9b", 141, 120, 11, 1);
      box("#8eaa9b", 169, 120, 11, 1);
      for (const x of [4, 210]) box("#527374", x, 111, 3, 23);
      box("#67847b", 4, 110, 210, 2);
    }), "پتروشیمی", 71, 5, 148, 23);

    const tankFarm = makeArt(210, 100, (box, poly) => {
      poly("#b9a27d", 0, 92, 33, 75, 183, 74, 210, 95, 199, 100, 0, 99);
      for (const [x, y, w, h] of [[67, 4, 67, 68], [130, 23, 73, 64], [3, 29, 81, 61]]) {
        poly("#b7bda7", x, y + 12, x + 7, y + 5, x + w - 9, y + 5, x + w, y + 12, x + w, y + h - 5, x + w - 7, y + h, x + 7, y + h, x, y + h - 5);
        box("#d9d9ba", x + 5, y + 14, w * 0.24, h - 18);
        box("#c4cbb2", x + w * 0.3, y + 14, w * 0.36, h - 17);
        box("#91a297", x + w * 0.8, y + 14, w * 0.17, h - 19);
        poly("#e2dfbd", x, y + 12, x + 9, y + 4, x + w - 10, y + 4, x + w, y + 12, x + w - 9, y + 18, x + 9, y + 18);
        box("#859c91", x + 11, y + 11, w - 23, 1);
        box("#b98e62", x + 2, y + h - 18, w - 4, 7);
        box("#d3b27e", x + 3, y + h - 18, w - 6, 1);
        box("#45666a", x + w / 2 - 7, y + 27, 14, 8);
        box("#cdd5bc", x + w / 2 - 4, y + 29, 8, 1);
        box("#4d6967", x + w - 12, y + 14, 1, h - 14);
        box("#4d6967", x + w - 7, y + 14, 1, h - 14);
        for (let yy = y + 18; yy < y + h; yy += 6) box("#829384", x + w - 11, yy, 4, 1);
      }
      box("#756b54", 8, 92, 192, 4);
      box("#d2b579", 8, 91, 192, 2);
      for (const x of [10, 59, 110, 161, 197]) box("#58706a", x, 88, 2, 10);
    });

    const pipes = makeArt(184, 69, (box, poly) => {
      poly("#b9a078", 0, 63, 20, 55, 176, 55, 184, 66, 178, 69, 0, 68);
      for (const x of [8, 49, 90, 132, 174]) {
        box("#526e6b", x, 12, 4, 51);
        box("#9fae96", x, 15, 1, 46);
        poly("#6d8073", x, 36, x + 3, 36, x + 18, 60, x + 15, 60);
      }
      for (const [y, color, shine] of [[9, "#bda46d", "#e2cb94"], [21, "#a5b6a5", "#d8d9ba"], [33, "#5d8c8d", "#95b6ab"]]) {
        box("#3e6061", 2, y + 3, 180, 8);
        box(color, 2, y, 180, 7);
        box(shine, 3, y + 1, 178, 2);
        for (let x = 18; x < 183; x += 35) box("#597875", x, y - 1, 3, 11);
      }
      box("#a79c76", 113, 0, 3, 12);
      box("#ccae73", 106, 1, 18, 2);
      box("#55716b", 108, 0, 2, 5);
      box("#55716b", 121, 0, 2, 5);
    });

    const crane = makeArt(157, 157, (box, poly) => {
      poly("#bda780", 0, 151, 28, 142, 149, 142, 157, 156, 0, 156);
      for (const x of [49, 108]) {
        poly("#3e6268", x, 151, x + 13, 47, x + 21, 47, x + 9, 151);
        poly("#99b6a7", x + 2, 147, x + 15, 49, x + 17, 49, x + 5, 147);
        box("#405f64", x - 7, 147, 24, 6);
      }
      box("#42696d", 53, 89, 72, 5);
      poly("#5b9294", 12, 3, 153, 36, 153, 48, 8, 14);
      poly("#bfd2bc", 12, 3, 154, 36, 151, 39, 11, 7);
      for (let x = 15; x < 143; x += 17) {
        const y = 4 + x * 0.235;
        poly("#365a63", x, y, x + 3, y + 1, x + 12, y + 12, x + 9, y + 11);
      }
      poly("#547d7a", 12, 4, 68, 51, 71, 51, 15, 6);
      box("#385b63", 67, 43, 54, 13);
      box("#91aca1", 68, 43, 52, 3);
      box("#a5b8a4", 88, 49, 27, 18);
      box("#294f5e", 92, 53, 20, 8);
      box("#709a9d", 93, 54, 17, 2);
      box("#3e5f65", 25, 18, 1, 89);
      box("#3e5f65", 29, 19, 1, 88);
      box("#bfaa70", 20, 106, 16, 5);
      poly("#5c7770", 21, 111, 25, 116, 30, 116, 34, 111, 31, 111, 29, 113, 26, 113, 24, 111);
      box("#d0bc85", 54, 143, 60, 3);
    });

    const containers = makeArt(156, 73, (box, poly) => {
      poly("#b29b77", 0, 68, 20, 58, 148, 59, 156, 71, 0, 72);
      for (const [x, y, tint, light] of [[5, 43, "#6e7774", "#acb19a"], [81, 39, "#47787d", "#7ca49c"], [16, 16, "#b07556", "#d4a579"], [92, 12, "#5f8e8a", "#a1bbab"]]) {
        poly("#415f61", x, y + 4, x + 12, y, x + 70, y, x + 70, y + 24, x + 60, y + 28, x, y + 28);
        box(tint, x, y + 5, 60, 23);
        box(light, x + 1, y + 5, 58, 2);
        for (let xx = x + 5; xx < x + 59; xx += 7) {
          box("#3d5a5a", xx, y + 8, 1, 18);
          box(light, xx + 1, y + 8, 1, 16);
        }
        box("#e0cba3", x + 23, y + 12, 17, 5);
        box(tint, x + 25, y + 14, 13, 1);
      }
    });

    const gate = labelScene(makeArt(230, 120, (box, poly) => {
      poly("#b9a17c", 0, 113, 34, 91, 203, 91, 230, 116, 220, 120, 0, 119);
      poly("#8d9c8d", 55, 110, 88, 78, 159, 78, 143, 113);
      for (const x of [25, 165]) {
        box("#526e6b", x, 29, 12, 81);
        box("#d3cfab", x + 2, 31, 7, 75);
        for (let y = 42; y < 105; y += 13) box("#a1946f", x + 2, y, 7, 3);
      }
      box("#3e6466", 18, 25, 170, 12);
      box("#93a995", 20, 25, 166, 2);
      for (let x = 3; x < 230; x += 7) {
        if (x > 40 && x < 163) continue;
        box("#658276", x, 66, 2, 39);
      }
      box("#607d72", 0, 69, 38, 2);
      box("#607d72", 176, 69, 54, 2);
      box("#d1c9a2", 183, 66, 41, 43);
      box("#587b79", 187, 74, 33, 13);
      box("#99b9a9", 188, 75, 29, 3);
      box("#365d64", 198, 90, 13, 19);
      box("#9ba990", 181, 62, 46, 5);
      box("#d9c997", 71, 94, 98, 3);
      for (let x = 74; x < 169; x += 13) box("#b06850", x, 94, 7, 3);
      box("#c5a972", 167, 89, 6, 20);
    }), "پایانه نفتی", 17, 0, 176, 25);

    const barrier = makeArt(53, 27, (box, poly) => {
      poly("#7f8e80", 1, 25, 5, 10, 48, 10, 52, 25);
      poly("#c3c4a4", 5, 10, 10, 3, 43, 3, 48, 10);
      box("#d5c9a4", 7, 12, 39, 7);
      for (let x = 8; x < 45; x += 13) poly("#b88d53", x, 12, x + 7, 12, x + 2, 19, x - 3, 19);
      box("#6e867e", 3, 23, 47, 2);
    });
    const salt = makeArt(34, 9, (box, poly) => {
      poly("#c9bb93", 0, 6, 9, 3, 14, 4, 22, 0, 28, 2, 34, 6, 28, 8, 7, 8);
      box("#e6dcc0", 6, 4, 8, 1);
      box("#e9e0c7", 19, 2, 9, 1);
      box("#daceac", 15, 6, 10, 1);
    });
    return { derrick, pumpjacks, flares, refinery, tankFarm, pipes, crane, containers, gate, barrier, salt,
      petroSign: billboard("پتروشیمی"), unitSign: billboard("پتروشیمی شماره ۲"),
      rigSign: billboard("دکل نفتی شماره ۴", "#806e4f"), baySign: billboard("خور موسی", "#306f76"),
      terminalSign: billboard("پایانه نفتی"), mahshahrSign: billboard("ماهشهر", "#306f76") };
  }

  function makeZagrosScenery() {
    function marker(farsi, english) {
      const art = makeArt(156, 81, (box, poly) => {
        poly("#927751", 3, 78, 40, 74, 133, 74, 155, 80, 16, 81);
        for (const x of [23, 126]) {
          box("#485e56", x, 27, 6, 51);
          box("#9a9b79", x, 30, 2, 44);
        }
        box("#263d3d", 0, 0, 156, 54);
        box("#d8c99e", 2, 2, 152, 49);
        box("#365c50", 4, 4, 148, 45);
        box("#93ab88", 11, 29, 134, 1);
      });
      labelScene(art, farsi, 7, 5, 142, 19);
      const context = art.getContext("2d");
      context.direction = "ltr";
      context.font = "bold 12px monospace";
      context.fillStyle = "#f4e3b4";
      context.fillText(english, 78, 40, 135);
      return art;
    }

    const derrick = makeArt(92, 161, (box, poly) => {
      poly("#a38759", 0, 156, 19, 146, 78, 146, 92, 155, 86, 161, 8, 161);
      box("#504b45", 5, 144, 82, 10);
      box("#ccb588", 6, 143, 80, 3);
      const legs = (y) => [29 - (y - 10) * 0.13, 44 + (y - 10) * 0.16];
      for (let y = 16; y < 141; y += 14) {
        const [left, right] = legs(y);
        const [lowerLeft, lowerRight] = legs(y + 14);
        const brace = Math.floor(y / 14) % 3 === 1 ? "#ae663f" : "#6e7771";
        box("#605d55", left, y, right - left, 2);
        poly(brace, left, y, left + 2, y, lowerRight, y + 14, lowerRight - 2, y + 14);
        poly(brace, right - 2, y, right, y, lowerLeft + 2, y + 14, lowerLeft, y + 14);
      }
      poly("#5b5550", 11, 145, 28, 9, 33, 9, 16, 145);
      poly("#704f43", 63, 145, 42, 9, 47, 9, 69, 145);
      for (const y of [12, 49, 87, 124]) {
        const [left, right] = legs(y);
        poly("#c47e50", left - 0.5, y, left + 2, y, left + 0.5, y + 10, left - 2, y + 10);
        poly("#ce8350", right, y, right + 3, y, right + 4.5, y + 10, right + 1.5, y + 10);
      }
      box("#393d39", 24, 6, 25, 4);
      box("#d2b380", 24, 5, 25, 2);
      box("#524845", 32, 1, 8, 4);
      box("#e9834b", 35, 0, 2, 2);
      box("#474640", 36, 10, 1, 119);
      box("#5e6459", 26, 82, 23, 4);
      box("#b47e54", 27, 82, 21, 1);
      box("#77604e", 10, 133, 17, 11);
      box("#c2a171", 10, 132, 17, 3);
      box("#a59973", 65, 123, 24, 21);
      box("#ded0a0", 63, 121, 27, 3);
      box("#4c6660", 69, 127, 15, 5);
      box("#859b79", 70, 127, 13, 1);
      box("#6c6d55", 76, 136, 8, 8);
    });

    const oak = makeArt(48, 42, (box, poly) => {
      box("#9d885e", 8, 40, 35, 2);
      poly("#695442", 20, 40, 23, 22, 16, 16, 19, 15, 25, 23, 30, 14, 33, 15, 28, 28, 25, 41);
      poly("#525e46", 2, 21, 8, 13, 13, 10, 18, 3, 24, 4, 29, 0, 36, 4, 38, 9, 45, 12, 48, 21, 42, 27, 34, 26, 31, 31, 21, 29, 14, 32, 7, 27, 0, 25);
      poly("#758054", 4, 20, 11, 13, 15, 12, 19, 6, 25, 6, 29, 3, 36, 6, 37, 11, 29, 12, 24, 16, 16, 15, 11, 20);
      poly("#8c8957", 25, 11, 31, 7, 37, 8, 37, 13, 43, 15, 46, 20, 39, 23, 34, 20, 26, 22, 21, 19);
      poly("#626f48", 3, 23, 14, 22, 20, 17, 28, 20, 24, 26, 16, 28, 6, 27);
    });

    const limestone = makeArt(114, 55, (box, poly) => {
      poly("#947854", 0, 53, 10, 39, 24, 34, 33, 18, 46, 16, 61, 4, 78, 0, 94, 16, 102, 33, 114, 49, 108, 55, 0, 55);
      poly("#cfac7d", 3, 49, 14, 38, 27, 34, 34, 20, 49, 18, 62, 6, 78, 2, 93, 18, 104, 39, 79, 27, 53, 39, 30, 43, 17, 52);
      poly("#b79068", 20, 51, 38, 40, 61, 32, 80, 24, 94, 31, 108, 43, 105, 50, 90, 37, 79, 35, 54, 44, 35, 47, 29, 53);
      poly("#e0c397", 16, 42, 34, 29, 52, 26, 68, 16, 90, 17, 94, 23, 68, 20, 51, 30, 30, 35, 24, 42);
      box("#746849", 28, 51, 9, 2);
      box("#8f8456", 82, 46, 14, 2);
    });

    return {
      derrick, oak, limestone,
      gachsaran: marker("\u06af\u0686\u0633\u0627\u0631\u0627\u0646", "GACHSARAN"),
      bridge: marker("\u067e\u0644 \u0645\u0627\u0631\u0648\u0646", "MAROUN BRIDGE"),
      hydro: marker("\u0633\u062f \u0645\u0627\u0631\u0648\u0646", "MAROUN DAM")
    };
  }

  const entrance = labelScene(makeArt(174, 87, (box, poly) => {
    poly("#ac8e68", 0, 81, 31, 64, 158, 66, 174, 77, 165, 86, 0, 86);
    poly("#806752", 12, 77, 43, 69, 173, 75, 171, 82, 26, 85);
    poly("#7a766b", 32, 77, 59, 57, 123, 57, 107, 81);
    poly("#a49983", 41, 77, 63, 59, 112, 59, 96, 79);
    for (const [left, right] of [[0, 21], [112, 173]]) {
      box("#5e645e", left, 42, right - left, 2);
      box("#6f7369", left, 61, right - left, 2);
      for (let x = left; x < right; x += 5) box("#6a6e63", x, 39, 2, 34);
    }
    for (const x of [13, 105]) {
      box("#776e5c", x, 28, 12, 51);
      box("#c7b18b", x, 28, 8, 50);
      for (let y = 33; y < 78; y += 6) box("#ae9878", x, y, 8, 1);
      box("#566260", x - 2, 27, 16, 3);
    }
    box("#454f52", 11, 24, 108, 6);
    box("#92a29a", 11, 24, 108, 1);
    box("#3d514e", 17, 16, 95, 10);
    poly("#756d61", 124, 54, 140, 45, 165, 45, 173, 50, 173, 73, 163, 81, 124, 81);
    box("#c0ab85", 124, 53, 38, 27);
    box("#394d54", 128, 57, 29, 12);
    box("#6a8b8b", 129, 58, 26, 3);
    box("#c1ab84", 141, 57, 2, 12);
    box("#64726a", 149, 70, 8, 10);
    poly("#555f5d", 121, 51, 135, 44, 170, 44, 174, 48, 162, 54, 121, 54);
    box("#9eab9d", 122, 50, 40, 2);
    box("#6f6251", 98, 68, 6, 12);
    box("#e7d3a2", 53, 67, 50, 3);
    for (let x = 56; x < 97; x += 9) box("#a34d3d", x, 67, 4, 3);
  }), "فولاد خوزستان", 6, 0, 120, 21);

  const slabYard = labelScene(makeArt(192, 106, (box, poly) => {
    poly("#a1815d", 0, 101, 29, 81, 174, 78, 192, 97, 185, 105, 0, 105);
    poly("#7a6556", 13, 99, 52, 89, 176, 88, 187, 100, 54, 105);
    for (const x of [12, 169]) {
      box("#5e5547", x, 21, 12, 78);
      box("#8f713f", x, 21, 8, 75);
      box("#ac8b4e", x, 23, 3, 69);
      box("#4f4e46", x - 4, 95, 21, 5);
    }
    box("#4d514d", 5, 12, 178, 15);
    box("#b69a62", 5, 12, 178, 3);
    box("#a0814a", 5, 24, 178, 2);
    for (let x = 8; x < 171; x += 15) {
      poly("#987b4e", x, 15, x + 4, 15, x + 15, 24, x + 11, 24);
    }
    box("#5d6460", 109, 6, 21, 10);
    box("#adb8a8", 109, 6, 21, 2);
    box("#b89955", 113, 24, 14, 8);
    box("#4d524d", 117, 32, 6, 5);
    box("#3f4849", 119, 36, 2, 10);
    poly("#515751", 120, 44, 95, 59, 98, 59, 121, 46, 143, 59, 146, 59);
    poly("#858f8b", 89, 60, 103, 55, 152, 55, 140, 60);
    poly("#354149", 140, 60, 152, 55, 152, 61, 140, 66);
    box("#56626b", 89, 60, 51, 6);
    box("#bac0b5", 89, 60, 51, 1);
    box("#8a7153", 40, 97, 99, 1);
  }), "استیل خوزستان", 15, 25, 96, 15);
  slabYard.getContext("2d").drawImage(slabStack, 29, 64, 70, 32);
  slabYard.getContext("2d").drawImage(coil, 101, 69, 48, 37);
  slabYard.getContext("2d").drawImage(coil, 143, 75, 38, 30);

  const zamzamWorks = labelScene(makeArt(179, 118, (box, poly) => {
    poly("#a28463", 0, 112, 30, 94, 153, 94, 179, 106, 170, 117, 0, 117);
    poly("#846c56", 11, 112, 46, 101, 174, 105, 174, 113, 54, 116);
    for (const x of [8, 40, 72, 104, 162]) {
      box("#5f625e", x, 63, 4, 46);
      box("#a49d83", x, 63, 1, 45);
      poly("#74756b", x, 74, x + 3, 74, x + 23, 102, x + 19, 102);
    }
    for (const [y, color] of [[58, "#818f8a"], [67, "#a89a7b"], [77, "#667a7b"]]) {
      box("#444f4e", 8, y, 151, 7);
      box(color, 8, y, 151, 4);
      for (let x = 21; x < 157; x += 22) box("#515b56", x, y, 2, 7);
    }
    box("#495755", 40, 50, 3, 10);
    box("#495755", 72, 50, 3, 10);
    box("#504e48", 116, 35, 18, 68);
    box("#798982", 117, 35, 11, 68);
    box("#b2b4a1", 118, 36, 2, 65);
    poly("#546462", 113, 11, 119, 6, 146, 6, 157, 13, 157, 58, 143, 67, 116, 60);
    poly("#97a197", 113, 13, 122, 7, 150, 7, 157, 13, 145, 17, 121, 17);
    box("#7e8980", 116, 18, 26, 38);
    box("#b1b5a2", 118, 19, 5, 36);
    box("#586365", 144, 18, 12, 36);
    box("#4f5956", 112, 23, 47, 4);
    box("#424b4c", 135, 2, 21, 7);
    box("#98a198", 135, 2, 20, 2);
    poly("#4e605f", 157, 36, 174, 44, 178, 58, 178, 88, 166, 88, 166, 62, 163, 53, 157, 50);
    poly("#92a098", 157, 36, 173, 44, 177, 57, 173, 60, 167, 49, 157, 44);
    poly("#626f6f", 116, 43, 100, 52, 91, 73, 84, 74, 84, 65, 98, 45, 115, 36);
    box("#9f8c64", 122, 102, 27, 3);
    for (let y = 61; y < 109; y += 5) box("#a49b7d", 142, y, 8, 1);
    box("#555b57", 142, 59, 1, 49);
    box("#555b57", 149, 59, 1, 49);
  }), "زمزم ۳", 20, 26, 74, 22);

  const maintenanceShop = labelScene(makeArt(228, 108, (box, poly) => {
    poly("#a18364", 0, 101, 48, 83, 208, 83, 228, 100, 223, 107, 0, 107);
    poly("#806b57", 10, 102, 58, 92, 207, 87, 227, 102, 191, 107, 23, 107);
    poly("#cbc0a4", 12, 34, 41, 18, 194, 18, 218, 27, 218, 88, 199, 98, 12, 98);
    poly("#897e6b", 198, 29, 218, 27, 218, 88, 198, 98);
    poly("#687473", 5, 32, 39, 16, 192, 16, 223, 26, 199, 38, 5, 38);
    poly("#a1a99c", 6, 31, 40, 16, 193, 16, 222, 26, 197, 33, 6, 33);
    box("#626761", 12, 65, 186, 4);
    for (const x of [23, 83, 143]) {
      box("#585d59", x, 65, 43, 33);
      box("#82908d", x + 3, 68, 37, 27);
      for (let y = 71; y < 96; y += 4) {
        box("#5d706f", x + 3, y, 37, 1);
        box("#a4aca0", x + 3, y + 1, 37, 1);
      }
      box("#414e50", x + 17, 91, 9, 2);
      box("#b7955f", x - 3, 83, 2, 15);
      box("#b7955f", x + 44, 83, 2, 15);
    }
    box("#8b8c81", 59, 97, 101, 3);
    box("#485452", 3, 96, 16, 7);
    box("#a1704d", 4, 90, 14, 8);
    box("#d8ad77", 4, 90, 14, 2);
    box("#674939", 4, 94, 14, 1);
    box("#525c59", 175, 95, 41, 5);
    box("#997443", 183, 85, 23, 10);
    box("#ccac71", 183, 85, 23, 2);
    box("#695e4a", 202, 76, 11, 13);
    box("#7c9b95", 204, 78, 7, 5);
    box("#514b3d", 211, 72, 3, 26);
    box("#3c423d", 215, 98, 12, 2);
  }), "نگهداری و تعمیرات فولادسازی", 11, 36, 186, 19);

  const meltShop = labelScene(makeArt(167, 91, (box, poly) => {
    poly("#aa8c68", 0, 86, 36, 76, 161, 75, 167, 85, 160, 90, 0, 90);
    poly("#8b7059", 14, 86, 47, 81, 165, 83, 163, 89, 42, 91);
    for (const [x, y] of [[120, 3], [137, 11], [151, 7]]) {
      box("#7a7467", x, y, 8, 64 - y);
      box("#b3a68e", x + 1, y + 3, 3, 60 - y);
      box("#5e6158", x - 2, y, 12, 4);
      box("#927461", x, y + 10, 8, 4);
    }
    box("#9c806d", 5, 38, 105, 47);
    poly("#806e61", 109, 38, 157, 45, 157, 74, 110, 85);
    poly("#66716c", 0, 38, 14, 21, 103, 21, 123, 32, 158, 42, 157, 47, 111, 40, 0, 41);
    poly("#a4a493", 3, 37, 15, 21, 100, 21, 117, 31, 104, 37);
    for (const x of [15, 37, 59, 81]) {
      box("#485654", x, 67, 14, 11);
      box("#80948a", x + 1, 68, 12, 2);
    }
    box("#a89171", 3, 82, 104, 4);
    box("#6f7a73", 109, 55, 48, 4);
    box("#575a52", 113, 54, 3, 23);
    box("#575a52", 146, 54, 3, 19);
  }), "فولادسازی", 12, 38, 91, 22);

  function makeHazardSign(type) {
    return makeArt(38, 65, (box, poly) => {
      box("#a68a67", 15, 63, 8, 2);
      box("#78654e", 17, 23, 4, 42);
      box("#a89877", 17, 24, 1, 39);
      poly("#573c34", 19, 0, 38, 32, 0, 32);
      poly("#ae5740", 19, 2, 36, 31, 2, 31);
      poly("#f4d18e", 19, 6, 31, 28, 7, 28);
      if (type === "slag") {
        poly("#624e40", 11, 26, 14, 21, 19, 22, 21, 26);
        poly("#624e40", 20, 26, 23, 20, 27, 23, 28, 26);
        poly("#624e40", 16, 16, 18, 13, 21, 16, 20, 19, 17, 19);
      } else {
        poly("#624e40", 10, 25, 14, 19, 17, 19, 19, 23, 22, 18, 25, 18, 29, 25,
          26, 25, 23, 21, 21, 26, 17, 26, 15, 22, 13, 25);
      }
    });
  }

  const exitGantry = makeArt(114, 38, (box, poly) => {
    box("#a38b69", 0, 35, 7, 3);
    box("#a38b69", 107, 35, 7, 3);
    box("#595b58", 3, 3, 4, 33);
    box("#595b58", 107, 3, 4, 33);
    box("#aa9c81", 3, 4, 1, 30);
    box("#aa9c81", 107, 4, 1, 30);
    box("#555a55", 3, 2, 108, 6);
    box("#a89a7e", 3, 2, 108, 1);
    for (let x = 5; x < 107; x += 7) {
      poly("#aaa184", x, 3, x + 2, 3, x + 7, 7, x + 5, 7);
    }
    box("#283e43", 43, 0, 27, 13);
    box("#466e68", 44, 1, 25, 11);
    box("#a6b492", 45, 2, 23, 1);
    box("#e4d7a7", 59, 4, 6, 6);
    box("#466e68", 59, 5, 4, 4);
    poly("#e4d7a7", 48, 6, 53, 6, 53, 4, 58, 7, 53, 10, 53, 8, 48, 8);
  });

  const roadside = [];
  const poles = [];
  const terminal = coastal ? makeTerminalScenery() : null;
  const bridge = zagros ? config.bridge : null;
  const marounDam = bridge ? config.landmarks?.find(({ type }) => type === "dam") : null;
  function place(art, x, z, meters, smooth = false) {
    if (config.junction && Math.abs(z - config.junction.z) < config.junction.length / 2 + 1.5 &&
        (art === terminal?.salt || art === stone || art === scrub || art === gravel)) return;
    roadside.push({ art, x, z, meters, smooth });
  }
  function placeAnimated(frames, x, z, meters, rate) {
    roadside.push({ art: frames[0], frames, x, z, meters, rate });
  }

  const hazardSigns = { slag: makeHazardSign("slag"), repair: makeHazardSign("repair") };
  if (zagros) {
    const scenery = makeZagrosScenery();
    place(scenery.gachsaran, 16, 110, 17, true);
    place(scenery.derrick, -33, 225, 21);
    place(scenery.derrick, -50, 283, 17);
    place(scenery.limestone, 45, 277, 67);
    if (bridge) {
      place(scenery.bridge, -13, bridge.z - bridge.length / 2 - 62, 15, true);
    }
    for (const { type, z } of config.landmarks ?? []) {
      if (type === "dam") {
        place(scenery.hydro, -14, z - 11, 17, true);
      }
      if (type === "derrick") {
        const side = z > 2200 ? -1 : 1;
        place(scenery.derrick, side * 29, z, 22);
        place(scenery.derrick, side * 49, z + 66, 19);
        place(scenery.derrick, side * 69, z + 112, 16);
      }
    }
    for (let z = 398, index = 0; z < length; z += 230, index++) {
      if (bridge && Math.abs(z - bridge.z) < bridge.length / 2 + 160) continue;
      const side = index % 2 ? -1 : 1;
      place(scenery.oak, side * 15, z, 7.3);
      place(scenery.oak, -side * 24, z + 44, 9.5);
      place(scenery.oak, side * 30, z + 107, 6);
      if (index % 2 === 0) place(scenery.limestone, side * 51, z + 143, 63);
      if (z > 3000 && index % 4 === 1) place(scenery.derrick, -side * 47, z + 159, 20);
    }
    place(exitGantry, 0, engagementDeadline, 18.2);
    for (const { type, x, z, length: span } of config.hazards) {
      place(hazardSigns[type] ?? hazardSigns.repair, Math.sign(x) * 9.5, z - span / 2 - 67, 2.6);
    }
  } else if (!coastal) {
  place(entrance, 22, 222, 29, true);
  place(tank, 45, 277, 11);
  place(tank, 54, 300, 10);
  place(slabYard, 24, 810, 31, true);
  place(slabStack, 18, 852, 10.8);
  place(coil, 31, 881, 8.2);
  place(gantry, 40, 1270, 28);
  place(shed, 49, 1358, 28);
  place(zamzamWorks, -24, 1620, 32, true);
  place(tank, -43, 1693, 10);
  place(maintenanceShop, -24.5, 2020, 35, true);
  place(shed, -32, 2890, 30);
  place(meltShop, 24, 3060, 30, true);
  place(exitGantry, 0, engagementDeadline, 18.2);
  place(shed, -33, 3436, 24);
  place(gantry, 40, 3635, 31);
  place(slabStack, 18, 3764, 10);
  place(slabStack, 26, 3801, 13);
  place(tank, -28, 4050, 11);
  place(tank, -43, 4090, 13);
  place(shed, 31, 4330, 28);
  place(gantry, -38, 4640, 29);
  place(datePalm, -15, 198, 6.8);
  place(datePalm, -21, 219, 5.7);
  place(datePalm, 16, 570, 6.3);
  place(datePalm, -19, 970, 7.1);
  place(datePalm, 19, 1493, 6.5);
  place(datePalm, 24, 1510, 5.8);
  place(datePalm, 16, 2048, 6.4);
  place(datePalm, -17, 3140, 6.9);
  place(datePalm, 21, 3720, 6.1);
  for (const { type, x, z, length: span } of config.hazards) {
    const side = Math.sign(x);
    place(hazardSigns[type], side * 9.5, z - span / 2 - 88, 2.6);
    place(hazardSigns[type], side * 9.5, z - span / 2 - 32, 2.2);
  }
  place(slabStack, 17, 1320, 10.8);
  place(slabStack, 27, 1337, 11.4);
  for (let z = 37; z < length; z += 138) {
    place(dryPole, poleX, z, poleMeters);
    poles.push(z);
  }
  for (let z = 2360; z < 2780; z += 38) place(chevron, 9.5, z, 1.9);
  } else {
    const landmarkZ = (type, fallback) => config.landmarks?.find((landmark) => landmark.type === type)?.z ?? fallback;
    place(terminal.derrick, 31, 145, 20);
    placeAnimated(terminal.flares, -37, 118, 9, 7);
    placeAnimated(terminal.pumpjacks, -25, 96, 22, 2);
    place(terminal.pipes, 29, 100, 31);
    place(terminal.tankFarm, 51, 230, 34);
    place(terminal.mahshahrSign, -19, 170, 23, true);
    place(terminal.gate, 26, landmarkZ("gate", 430), 36, true);
    place(terminal.tankFarm, 51, 470, 31);
    place(terminal.petroSign, 19, 665, 23, true);
    place(terminal.pipes, 27, 820, 34);
    place(terminal.refinery, 31, landmarkZ("refinery", 1120), 43, true);
    placeAnimated(terminal.flares, 54, 1180, 10, 7);
    placeAnimated(terminal.flares, 66, 1220, 8, 8);
    place(terminal.unitSign, -20, 1420, 24, true);
    place(terminal.refinery, -35, 1550, 43, true);
    place(terminal.pipes, -29, 1660, 34);
    place(terminal.rigSign, 19, 1780, 23, true);
    place(terminal.derrick, 28, landmarkZ("derrick", 1900), 18);
    place(terminal.derrick, 48, 1960, 16);
    placeAnimated(terminal.pumpjacks, 25, 2110, 20, 2);
    placeAnimated(terminal.pumpjacks, 43, 2160, 18, 2);
    place(terminal.baySign, -19, 2380, 23, true);
    place(terminal.tankFarm, 30, landmarkZ("tank", 2730), 39);
    place(terminal.pipes, 24, 2880, 31);
    place(terminal.terminalSign, 19, 3020, 23, true);
    place(terminal.crane, -38, landmarkZ("quay", 3250), 31);
    place(terminal.containers, 25, 3310, 29);
    place(terminal.crane, -53, 3400, 28);
    place(terminal.gate, 28, 3535, 37, true);
    place(exitGantry, 0, engagementDeadline, 18.2);
    // The coastal road continues through new compounds throughout the boss encounter.
    for (let z = 3850, index = 0; z < length; z += 740, index++) {
      const side = index % 2 ? -1 : 1;
      place(terminal.tankFarm, side * 33, z, 38);
      place(terminal.derrick, -side * 27, z + 180, 17);
      placeAnimated(terminal.pumpjacks, -side * 35, z + 310, 21, 2);
      place(terminal.refinery, side * 36, z + 480, 44, true);
      placeAnimated(terminal.flares, side * 55, z + 520, 9, 7);
      place(terminal.pipes, side * 26, z + 610, 30);
      if (index % 2 === 0) place(terminal.crane, -46, z + 670, 30);
    }
    for (let z = 145; z < length; z += 238) {
      if (z > 2350 && z < 3700 || z > 5250) place(terminal.barrier, -10.5, z, 4.8);
      if (Math.floor(z / 238) % 3 === 0) place(terminal.containers, 32, z + 74, 22);
    }
    for (let z = 820; z < 1350; z += 53) place(chevron, -9.5, z, 1.9);
    for (let z = 2430; z < 2790; z += 53) place(chevron, 9.5, z, 1.9);
    for (const { type, x, z, length: span } of config.hazards) {
      place(hazardSigns[type] ?? hazardSigns.repair, Math.sign(x) * 9.5, z - span / 2 - 60, 2.6);
    }
  }

  if (config.ramp) {
    const jumpSign = makeArt(38, 67, (box, poly) => {
      box("#ae9c73", 14, 64, 10, 3);
      box("#5a7470", 17, 26, 4, 39);
      box("#bac3a4", 17, 29, 1, 33);
      poly("#3d5d61", 19, 0, 38, 19, 19, 38, 0, 19);
      poly("#e9c477", 19, 3, 35, 19, 19, 35, 3, 19);
      poly("#3d5960", 8, 25, 16, 25, 26, 19, 30, 19, 30, 28, 8, 28);
      poly("#355761", 11, 19, 13, 14, 21, 12, 24, 15, 25, 19);
      box("#f0d998", 14, 14, 6, 2);
      box("#2b4650", 12, 19, 3, 3);
      box("#2b4650", 21, 17, 3, 3);
      box("#355761", 24, 9, 6, 2);
      poly("#355761", 30, 8, 33, 12, 27, 13);
    });
    const start = config.ramp.z - config.ramp.length / 2;
    const side = Math.sign(config.ramp.x) || 1;
    place(jumpSign, side * 10, start - 75, 3.3);
    place(jumpSign, side * 9.5, start - 29, 2.7);
  }

  let seed = 91;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let z = 8; z < length + 40; z += 9) {
    if (bridge && Math.abs(z + 4 - bridge.z) < bridge.length / 2 + 12) continue;
    for (const side of [-1, 1]) {
      const x = side * (roadHalfWidth + 1.8 + random() * 20);
      const art = coastal ? (random() < 0.83 ? terminal.salt : stone) : random() < 0.62 ? scrub : stone;
      place(art, x, z + random() * 6, 0.8 + random() * 1.5);
      place(coastal ? terminal.salt : gravel, side * (roadHalfWidth + 2.4 + random() * 12), z + random() * 8, 1.2 + random() * 3);
    }
  }

  function terminalSky(context, heading, x, elapsed, distance) {
    const drift = -heading * 43 - x * 0.3;
    rectangle(context, "#7dabb0", 0, 0, width, height);
    rectangle(context, "#97bbba", 0, 28, width, 18);
    rectangle(context, "#b3c9bc", 0, 46, width, 17);
    rectangle(context, "#d1cfb1", 0, 63, width, 14);
    rectangle(context, "#e4d6b3", 0, 77, width, 11);
    const sun = Math.round(68 + drift * 0.23);
    polygon(context, "#e8d6a5", sun - 10, 36, sun + 9, 36, sun + 15, 42, sun + 15, 53, sun + 9, 59, sun - 10, 59, sun - 16, 53, sun - 16, 42);
    polygon(context, "#fae8b5", sun - 7, 39, sun + 6, 39, sun + 12, 45, sun + 12, 51, sun + 6, 56, sun - 7, 56, sun - 12, 51, sun - 12, 45);
    rectangle(context, "#ddcfb1", sun - 25, 49, 57, 1);
    rectangle(context, "#d8ceb3", 202 + drift * 0.35, 57, 63, 1);
    rectangle(context, "#c5c6ae", 218 + drift * 0.3, 60, 46, 1);
    // Khor Musa is a broad, flat tidal inlet: keep the sea open between low industrial silhouettes.
    rectangle(context, "#83b1a9", 0, 86, width, 3);
    rectangle(context, "#4d9094", 0, 89, width, 8);
    rectangle(context, "#659e9a", 0, 97, width, 8);
    rectangle(context, "#b2c5aa", 0, 86, width, 1);
    for (let i = 0; i < 13; i++) {
      const ripple = ((i * 43 + drift * 0.15 - distance * 0.006) % 345 + 345) % 345 - 20;
      rectangle(context, i % 2 ? "#9abab0" : "#80ada5", ripple, 91 + i % 4 * 3, 7 + i % 4 * 5, 1);
    }
    const port = Math.round(231 + drift * 0.6);
    rectangle(context, "#6e8d89", port, 85, 95, 4);
    for (const [offset, tall] of [[5, 17], [30, 23], [66, 14]]) {
      rectangle(context, "#608789", port + offset, 85 - tall, 2, tall);
      polygon(context, "#608789", port + offset - 10, 76 - tall, port + offset + 26, 82 - tall,
        port + offset + 26, 84 - tall, port + offset - 10, 78 - tall);
      rectangle(context, "#608789", port + offset + 21, 83 - tall, 1, 11);
    }
    const vessel = Math.round(135 + drift * 0.22 + Math.sin(elapsed * 0.02) * 2);
    polygon(context, "#5c8386", vessel, 93, vessel + 43, 93, vessel + 37, 97, vessel + 6, 97);
    rectangle(context, "#829e92", vessel + 6, 89, 11, 4);
    rectangle(context, "#d3cba4", vessel + 8, 87, 7, 3);
    rectangle(context, "#5c8386", vessel + 11, 81, 1, 6);
    rectangle(context, "#a29276", 0, 99, 86, 5);
    polygon(context, "#c4b38d", 0, 97, 37, 97, 58, 99, 76, 100, 91, 104, 0, 104);
    const works = Math.round(-8 + drift * 0.5);
    for (const [offset, tall] of [[8, 19], [27, 12], [50, 25], [68, 16]]) {
      rectangle(context, "#8c9e8e", works + offset, 99 - tall, 5, tall);
      rectangle(context, "#b1b69b", works + offset, 99 - tall, 2, tall);
      rectangle(context, "#7d9389", works + offset - 3, 98 - tall, 11, 2);
    }
    rectangle(context, "#899c8e", works, 92, 83, 9);
    rectangle(context, "#c0c5a6", works + 4, 91, 22, 2);
    const flare = works + 51;
    polygon(context, "#e4a35e", flare, 73, flare - 2, 68, flare + Math.sin(elapsed * 6), 63, flare + 4, 69, flare + 3, 73);
    rectangle(context, "#c6b68f", 0, horizon, width, height - horizon);
  }

  function zagrosSky(context, heading, x) {
    const drift = -heading * 50 - x * 0.4;
    rectangle(context, "#65979c", 0, 0, width, height);
    rectangle(context, "#75a3a2", 0, 24, width, 16);
    rectangle(context, "#8bb1a5", 0, 40, width, 17);
    rectangle(context, "#a9b9a2", 0, 57, width, 20);
    rectangle(context, "#c6c3a3", 0, 77, width, 20);
    rectangle(context, "#d4c8a9", 0, 97, width, 10);

    const sun = 227 + drift * 0.23;
    polygon(context, "#f5dfa4", sun - 9, 15, sun + 9, 15, sun + 14, 20, sun + 14, 31,
      sun + 9, 36, sun - 9, 36, sun - 14, 31, sun - 14, 20);
    rectangle(context, "#99b4a5", 182 + drift * 0.24, 31, 65, 1);
    rectangle(context, "#b2baa3", 210 + drift * 0.28, 38, 51, 1);
    rectangle(context, "#a5b4a5", 33 + drift * 0.29, 27, 46, 1);
    rectangle(context, "#a1b5a6", 53 + drift * 0.24, 29, 69, 1);

    function ridge(color, parallax, ...points) {
      polygon(context, color, ...points.map((value, i) => i % 2 ? value : value + drift * parallax));
    }

    ridge("#83958e", 0.43, -180, 104, -180, 66, -53, 65, -16, 48, 19, 52, 48, 42,
      64, 42, 94, 58, 112, 60, 137, 71, 173, 67, 220, 57, 245, 60, 278, 42, 300, 39,
      332, 47, 364, 59, 400, 55, 500, 60, 500, 104);
    ridge("#a6a891", 0.43, -17, 61, 19, 52, 48, 42, 64, 42, 100, 63, 64, 55, 47, 47, 19, 61);
    ridge("#adb092", 0.43, 230, 64, 278, 42, 300, 39, 332, 47, 355, 56, 305, 46, 284, 47, 259, 57);

    ridge("#827e68", 0.72, -220, 105, -220, 80, -118, 71, -88, 59, -35, 63, -7, 45, 37, 46, 60, 56,
      71, 66, 104, 69, 124, 81, 148, 87, 190, 96, 235, 84, 267, 66, 281, 63, 311, 54, 335, 57,
      367, 71, 403, 66, 532, 77, 532, 106);
    ridge("#af9b77", 0.72, -105, 78, -74, 64, -35, 63, -7, 45, 23, 47, 39, 47, 60, 56,
      67, 62, 33, 54, 0, 54, -28, 73, -55, 76, -87, 88);
    ridge("#c1ab82", 0.72, -92, 82, -58, 74, -29, 69, -1, 50, 37, 50, 60, 58, 64, 62,
      33, 54, 1, 54, -25, 73, -54, 79, -88, 85);
    ridge("#9d8b6e", 0.72, -72, 91, -26, 82, 6, 62, 35, 61, 79, 70, 105, 73, 123, 81,
      100, 77, 73, 76, 35, 67, 7, 68, -14, 83, -51, 90);
    ridge("#b49e77", 0.72, 201, 95, 235, 84, 267, 66, 281, 63, 311, 54, 335, 57, 364, 69, 337, 66,
      314, 62, 279, 72, 266, 73, 242, 89);
    ridge("#c4ad83", 0.72, 238, 85, 268, 68, 283, 66, 312, 57, 332, 60, 354, 66, 326, 63,
      312, 61, 281, 71, 268, 72, 247, 85);
    ridge("#9e8d70", 0.72, 222, 97, 257, 85, 279, 78, 312, 68, 333, 69, 359, 80, 391, 81,
      359, 84, 333, 75, 314, 74, 281, 84, 260, 89, 234, 98);

    ridge("#707353", 1, -190, 107, -190, 88, -71, 89, -35, 77, -10, 78, 27, 83, 53, 91,
      74, 92, 113, 100, 145, 101, 190, 103, 226, 99, 266, 88, 289, 85, 322, 92, 352, 88, 388, 78,
      430, 81, 510, 86, 510, 106);
    ridge("#92906a", 1, -138, 98, -65, 89, -32, 80, -8, 81, 22, 86, 57, 95, 79, 97, 50, 97,
      19, 91, -10, 88, -41, 90, -66, 95);
    ridge("#a0936b", 1, 226, 100, 267, 91, 289, 87, 324, 95, 352, 90, 385, 82, 410, 82, 462, 87,
      415, 87, 386, 87, 353, 95, 323, 100, 288, 94, 267, 96);
    rectangle(context, "#b69a72", 0, horizon, width, height - horizon);
  }

  function sky(context, heading, x, elapsed, distance) {
    if (coastal) {
      terminalSky(context, heading, x, elapsed, distance);
      return;
    }
    if (zagros) {
      zagrosSky(context, heading, x);
      return;
    }
    const drift = Math.round(-heading * 65 - x * 0.42);
    rectangle(context, "#789ca0", 0, 0, width, height);
    rectangle(context, "#8ba6a2", 0, 30, width, 16);
    rectangle(context, "#a5afa1", 0, 46, width, 15);
    rectangle(context, "#bfb9a0", 0, 61, width, 14);
    rectangle(context, "#d6c19b", 0, 75, width, 14);
    rectangle(context, "#e8c89a", 0, 89, width, 16);

    const sun = Math.round(252 + drift * 0.34);
    polygon(context, "#dfc99e", sun - 10, 40, sun + 9, 40, sun + 17, 47, sun + 17, 59, sun + 9, 66, sun - 10, 66, sun - 18, 59, sun - 18, 47);
    polygon(context, "#f7dab0", sun - 6, 43, sun + 6, 43, sun + 13, 49, sun + 13, 57, sun + 6, 63, sun - 6, 63, sun - 13, 57, sun - 13, 49);
    rectangle(context, "#e9d1a7", sun - 30, 55, 62, 1);
    rectangle(context, "#e2cb9f", sun - 22, 61, 58, 1);
    rectangle(context, "#c2b9a2", 27 + drift / 2, 58, 43, 1);
    rectangle(context, "#cabfa6", 58 + drift / 2, 61, 44, 1);
    rectangle(context, "#dbc4a2", 193 + drift / 2, 72, 46, 1);
    rectangle(context, "#dbc4a2", 220 + drift / 2, 74, 30, 1);

    const mountain = -35 + drift;
    polygon(context, "#ac9c90", -150, 104, -150, 88, mountain, 82, mountain + 31, 84, mountain + 52, 73,
      mountain + 68, 72, mountain + 101, 82, mountain + 121, 82, mountain + 156, 95, mountain + 191, 91,
      mountain + 224, 97, mountain + 280, 87, mountain + 312, 84, mountain + 344, 91, mountain + 364, 87,
      mountain + 397, 95, 490, 88, 490, 104);
    polygon(context, "#b5a090", -140, 104, -140, 95, mountain + 36, 90, mountain + 69, 94, mountain + 99, 87,
      mountain + 122, 91, mountain + 157, 97, mountain + 217, 96, mountain + 249, 100, mountain + 290, 94,
      mountain + 320, 91, mountain + 363, 98, 490, 96, 490, 104);

    const mill = Math.round(203 + drift * 1.3);
    rectangle(context, "#96867a", mill, 97, 99, 8);
    polygon(context, "#9e8d7e", mill + 2, 97, mill + 9, 92, mill + 17, 96, mill + 24, 91,
      mill + 33, 96, mill + 41, 91, mill + 50, 96, mill + 50, 104, mill + 2, 104);
    rectangle(context, "#887d73", mill + 52, 89, 24, 15);
    rectangle(context, "#a69683", mill + 54, 90, 2, 12);
    rectangle(context, "#8a7c73", mill + 63, 72, 5, 24);
    rectangle(context, "#8a7c73", mill + 71, 79, 4, 20);
    rectangle(context, "#9d8b7b", mill + 62, 72, 7, 2);
    rectangle(context, "#9d8b7b", mill + 70, 79, 6, 2);
    rectangle(context, "#938579", mill + 81, 92, 15, 11);
    rectangle(context, "#b09a83", mill + 82, 92, 12, 2);
    rectangle(context, "#bdb09b", mill + 67 + Math.sin(elapsed * 0.55) * 2, 69, 10, 2);
    rectangle(context, "#c4b39b", mill + 75 + Math.sin(elapsed * 0.43) * 4, 67, 13, 1);
    rectangle(context, "#bcaa90", 0, horizon - 2, width, 3);
    rectangle(context, "#bea07b", 0, horizon, width, height - horizon);
  }

  function roadStrip(context, color, a, b, offset, halfWidth) {
    const left = offset - halfWidth;
    const right = offset + halfWidth;
    polygon(context, color, a.x + a.scale * left, a.y, a.x + a.scale * right, a.y,
      b.x + b.scale * right, b.y, b.x + b.scale * left, b.y);
  }

  function thinRoadStrip(context, color, points, offset, halfWidth) {
    context.fillStyle = color;
    context.beginPath();
    const first = points[0];
    context.moveTo(first.x + first.scale * (offset - halfWidth), first.y);
    for (let i = 1; i < points.length; i++) {
      const { x, y, scale } = points[i];
      context.lineTo(x + scale * (offset - halfWidth), y);
    }
    for (let i = points.length - 1; i >= 0; i--) {
      const { x, y, scale } = points[i];
      context.lineTo(x + scale * (offset + halfWidth), y);
    }
    context.closePath();
    context.fill();
  }

  const riverLevel = -17;
  const bridgeDeckEdge = roadHalfWidth + 2.45;

  function riverCenter(z) {
    const offset = z - bridge.z;
    const bend = Math.max(0, Math.min(18, (offset - 62) * 0.24));
    return offset * 0.92 + 20 * Math.sin(offset / 130) - bend;
  }

  function elevatedPoint(point, x, elevation) {
    return [point.x + x * point.scale, point.y - elevation * point.scale];
  }

  function drawMaroun(context, a, b, elapsed, ground) {
    const z = (a.z + b.z) / 2;
    if (!bridge || Math.abs(z - bridge.z) > 350) return false;
    const top = bridge.length * 0.535;
    const water = marounDam && z >= marounDam.z ? -3 : riverLevel;
    const bX = riverCenter(b.z);
    const aX = riverCenter(a.z);
    const leftA = elevatedPoint(a, aX - top, 0);
    const leftB = elevatedPoint(b, bX - top, 0);
    const rightA = elevatedPoint(a, aX + top, 0);
    const rightB = elevatedPoint(b, bX + top, 0);
    polygon(context, ground, 0, a.y, Math.max(leftA[0], 0), a.y, Math.max(leftB[0], 0), b.y, 0, b.y);
    polygon(context, ground, Math.min(rightA[0], width), a.y, width, a.y, width, b.y, Math.min(rightB[0], width), b.y);

    function band(color, left, right, low, high) {
      polygon(context, color, ...elevatedPoint(a, aX + left, low), ...elevatedPoint(a, aX + right, high),
        ...elevatedPoint(b, bX + right, high), ...elevatedPoint(b, bX + left, low));
    }

    const shore = top - 19;
    band("#447e7b", -shore, shore, water, water);
    band("#3c716f", -shore + 7, shore - 13, water, water);
    band("#538882", -shore, -shore + 4, water, water);
    band("#548982", shore - 4, shore, water, water);
    const wall = [
      [top, 0, "#c8aa77"],
      [top - 4, water * 0.31, "#a17f5b"],
      [top - 10, water * 0.44, "#b8996f"],
      [top - 14, water * 0.78, "#887250"],
      [shore, water, "#b2996c"]
    ];
    for (let i = 1; i < wall.length; i++) {
      const [upper, high] = wall[i - 1];
      const [lower, low, shade] = wall[i];
      band(shade, -upper, -lower, high, low);
      band(shade, lower, upper, low, high);
    }

    const wavePoint = {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      scale: (a.scale + b.scale) / 2
    };
    for (const [offset, span] of [[-48, 9], [-19, 13], [14, 11], [42, 15]]) {
      const wave = offset + Math.sin(elapsed * 1.6 + z * 0.12 + offset) * 4;
      const [x, y] = elevatedPoint(wavePoint, (aX + bX) / 2 + wave, water);
      rectangle(context, "#6e9f91", x, y, span * wavePoint.scale, 1);
    }
    return true;
  }

  function drawMarounDam(context, camera, project, elapsed) {
    if (!marounDam) return;
    const crest = marounDam.z;
    const first = camera.z + near - crest;
    if (first > 23 || crest - 50 > camera.z + viewDistance) return;
    const center = riverCenter(crest);
    const base = riverLevel;
    const deck = 15;

    function part(color, ...vertices) {
      const visible = [];
      let prior = vertices.at(-1);
      for (const point of vertices) {
        const [x, depth, y] = point;
        if ((prior[1] >= first) !== (depth >= first)) {
          const mix = (first - prior[1]) / (depth - prior[1]);
          visible.push([prior[0] + (x - prior[0]) * mix, first, prior[2] + (y - prior[2]) * mix]);
        }
        if (depth >= first) visible.push(point);
        prior = point;
      }
      if (visible.length < 3) return;
      polygon(context, color, ...visible.flatMap(([offset, depth, elevation]) =>
        elevatedPoint(project(crest + depth), center + offset, elevation)));
    }

    function face(color, left, right, depth, lower, upper) {
      part(color, [left, depth, lower], [right, depth, lower], [right, depth, upper], [left, depth, upper]);
    }

    // Both abutments rise from the same rock banks that enclose the river.
    for (const side of [-1, 1]) {
      part("#977c59", [side * 98, 12, 0], [side * 65, -12, base + 5], [side * 45, 0, deck],
        [side * 66, 4, deck + 3], [side * 78, 13, deck + 4], [side * 92, 23, 4]);
      part("#b2976d", [side * 96, 12, 0], [side * 79, 6, 8], [side * 68, 4, deck + 3],
        [side * 77, 12, deck + 4], [side * 92, 23, 4]);
      part("#c6ae82", [side * 91, 13, 3], [side * 78, 7, 9], [side * 66, 4, deck + 3],
        [side * 72, 8, deck + 3], [side * 83, 12, 8]);
    }
    part("#87816d", [-63, -13, base], [63, -13, base], [65, 0, deck], [-65, 0, deck]);
    part("#ad9e7e", [-64, -8, -5], [64, -8, -5], [65, 0, deck], [-65, 0, deck]);
    part("#c1b292", [-65, -0.5, deck], [65, -0.5, deck], [66, 7, deck], [-66, 7, deck]);
    face("#e0cba0", -65, 65, -0.6, deck - 2, deck);
    face("#565e56", -62, 62, -0.6, deck + 0.2, deck + 1.3);

    // Spillway bays, with steel gates and a stepped concrete chute into the tailrace.
    face("#424f49", -36, 18, -0.7, 2, 13);
    for (let x = -36; x < 18; x += 13.5) {
      face("#3c6964", x + 1.5, x + 12.5, -0.9, 4, 12.2);
      face("#8dac99", x + 2, x + 12.2, -1, 10.6, 11.4);
      face("#b2a689", x, x + 1.7, -1.2, 1.8, 13.6);
      face("#d2bd94", x - 0.5, x + 2.6, -1.1, 13.6, deck);
    }
    face("#b2a689", 18, 19.7, -1.2, 1.8, deck);
    for (let step = 0; step < 7; step++) {
      const from = step * -5.8 - 1.2;
      const to = from - 5.8;
      const elevation = 2 - step * 2.55;
      part(step % 2 ? "#729990" : "#86ada0",
        [-34, from, elevation], [17, from, elevation], [18, to, elevation], [-35, to, elevation]);
      face("#507d79", -35, 18, to, Math.max(base, elevation - 2.55), elevation);
      face("#c5d2b1", -34, 17, to - 0.05, elevation - 0.65, elevation);
      for (const side of [-1, 1]) {
        const x = side < 0 ? -35 : 18;
        part("#a99c7e", [x, from, elevation], [x, to, elevation], [x, to, elevation + 2.6], [x, from, elevation + 2.6]);
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = -33 + i * 8.7;
      const depth = -46 + 2 * Math.sin(elapsed * 3 + i * 1.8);
      part("#9bbca7", [x, depth, base + 0.1], [x + 5, depth + 1, base + 0.1],
        [x + 6, depth - 3, base + 0.1], [x - 1, depth - 3, base + 0.1]);
    }

    // Powerhouse and forecourt on a foundation beside the outlet.
    part("#928160", [-98, -48, -12], [-43, -48, -12], [-42, -23, -12], [-87, -23, -12]);
    face("#756f57", -92, -43, -48, base, -12);
    part("#a3916c", [-43, -48, base], [-43, -48, -12], [-42, -23, -12], [-42, -23, base]);
    face("#d2ba92", -79, -47, -38, -12, 0);
    part("#a39272", [-47, -38, -12], [-47, -24, -12], [-47, -24, 0], [-47, -38, 0]);
    part("#68756b", [-80, -39, 0], [-46, -39, 0], [-46, -29, 4], [-80, -29, 4]);
    part("#a29b7b", [-80, -29, 4], [-46, -29, 4], [-46, -23, 0], [-80, -23, 0]);
    for (let x = -76; x < -50; x += 6) {
      face("#526964", x, x + 4, -38.1, -6.5, -2.7);
      face("#96aaa0", x, x + 4, -38.2, -3.4, -2.7);
    }
    for (let x = -67; x < -49; x += 7) {
      face("#4b645e", x, x + 4.7, -48.1, base, -13.1);
    }
  }

  function drawBridgePiers(context, camera, project) {
    if (!bridge) return;
    const start = bridge.z - bridge.length / 2;
    const end = bridge.z + bridge.length / 2;
    const first = Math.max(camera.z + near, start);
    const last = Math.min(camera.z + viewDistance, end);
    if (first >= last) return;
    const front = project(first);
    const back = project(last);
    for (const side of [-1, 1]) {
      const x = bridgeDeckEdge * side;
      polygon(context, "#594f40", ...elevatedPoint(front, x, 0), ...elevatedPoint(back, x, 0),
        ...elevatedPoint(back, x, -1.85), ...elevatedPoint(front, x, -1.85));
      polygon(context, "#a3977e", ...elevatedPoint(front, x, 0), ...elevatedPoint(back, x, 0),
        ...elevatedPoint(back, x, -0.45), ...elevatedPoint(front, x, -0.45));
      for (const z of [start + 2.4, end - 2.4]) {
        if (z < first || z > last) continue;
        const bank = project(z);
        const nearEdge = side * (bridgeDeckEdge - 0.4);
        const bankEdge = side * (bridgeDeckEdge + 6.5);
        polygon(context, "#7b7160", ...elevatedPoint(bank, nearEdge, 0.05), ...elevatedPoint(bank, bankEdge, 0.05),
          ...elevatedPoint(bank, bankEdge + side * 4.5, -5.8), ...elevatedPoint(bank, nearEdge, -7.3));
        polygon(context, "#c2b092", ...elevatedPoint(bank, nearEdge, 0.24), ...elevatedPoint(bank, bankEdge, 0.24),
          ...elevatedPoint(bank, bankEdge, -0.75), ...elevatedPoint(bank, nearEdge, -0.75));
      }
    }
    for (let z = end - 25; z > start + 15; z -= 34) {
      if (z - 4.2 < camera.z + near || z > camera.z + viewDistance) continue;
      const back = project(z);
      const front = project(z - 4.2);
      for (const side of [-1, 1]) {
        const x = side * (bridgeDeckEdge - 0.7);
        const outer = side * (bridgeDeckEdge + 0.3);
        const foot = side * (bridgeDeckEdge + 10);
        polygon(context, "#345e5e", ...elevatedPoint(front, foot - 5, riverLevel),
          ...elevatedPoint(front, foot + 5, riverLevel), ...elevatedPoint(back, foot + 3, riverLevel),
          ...elevatedPoint(back, foot - 4, riverLevel));
        polygon(context, "#7d7765", ...elevatedPoint(back, outer, -0.8), ...elevatedPoint(back, foot, riverLevel),
          ...elevatedPoint(front, foot, riverLevel), ...elevatedPoint(front, outer, -0.8));
        polygon(context, "#b2a086", ...elevatedPoint(front, x - side * 2, -0.8),
          ...elevatedPoint(front, outer, -0.8), ...elevatedPoint(front, foot, riverLevel),
          ...elevatedPoint(front, foot - side * 5, riverLevel));
        polygon(context, "#c7b99b", ...elevatedPoint(front, x - side * 2.5, -0.65),
          ...elevatedPoint(front, outer + side * 0.6, -0.65), ...elevatedPoint(front, outer, -2.8),
          ...elevatedPoint(front, x - side * 2, -2.8));
      }
    }
  }

  function drawRoad(context, camera, project, elapsed) {
    const first = camera.z + near;
    let b = project(Math.ceil((camera.z + viewDistance) / segmentLength) * segmentLength);
    const edges = [b];
    const slices = [];
    const yardEdge = [];
    const dashes = [];
    for (let z = b.z - segmentLength; z + segmentLength > first; z -= segmentLength) {
      const a = project(Math.max(z, first));
      const index = Math.floor(z / segmentLength);
      const darker = Math.floor(index / 2) % 2 !== 0;
      const yard = !coastal && !zagros && z >= 740 && z < 1570;
      const deck = bridge && Math.abs(z + segmentLength / 2 - bridge.z) < bridge.length / 2;
      edges.push(a);
      if (yard) {
        if (yardEdge.length === 0) yardEdge.push(b);
        yardEdge.push(a);
      }
      const ground = zagros ? (darker ? "#ad9167" : "#b69a72") :
        coastal ? (darker ? "#c2b08b" : "#c8b791") : darker ? "#b99b75" : "#bea07b";
      const river = zagros && drawMaroun(context, a, b, elapsed, ground);
      if (Math.round(a.y) > Math.round(b.y)) {
        if (!river) {
          rectangle(context, ground, 0, b.y, width, Math.round(a.y) - Math.round(b.y) + 1);
          if (zagros) {
            for (const side of [-1, 1]) roadStrip(context, darker ? "#a58b63" : "#a98e65", a, b, side * 24, 8);
          }
        }
        if (coastal && (z < 620 || (z > 2350 && z < 3700) || z > 5250)) {
          roadStrip(context, "#dfd1a9", a, b, -31, 16);
          roadStrip(context, darker ? "#528f91" : "#619b98", a, b, -34, 15);
        }
        if (yard) {
          roadStrip(context, darker ? "#ae8b68" : "#b39270", a, b, 31, 23.8);
        }
        slices.push({ a, b, darker, deck });
      }
      const dashStart = Math.max(a.z, z + 3);
      const dashEnd = z + 11;
      if (dashEnd > dashStart) {
        dashes.push([project(dashStart), project(dashEnd)]);
      }
      b = a;
    }
    drawMarounDam(context, camera, project, elapsed);
    drawBridgePiers(context, camera, project);
    for (const { a, b, darker, deck } of slices) {
      const shoulder = deck ? "#8f8675" : zagros ? "#89734f" : coastal ? "#a99c77" : "#9b795a";
      roadStrip(context, shoulder, a, b, 0, deck ? bridgeDeckEdge : roadHalfWidth + 0.75);
      roadStrip(context, coastal ? (darker ? "#45585f" : "#4b6065") : darker ? "#454851" : "#4b4d55", a, b, 0, roadHalfWidth);
      for (const side of [-1, 1]) {
        roadStrip(context, coastal ? (darker ? "#475c62" : "#4d6367") : darker ? "#474a52" : "#4d4f56", a, b, side * 3.0, 1.1);
      }
    }
    // Keep pixel coverage for markings thinner than one logical pixel.
    for (const side of [-1, 1]) {
      thinRoadStrip(context, coastal || zagros ? "#e2d9b8" : "#bab6a0", edges, side * (roadHalfWidth - 0.26), 0.068);
    }
    if (yardEdge.length) thinRoadStrip(context, "#9e7c5e", yardEdge, 10.1, 0.075);
    for (const dash of dashes) thinRoadStrip(context, "#d8c486", dash, 0, 0.079);
    if (config.junction) drawJunction(context, camera, project);
  }

  function drawBridge(context, camera, project) {
    if (!bridge) return;
    const start = bridge.z - bridge.length / 2;
    const end = bridge.z + bridge.length / 2;
    const first = Math.max(start, camera.z + near);
    const last = Math.min(end, camera.z + viewDistance);
    if (first >= last) return;

    function wall(color, from, to, x, lower, upper) {
      const a = project(from);
      const b = project(to);
      const ax = a.x + x * a.scale;
      const bx = b.x + x * b.scale;
      polygon(context, color, ax, a.y - lower * a.scale, bx, b.y - lower * b.scale,
        bx, b.y - upper * b.scale, ax, a.y - upper * a.scale);
    }
    for (const side of [-1, 1]) {
      const edge = side * bridgeDeckEdge;
      const inside = side * (bridgeDeckEdge - 0.27);
      wall("#696b62", first, last, edge, -0.31, 0.28);
      wall("#b9b29b", first, last, inside, 0, 0.25);
      for (let z = end - 0.65; z >= start; z -= 4.7) {
        const from = Math.max(first, z);
        const to = Math.min(last, z + 0.19);
        if (from >= to) continue;
        const post = project(to);
        const px = post.x + edge * post.scale;
        rectangle(context, "#4c5853", px - post.scale * 0.07, post.y - post.scale * 0.91,
          Math.max(1, post.scale * 0.16), Math.max(1, post.scale * 0.75));
        wall("#bca473", from, to, inside, 0.7, 0.85);
      }
      wall("#52615a", first, last, edge, 0.75, 0.96);
      wall("#d6ccac", first, last, inside, 0.87, 0.97);
      wall("#8c9a84", first, last, edge, 0.47, 0.55);
      for (const z of [start + 0.2, end - 1.6]) {
        const from = Math.max(first, z);
        const to = Math.min(last, z + 1.2);
        if (from >= to) continue;
        wall("#4c5c53", from, to, edge, 0, 1.2);
        wall("#d2b37c", from, to, inside, 0.34, 0.98);
      }
    }
  }

  function drawJunction(context, camera, project) {
    const { z, length: span } = config.junction;
    const first = camera.z + near;
    const last = camera.z + viewDistance;
    const start = z - span / 2;
    const end = z + span / 2;
    if (end + 1 <= first || start - 1 >= last) return;
    function stripe(color, from, to, left, right) {
      const a = Math.max(first, from);
      const b = Math.min(last, to);
      if (a < b) roadStrip(context, color, project(a), project(b), (left + right) / 2, (right - left) / 2);
    }
    // Both access roads share the ground plane; the chase camera never follows the jump height.
    stripe("#a59d7c", start - 0.8, end + 0.8, -90, -roadHalfWidth);
    stripe("#a59d7c", start - 0.8, end + 0.8, roadHalfWidth, 90);
    stripe("#40555b", start, end, -90, 90);
    stripe("#445b61", start + 3, end - 3, -90, 90);
    for (const [left, right] of [[-90, -roadHalfWidth - 0.6], [roadHalfWidth + 0.6, 90]]) {
      stripe("#e0d1a5", start + 0.25, start + 0.45, left, right);
      stripe("#e0d1a5", end - 0.45, end - 0.25, left, right);
    }
    for (let x = -86; x < 90; x += 8) {
      if (x + 4 > -roadHalfWidth - 1 && x < roadHalfWidth + 1) continue;
      stripe("#cfbf8a", z - 0.12, z + 0.12, x, x + 4);
    }
    for (const side of [-1, 1]) {
      const stopX = side * (roadHalfWidth + 3.6);
      stripe("#dfd8b7", start + 1.8, end - 1.8, stopX - 0.18, stopX + 0.18);
      for (const offset of [-5, 5]) {
        stripe("#9fae9c", z + offset - 0.14, z + offset + 0.14, side < 0 ? -23 : 12, side < 0 ? -12 : 23);
      }
    }
    // Broken route guidance continues through the junction and leaves the cross street readable.
    for (let center = start + 2; center < end; center += 7) stripe("#d8c486", center, center + 2.8, -0.07, 0.07);
  }

  function rampDeckHeight(ramp, z) {
    const start = ramp.z - ramp.length / 2;
    return ramp.rise * Math.max(0, Math.min(1, (z - start) / ramp.length));
  }

  function drawRamp(context, camera, project) {
    if (!config.ramp) return;
    const ramp = config.ramp;
    const first = camera.z + near;
    const last = camera.z + viewDistance;
    const start = ramp.z - ramp.length / 2;
    const lip = ramp.z + ramp.length / 2;
    if (lip <= first || start >= last) return;
    const left = ramp.x - ramp.width / 2;
    const right = ramp.x + ramp.width / 2;
    function point(z, x, raised = true) {
      const p = project(z);
      const rise = raised ? rampDeckHeight(ramp, z) : 0;
      return { x: p.x + x * p.scale, y: p.y - rise * p.scale };
    }
    const back = Math.max(first, start);
    const front = Math.min(last, lip);
    const bl = point(back, left), br = point(back, right);
    const fl = point(front, left), fr = point(front, right);
    const groundLeft = point(front, left, false), groundRight = point(front, right, false);
    const groundBackLeft = point(back, left, false), groundBackRight = point(back, right, false);
    polygon(context, "#35484a", bl.x, bl.y, fl.x, fl.y, groundLeft.x, groundLeft.y, groundBackLeft.x, groundBackLeft.y);
    polygon(context, "#3b4b4b", br.x, br.y, fr.x, fr.y, groundRight.x, groundRight.y, groundBackRight.x, groundBackRight.y);
    polygon(context, "#8d826a", bl.x, bl.y, fl.x, fl.y, fr.x, fr.y, br.x, br.y);
    function paint(color, z1, z2, x1, x2) {
      const from = Math.max(back, z1), to = Math.min(front, z2);
      if (from >= to) return;
      const a = point(from, x1), b = point(to, x1), c = point(to, x2), d = point(from, x2);
      polygon(context, color, a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y);
    }
    paint("#ac926a", start, lip, left + 0.28, left + 0.74);
    paint("#ac926a", start, lip, right - 0.74, right - 0.28);
    paint("#efcc86", start, lip, left, left + 0.26);
    paint("#efcc86", start, lip, right - 0.26, right);
    paint("#f3d396", start, start + 0.75, left, right);
    paint("#f3d396", lip - 0.85, lip, left, right);
    const arrowLength = Math.min(2.2, ramp.length / 12);
    for (const fraction of [0.17, 0.38, 0.59, 0.80]) {
      const center = start + ramp.length * fraction;
      if (center - arrowLength < back || center + arrowLength > front) continue;
      const tailLeft = point(center - arrowLength, ramp.x - 1.54);
      const tip = point(center + arrowLength, ramp.x);
      const tailRight = point(center - arrowLength, ramp.x + 1.54);
      const inset = point(center - arrowLength * 0.18, ramp.x);
      polygon(context, "#ffdf97", tailLeft.x, tailLeft.y, tip.x, tip.y, tailRight.x, tailRight.y, inset.x, inset.y);
    }
  }

  function drawDeadlineStripe(context, camera, project) {
    if (engagementDeadline - 1 < camera.z + near || engagementDeadline > camera.z + viewDistance) return;
    const nearLine = project(engagementDeadline - 1);
    const halfway = project(engagementDeadline);
    const farLine = project(engagementDeadline + 1);
    const size = roadHalfWidth / 6;
    for (let lane = -6; lane < 6; lane++) {
      const offset = (lane + 0.5) * size;
      const nearColor = lane % 2 ? "#d8c8a9" : "#343942";
      const farColor = lane % 2 ? "#343942" : "#d8c8a9";
      roadStrip(context, nearColor, nearLine, halfway, offset, size / 2);
      roadStrip(context, farColor, halfway, farLine, offset, size / 2);
    }
  }

  function drawSurfaceFeatures(context, state, camera, project) {
    const first = camera.z + near;
    const last = camera.z + viewDistance;

    function band(color, x, span, start, end) {
      const limit = Math.min(end, last);
      for (let z = Math.max(start, first); z < limit;) {
        const next = Math.min(limit, z + 8);
        roadStrip(context, color, project(z), project(next), x, span / 2);
        z = next;
      }
    }

    for (const { x, z, width: span, length: depth, collected } of state.boostPads) {
      if (collected) continue;
      const start = z - depth / 2;
      const end = z + depth / 2;
      if (end < first || start > last) continue;
      band("#a8ed91", x, span, start, end);
      band("#205632", x, span - 0.3, start + 0.55, end - 0.55);
      band("#368e45", x, span - 0.68, start + 0.85, end - 0.85);
      for (const center of [z - 4.7, z, z + 4.7]) {
        if (center - 1.55 < first || center + 2.45 > last) continue;
        const tail = project(center - 1.55);
        const shoulders = project(center + 0.35);
        const tip = project(center + 2.45);
        const notch = project(center + 0.45);
        const half = span * 0.32;
        polygon(context, "#d5fac2",
          tail.x + (x - half) * tail.scale, tail.y,
          shoulders.x + (x - half) * shoulders.scale, shoulders.y,
          tip.x + x * tip.scale, tip.y,
          shoulders.x + (x + half) * shoulders.scale, shoulders.y,
          tail.x + (x + half) * tail.scale, tail.y,
          notch.x + x * notch.scale, notch.y);
      }
    }

    if (state.boss.pendingDrop) {
      const { x: lane, type } = state.boss.pendingDrop;
      const warningColor = type === "spikes" ? "#ff8e72" : "#e9bd7a";
      if (Number.isFinite(lane) && Math.floor(state.elapsed * 7) % 2 === 0) {
        for (let z = state.player.z + 12; z < state.player.z + 34; z += 6) {
          band(warningColor, lane - 1.65, 0.1, z, z + 3);
          band(warningColor, lane + 1.65, 0.1, z, z + 3);
        }
      }
    }

    for (const { type, source, x, z, width: span, length: depth } of state.hazards) {
      const start = z - depth / 2;
      const end = z + depth / 2;
      if (end < first || start > last) continue;
      if (type === "oil") {
        const spill = source === "boss" ? bossOilSpill : oilSpill;
        for (let row = 0; row < spill.height; row++) {
          const back = Math.min(last, end - depth * row / spill.height);
          const front = Math.max(first, end - depth * (row + 1) / spill.height);
          if (front >= back) continue;
          const top = Math.round(project(back).y);
          const rows = Math.round(project(front).y) - top;
          if (rows < 1) continue;
          const point = project((front + back) / 2);
          const w = Math.round(span * point.scale);
          const left = Math.round(point.x + x * point.scale - w / 2);
          if (w >= 1) context.drawImage(spill, 0, row, spill.width, 1, left, top, w, rows);
        }
        continue;
      }
      if (type === "spikes") {
        band("#423639", x, span, start, end);
        continue;
      }
      if (type === "steelSpill") {
        band("#a64143", x, span, start, end);
        band("#502d33", x, span - 0.26, start + 0.35, end - 0.35);
        continue;
      }
      const slag = type === "slag";
      band("#a94f4d", x, span, start, end);
      band(slag ? "#593c39" : "#514449", x, span - 0.25, start + 0.35, end - 0.35);
      for (let offset = 1, index = 0; offset < depth - 2; offset += 2.9, index++) {
        const stripe = start + offset;
        const drift = ((index * 17) % 9 - 4) * 0.29;
        const tint = index % 2 ? (slag ? "#aa6760" : "#826063") : (slag ? "#815047" : "#563b42");
        band(tint, slag ? x + drift : x, slag ? 0.5 + index % 3 * 0.25 : span - 0.5, stripe, stripe + (slag ? 1.9 : 0.78));
      }
      for (const side of [-1, 1]) {
        for (let stripe = start + 0.45; stripe < end - 1; stripe += 5.4) {
          band("#ec7770", x + side * (span / 2 - 0.13), 0.23, stripe, stripe + 2.2);
        }
      }
    }
  }

  function spriteBounds(point, x, meters, art, bumperRow = 0) {
    // Scale the boss against the player at equal depth while keeping its bumper on the road.
    const scale = bumperRow ? Math.min(point.scale, focalLength / followDistance) * trafficArtScale : point.scale;
    const span = scale * meters;
    const tall = span * art.height / art.width;
    const center = point.x + x * point.scale;
    const left = Math.round(center - span / 2);
    const w = Math.round(center + span / 2) - left;
    const base = Math.round(point.y);
    if (bumperRow) {
      // Each boss's native bumper row stays on the physical rear contact point.
      const h = Math.round(tall);
      return { left, top: base - Math.round(h * bumperRow / art.height), w, h };
    }
    const top = Math.round(point.y - tall);
    return { left, top, w, h: base - top };
  }

  function trafficBounds(vehicle, dimensions, { art, bumperRow, size }, playerZ, project) {
    const gap = vehicle.z - playerZ;
    const center = project(Math.max(playerZ, vehicle.z));
    const travel = Math.max(0, -gap);
    const approach = Math.max(0, gap);
    const blend = Math.min(1, approach / 10);
    // Ease toward the alongside scale while keeping each sprite's aspect ratio.
    const scale = focalLength / (followDistance + approach * blend * (2 - blend));
    const widthMeters = dimensions.width * size * trafficArtScale;
    const span = scale * widthMeters;
    const tall = span * art.height / art.width;
    const w = Math.round(span);
    const h = Math.round(tall);
    const laneX = center.x + vehicle.x * center.scale;
    // Continue the projected lane's tangent beyond the player's depth.
    const drawX = laneX + (laneX - width / 2) * travel / followDistance;
    const playerHalfLength = vehicles.player.length / 2;
    const rearContactGap = playerHalfLength + dimensions.length / 2;
    const alongsideHeight = widthMeters * focalLength / followDistance * art.height / art.width;
    const alongsideTop = height - Math.max(0, Math.min(16, 68 - alongsideHeight)) - Math.round(alongsideHeight);
    const alongsideY = alongsideTop + Math.round(alongsideHeight * bumperRow / art.height) + 8;
    let bumperY;
    if (gap >= rearContactGap) {
      bumperY = project(vehicle.z - dimensions.length / 2).y;
    } else {
      const contactY = project(playerZ + playerHalfLength).y;
      const contactSlope = (contactY - horizon) / (followDistance + playerHalfLength);
      const exitSlope = (alongsideY - contactY) / rearContactGap;
      const progress = 1 - approach / rearContactGap;
      // Join the rear-bumper projection to the exit without changing speed at either end.
      bumperY = contactY + exitSlope * (rearContactGap - gap)
        + (contactSlope - exitSlope) * rearContactGap * progress * (1 - progress) ** 2;
    }
    const left = Math.round(drawX - w / 2);
    const top = Math.round(bumperY) - Math.round(h * bumperRow / art.height);
    return {
      left,
      top,
      w,
      h
    };
  }

  function drawWires(context, camera, project, poleBounds) {
    const first = camera.z + near;
    const last = camera.z + viewDistance;
    const wireHeight = (dryPole.height - poleWireRow) * poleMeters / dryPole.width;
    function wirePoint(z, sag) {
      const { x, y, scale } = project(z);
      return { x: x + poleX * scale, y: y - (wireHeight - sag) * scale };
    }
    function attachmentOffset(z) {
      const bounds = poleBounds.get(z);
      if (!bounds) return { x: 0, y: 0 };
      const { left, top, w, h } = bounds;
      const point = wirePoint(z, 0);
      return {
        x: left + Math.round(w / 2) - point.x,
        y: top + Math.round(h * poleWireRow / dryPole.height) - point.y
      };
    }

    context.strokeStyle = "#8f7d64";
    context.lineWidth = 0.65;
    for (let i = 1; i < poles.length; i++) {
      const start = poles[i - 1];
      const end = poles[i];
      const from = Math.max(start, first);
      const to = Math.min(end, last);
      if (from >= to) continue;
      const startOffset = attachmentOffset(start);
      const endOffset = attachmentOffset(end);
      function cablePoint(z) {
        const t = (z - start) / (end - start);
        const { x, y } = wirePoint(z, 4 * t * (1 - t) * 1.4);
        return [
          x + startOffset.x * (1 - t) + endOffset.x * t,
          y + startOffset.y * (1 - t) + endOffset.y * t
        ];
      }
      context.beginPath();
      context.moveTo(...cablePoint(from));
      for (let n = 1; n < 10; n++) {
        const z = start + (end - start) * n / 10;
        if (z > from && z < to) context.lineTo(...cablePoint(z));
      }
      context.lineTo(...cablePoint(to));
      context.stroke();
    }
  }

  function drawLamp(context, [x, y], bounds, art, lampWidth, lampHeight, color) {
    const { left, top, w, h } = bounds;
    const scaleX = w / art.width;
    const scaleY = h / art.height;
    const x1 = Math.round(left + (x - lampWidth / 2) * scaleX);
    const y1 = Math.round(top + (y - lampHeight / 2) * scaleY);
    const x2 = Math.round(left + (x + lampWidth / 2) * scaleX);
    const y2 = Math.round(top + (y + lampHeight / 2) * scaleY);
    rectangle(context, color, x1, y1, Math.max(1, x2 - x1), Math.max(1, y2 - y1));
  }

  function drawTargetEffects(context, state, bounds, art, sprite) {
    const { boss, elapsed } = state;
    const { left, top, w, h } = bounds;
    const center = left + Math.round(w / 2);
    const unit = Math.max(0.7, w / 30);
    const health = boss.phase === 2 ? encounter.secondPhase.health : encounter.health;
    if (boss.hp <= Math.max(1, Math.floor(health * 0.4))) {
      const heavy = boss.hp <= 1;
      const count = heavy ? 6 : 2;
      const rise = boss.disabled ? 30 : heavy ? 25 : 11;
      const smokeColors = ["#493e3a", "#61534a", "#75685a", "#968575"];
      const exhaust = sprite?.exhaust;
      const originX = exhaust ? left + exhaust[0] * w / art.width : center + 5 * unit;
      const originY = exhaust ? top + exhaust[1] * h / art.height : top + h * 0.34;
      const drift = exhaust && exhaust[0] < art.width / 2 ? -1 : 1;
      for (let index = count - 1; index >= 0; index--) {
        const phase = (elapsed * 2.8 + index / count) % 1;
        const y = originY - (3 + phase * rise) * unit;
        const dx = drift * (phase * 14 + Math.sin(elapsed * 6 + index) * 2) * unit;
        const size = (heavy ? 4 + phase * 10 : 2 + phase * 4) * unit;
        rectangle(context, smokeColors[Math.floor(phase * 4)], originX + dx - size / 2, y, size, size * 0.58);
        rectangle(context, smokeColors[Math.floor(phase * 4)], originX + dx - size * 0.3, y - size * 0.22, size * 0.56, size * 0.24);
      }
    }
    if (boss.disabled) return;
    const blink = Math.floor(elapsed * 5) % 2 === 0;
    if (sprite?.signals) {
      if (boss.warning && blink) {
        const lens = boss.warning < 0 ? sprite.signals.left : sprite.signals.right;
        drawLamp(context, lens, bounds, art, 2, 1, "#ffe09b");
      }
    } else if (boss.warning && Math.floor(elapsed * 12) % 2 === 0) {
      rectangle(context, "#ffcf70", center + w * boss.warning * 0.33 - unit, top + h * 0.66, 3 * unit, 2 * unit);
    }
  }

  function drawContactSparks(context, boss, camera, project) {
    if (boss.hitFlash <= 0.26 || boss.contactZ - camera.z < near) return false;
    const point = project(boss.contactZ);
    const x = point.x + boss.contactX * point.scale;
    const spread = (0.55 - boss.hitFlash) / 0.29;
    for (let index = 0; index < 14; index++) {
      const side = index % 2 ? 1 : -1;
      const dx = (1 + spread * (7 + index % 4 * 4)) * side;
      const dy = (index % 7 - 3) * spread * 4.2;
      const color = ["#fff2b5", "#ffc86a", "#ee7a52"][index % 3];
      rectangle(context, color, x + dx, point.y + dy, 3 - spread, 1 + (index % 3 === 0));
    }
    return true;
  }

  function drawWorld(context, state, camera, project, poleBounds) {
    const first = camera.z + near;
    const last = camera.z + viewDistance;
    const onScreen = ({ z }) => z >= first && z <= last;
    const objects = roadside.filter(onScreen).map((object) => object.frames ? {
      ...object, art: object.frames[Math.floor(state.elapsed * object.rate + object.z) % object.frames.length]
    } : object);
    function addTraffic(vehicle, dimensions, sprite) {
      if (vehicle.z > last) return;
      const bounds = trafficBounds(vehicle, dimensions, sprite, state.player.z, project);
      if (bounds.top >= height || bounds.top + bounds.h <= 0 ||
          bounds.left >= width || bounds.left + bounds.w <= 0) return;
      objects.push({ z: vehicle.z - dimensions.length / 2, art: sprite.art, bounds });
    }

    state.trucks.forEach((truck, index) => {
      addTraffic(truck, vehicles.truck, truckSprites[index % truckSprites.length]);
    });
    for (const car of state.traffic) {
      addTraffic(car, vehicles.traffic, trafficSprites[car.style % trafficSprites.length]);
    }
    if (onScreen(state.target)) {
      const { boss } = state;
      const cab = boss.phase === 2 || Boolean(state.trailer);
      const dimensions = cab ? vehicles.targetCab : vehicles.target;
      const health = boss.phase === 2 ? encounter.secondPhase.health : encounter.health;
      const damage = cab && boss.phase === 1 ? 0 : health - boss.hp;
      const sprite = tankerArt ? (cab ? tankerArt.cab : tankerArt.rig) : { frames: targetCars, bumperRow: targetBumperRow };
      objects.push({ ...state.target, z: state.target.z - dimensions.length / 2,
        art: sprite.frames[damage], meters: dimensions.width, target: true, bumperRow: sprite.bumperRow,
        targetSprite: sprite });
    }
    if (state.trailer && onScreen(state.trailer)) {
      objects.push({ ...state.trailer, z: state.trailer.z - state.trailer.length / 2,
        art: tankerArt.trailer.art, meters: state.trailer.width, bumperRow: tankerArt.trailer.bumperRow });
    }
    for (const pad of state.boostPads) {
      if (!pad.collected && onScreen(pad)) objects.push({ ...pad, art: boostIcon, meters: 2.25 });
    }
    for (const hazard of state.hazards) {
      if (hazard.type !== "steelSpill" && hazard.type !== "spikes") continue;
      const z = hazard.z - hazard.length / 2;
      const art = hazard.type === "spikes" ? spikeStrip : droppedSteel;
      if (onScreen({ z })) objects.push({ z, x: hazard.x, art, meters: hazard.width });
    }

    objects.sort((a, b) => b.z - a.z);
    for (const { z, x, meters, art, target, targetSprite, smooth, bounds, bumperRow } of objects) {
      const spritePosition = bounds ?? (art === dryPole ? poleBounds.get(z) : spriteBounds(project(z), x, meters, art, bumperRow));
      const { left, top, w, h } = spritePosition;
      if (w < 1 || h < 1 || left + w < 0 || left > width) continue;
      if (targetSprite?.signals && w >= 6) {
        const roadContact = top + Math.round(h * bumperRow / art.height);
        const spread = Math.max(1, w * 0.06);
        context.globalAlpha = 0.38;
        polygon(context, "#1a1b21", left, roadContact, left + w * 0.14, roadContact - spread,
          left + w * 0.86, roadContact - spread, left + w, roadContact,
          left + w * 0.88, roadContact + spread, left + w * 0.12, roadContact + spread);
        context.globalAlpha = 1;
      }
      if (smooth) context.imageSmoothingEnabled = true;
      if (bounds) {
        const visibleWidth = Math.min(width, left + w) - Math.max(0, left);
        const visibleHeight = Math.min(height, top + h) - Math.max(0, top);
        // Soften the final few pixels at the screen edge.
        context.globalAlpha = Math.min(1, visibleWidth * visibleHeight / (w * h * 0.18));
      }
      context.drawImage(art, left, top, w, h);
      if (bounds) context.globalAlpha = 1;
      if (smooth) context.imageSmoothingEnabled = false;
      if (target) {
        const centerX = left + Math.round(w / 2);
        if (state.phase === "boss" && !(state.split && state.trailer)) {
          drawTargetEffects(context, state, spritePosition, art, targetSprite);
        }
        if (state.mode !== "detaching" && !state.boss.disabled && z - state.player.z < 240) {
          polygon(context, "#713c37", centerX - 5, top - 8, centerX + 5, top - 8, centerX, top - 2);
          polygon(context, "#f2bd72", centerX - 3, top - 7, centerX + 3, top - 7, centerX, top - 4);
        }
      }
    }
  }

  function drawPlayerEffects(context, state, x, y) {
    const { player } = state;
    const rough = player.offRoad || player.roughTimer > 0;
    if (rough && player.speed > 5 && !(player.airHeight > 0)) {
      const side = Math.sign(player.x);
      for (let i = 0; i < 9; i++) {
        const phase = (state.elapsed * 2.8 + i / 9) % 1;
        const sand = i % 2 ? "#c6a37a" : "#9f805e";
        rectangle(context, sand, x + side * (19 + phase * i * 2.2), y + 6 + phase * 15, 2 + i % 3, 1 + phase * 3);
      }
    }
    if (state.boostTime > 0) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const phase = (state.elapsed * 9 + i / 3) % 1;
          rectangle(context, i % 2 ? "#73d077" : "#9de68b", x + side * (18 + i * 5), y + 7 + phase * 16, 1, 3 + phase * 4);
        }
      }
    }
  }

  function drawCoupe(context, x, y, width, height, braking) {
    context.drawImage(coupe, x, y, width, height);
    if (braking) context.drawImage(brakeLights, x, y, width, height);
  }

  function drawPlayerBody(context, foreground, state, front, elevation, scale) {
    // The first row of the native sprite is the front bumper.
    const w = Math.round(coupe.width * scale);
    const h = Math.round(coupe.height * scale);
    const x = Math.round(front.x - w / 2);
    const y = elevation > 0 ? front.y : Math.round(front.y);
    const braking = state.player.braking;
    if (!foreground) {
      drawCoupe(context, x, y, w, h, braking);
      return;
    }

    // Composite the rigid sprite above the pixel grid for subpixel vertical motion.
    const { player: layer, playerContext } = foreground;
    if (foreground.braking !== braking) {
      foreground.braking = braking;
      playerContext.clearRect(0, 0, layer.width, layer.height);
      drawCoupe(playerContext, 0, 0, layer.width, layer.height, braking);
    }
    const amplitude = state.mode === "running" && elevation === 0 ? 0.16 + 0.09 * Math.min(1, state.player.speed / 18) : 0;
    const vibration = Math.sin(state.elapsed * 2 * Math.PI * 10) * amplitude;
    layer.style.left = `${100 * x / width}%`;
    layer.style.top = `${100 * y / height}%`;
    layer.style.translate = `0 ${100 * vibration / coupe.height}%`;
  }

  function createForeground(canvas) {
    if (!canvas.parentElement) return null;

    const desktopScale = 3;
    const player = document.createElement("canvas");
    player.className = "player-layer";
    player.width = coupe.width * desktopScale;
    player.height = coupe.height * desktopScale;
    player.style.width = `${100 * coupe.width / width}%`;
    player.style.height = `${100 * coupe.height / height}%`;
    player.style.imageRendering = "auto";
    player.setAttribute("aria-hidden", "true");
    // Scale the pixel art first, then translate the whole layer at display resolution.
    const playerContext = player.getContext("2d");
    playerContext.imageSmoothingEnabled = false;
    drawCoupe(playerContext, 0, 0, player.width, player.height, false);

    const sparks = document.createElement("canvas");
    sparks.className = "spark-layer";
    sparks.width = width;
    sparks.height = height;
    sparks.hidden = true;
    sparks.setAttribute("aria-hidden", "true");
    canvas.after(player, sparks);
    return { player, playerContext, braking: false, sparks, sparkContext: sparks.getContext("2d") };
  }

  function playerElevation(player) {
    if (player.airHeight > 0) return player.airHeight;
    const { ramp } = config;
    if (!ramp) return 0;
    const lip = ramp.z + ramp.length / 2;
    const playerWidth = vehicles.player.width;
    const sideOverhang = Math.max(0, Math.abs(player.x - ramp.x) - (ramp.width - playerWidth) / 2);
    const widthCoverage = Math.max(0, 1 - sideOverhang / playerWidth);
    const rearOverhang = Math.max(0, player.z - lip);
    const deckCoverage = Math.max(0, 1 - rearOverhang / vehicles.player.length);
    return rampDeckHeight(ramp, player.z) * widthCoverage * deckCoverage;
  }

  function interpolateRenderState(state, previous, fraction) {
    const mix = (from, to) => from + (to - from) * fraction;
    const placeVehicle = (current, prior) => ({
      ...current,
      x: mix(prior.x, current.x),
      z: mix(prior.z, current.z)
    });
    return {
      ...state,
      player: {
        ...placeVehicle(state.player, previous.player),
        airHeight: mix(previous.player.airHeight ?? 0, state.player.airHeight ?? 0),
        elevation: mix(playerElevation(previous.player), playerElevation(state.player))
      },
      target: placeVehicle(state.target, previous.target),
      trailer: state.trailer && previous.trailer ? placeVehicle(state.trailer, previous.trailer) : state.trailer,
      trucks: state.trucks.map((vehicle, i) => placeVehicle(vehicle, previous.trucks[i])),
      traffic: state.traffic.map((vehicle, i) => placeVehicle(vehicle, previous.traffic[i])),
      elapsed: mix(previous.elapsed, state.elapsed)
    };
  }

  function create(canvas) {
    const context = canvas.getContext("2d", { alpha: false });
    context.imageSmoothingEnabled = false;
    const foreground = createForeground(canvas);

    function draw(current, previous, fraction, pullback) {
      const state = previous ? interpolateRenderState(current, previous, fraction) : current;
      const { player } = state;
      const cinematic = pullback !== undefined;
      const pull = pullback ?? 0;
      const cameraDistance = followDistance + 15 * pull;
      const cameraElevation = cameraHeight + 4.5 * pull;
      const roadAtPlayer = sampleRoad(player.z);
      const camera = {
        z: player.z - cameraDistance,
        center: roadAtPlayer.center - roadAtPlayer.heading * cameraDistance + player.x * 0.78 - 3.2 * pull,
        heading: roadAtPlayer.heading
      };
      function project(z) {
        const depth = z - camera.z;
        const scale = focalLength / depth;
        const tilt = sampleRoad(z).center - camera.center - camera.heading * depth;
        return { z, scale, x: width / 2 + tilt * scale, y: horizon + cameraElevation * scale };
      }

      const poleBounds = new Map();
      for (const z of poles) {
        if (z >= camera.z + near && z <= camera.z + viewDistance) {
          poleBounds.set(z, spriteBounds(project(z), poleX, poleMeters, dryPole));
        }
      }
      sky(context, camera.heading, player.x, state.elapsed, player.z);
      drawRoad(context, camera, project, state.elapsed);
      drawBridge(context, camera, project);
      drawSurfaceFeatures(context, state, camera, project);
      drawRamp(context, camera, project);
      drawDeadlineStripe(context, camera, project);
      drawWires(context, camera, project, poleBounds);
      drawWorld(context, state, camera, project, poleBounds);
      const point = project(player.z);
      const x = point.x + player.x * point.scale;
      const front = project(player.z + vehicles.player.length / 2);
      front.x += player.x * front.scale;
      const elevation = player.elevation ?? playerElevation(player);
      drawPlayerEffects(context, state, x, point.y - elevation * point.scale);
      if (player.airHeight > 0) {
        const shadowWidth = 27 - Math.min(5, player.airHeight * 1.8);
        const shadowY = front.y + 31;
        context.globalAlpha = 0.45;
        polygon(context, "#203b43", front.x - shadowWidth, shadowY, front.x - shadowWidth * 0.65, shadowY - 4,
          front.x + shadowWidth * 0.65, shadowY - 4, front.x + shadowWidth, shadowY,
          front.x + shadowWidth * 0.6, shadowY + 4, front.x - shadowWidth * 0.6, shadowY + 4);
        context.globalAlpha = 1;
      }
      front.y -= elevation * front.scale;
      if (foreground) foreground.player.hidden = cinematic;
      const scale = (followDistance + vehicles.player.length / 2) / (cameraDistance + vehicles.player.length / 2);
      drawPlayerBody(context, cinematic ? null : foreground, state, front, elevation, scale);
      if (foreground && !cinematic) {
        const { sparks, sparkContext } = foreground;
        if (!sparks.hidden) sparkContext.clearRect(0, 0, width, height);
        sparks.hidden = !drawContactSparks(sparkContext, state.boss, camera, project);
      } else {
        if (foreground) foreground.sparks.hidden = true;
        drawContactSparks(context, state.boss, camera, project);
      }
    }

    function drawEnding(state, time, reducedMotion) {
      const cut = 3.3;
      const fade = 0.62;
      if (time < cut) {
        const progress = reducedMotion ? 0 : Math.min(1, time / cut);
        const pull = progress * progress * (3 - 2 * progress);
        draw({
          ...state,
          elapsed: state.elapsed + time,
          boostTime: 0,
          player: { ...state.player, speed: 0, braking: time < 1.65 },
          boss: { ...state.boss, hitFlash: Math.max(0, state.boss.hitFlash - time) }
        }, null, 0, pull);
        context.fillStyle = `rgba(42, 26, 34, ${0.17 * pull})`;
        context.fillRect(0, 0, width, height);
      } else {
        if (foreground) {
          foreground.player.hidden = true;
          foreground.sparks.hidden = true;
        }
        game.endingArt.draw(context, width, height, reducedMotion ? 3 : time - cut);
      }

      const darkness = Math.max(0, 1 - Math.abs(time - cut) / fade);
      context.fillStyle = `rgba(9, 12, 15, ${darkness})`;
      context.fillRect(0, 0, width, height);
      const bars = Math.round(10 * Math.min(1, time * 5));
      rectangle(context, "#090c0f", 0, 0, width, bars);
      rectangle(context, "#090c0f", 0, height - bars, width, bars);
    }

    return { draw, drawEnding, dispose() {
      foreground?.player.remove();
      foreground?.sparks.remove();
    } };
  }

  return { create };
  }

  game.renderer = {
    create(canvas) {
      let currentStage = -1;
      let scene;
      return {
        draw(state, previous, fraction) {
          const stageIndex = state.stageIndex ?? 0;
          if (currentStage !== stageIndex) {
            scene?.dispose();
            const stage = game.stages?.[stageIndex] ?? game.config;
            scene = createStageRenderer(stage).create(canvas);
            currentStage = stageIndex;
            previous = null;
          }
          scene.draw(state, previous, fraction);
        },
        drawEnding(state, time, reducedMotion) { scene.drawEnding(state, time, reducedMotion); },
        dispose() { scene?.dispose(); }
      };
    }
  };
})();

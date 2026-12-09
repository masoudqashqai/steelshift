(() => {
  "use strict";

  const game = window.Steelshift;
  const { width, height, roadHalfWidth, segmentLength, segments, length, engagementDeadline, vehicles, encounter } = game.config;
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
    for (const x of [8, 12, 16, 46, 50, 54]) {
      box("#ab3539", x, 24, 2, 6);
      box("#ed6650", x, 25, 2, 3);
    }
    box("#252732", 47, 34, 7, 2);
    box("#878a84", 49, 34, 4, 1);
  });

  const targetCars = Array.from({ length: encounter.health + 1 }, (_, damage) => makeArt(42, 23, (box, poly) => {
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

  const truckSprites = [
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
  function place(art, x, z, meters, smooth = false) {
    roadside.push({ art, x, z, meters, smooth });
  }

  const hazardSigns = { slag: makeHazardSign("slag"), repair: makeHazardSign("repair") };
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
  for (const { type, x, z, length: span } of game.config.hazards) {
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

  let seed = 91;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let z = 8; z < length + 40; z += 9) {
    for (const side of [-1, 1]) {
      const x = side * (roadHalfWidth + 1.8 + random() * 20);
      const art = random() < 0.62 ? scrub : stone;
      place(art, x, z + random() * 6, 0.8 + random() * 1.5);
      place(gravel, side * (roadHalfWidth + 2.4 + random() * 12), z + random() * 8, 1.2 + random() * 3);
    }
  }

  function sky(context, heading, x, elapsed) {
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

  function drawRoad(context, camera, project) {
    const first = camera.z + near;
    let b = project(Math.ceil((camera.z + viewDistance) / segmentLength) * segmentLength);
    const edges = [b];
    const yardEdge = [];
    const dashes = [];
    for (let z = b.z - segmentLength; z + segmentLength > first; z -= segmentLength) {
      const a = project(Math.max(z, first));
      const index = Math.floor(z / segmentLength);
      const darker = Math.floor(index / 2) % 2 !== 0;
      const yard = z >= 740 && z < 1570;
      edges.push(a);
      if (yard) {
        if (yardEdge.length === 0) yardEdge.push(b);
        yardEdge.push(a);
      }
      if (Math.round(a.y) > Math.round(b.y)) {
        rectangle(context, darker ? "#b99b75" : "#bea07b", 0, b.y, width, Math.round(a.y) - Math.round(b.y) + 1);
        if (yard) {
          roadStrip(context, darker ? "#ae8b68" : "#b39270", a, b, 31, 23.8);
        }
        roadStrip(context, "#9b795a", a, b, 0, roadHalfWidth + 0.75);
        roadStrip(context, darker ? "#454851" : "#4b4d55", a, b, 0, roadHalfWidth);
        for (const side of [-1, 1]) {
          roadStrip(context, darker ? "#474a52" : "#4d4f56", a, b, side * 3.0, 1.1);
        }
      }
      const dashStart = Math.max(a.z, z + 3);
      const dashEnd = z + 11;
      if (dashEnd > dashStart) {
        dashes.push([project(dashStart), project(dashEnd)]);
      }
      b = a;
    }
    // Keep pixel coverage for markings thinner than one logical pixel.
    for (const side of [-1, 1]) {
      thinRoadStrip(context, "#bab6a0", edges, side * (roadHalfWidth - 0.26), 0.068);
    }
    if (yardEdge.length) thinRoadStrip(context, "#9e7c5e", yardEdge, 10.1, 0.075);
    for (const dash of dashes) thinRoadStrip(context, "#d8c486", dash, 0, 0.079);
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

    for (const { type, x, z, width: span, length: depth } of state.hazards) {
      const start = z - depth / 2;
      const end = z + depth / 2;
      if (end < first || start > last) continue;
      if (type === "oil") {
        for (let row = 0; row < oilSpill.height; row++) {
          const back = Math.min(last, end - depth * row / oilSpill.height);
          const front = Math.max(first, end - depth * (row + 1) / oilSpill.height);
          if (front >= back) continue;
          const top = Math.round(project(back).y);
          const rows = Math.round(project(front).y) - top;
          if (rows < 1) continue;
          const point = project((front + back) / 2);
          const w = Math.round(span * point.scale);
          const left = Math.round(point.x + x * point.scale - w / 2);
          if (w >= 1) context.drawImage(oilSpill, 0, row, oilSpill.width, 1, left, top, w, rows);
        }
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

  function spriteBounds(point, x, meters, art, rearBumper = false) {
    // Scale the boss against the player at equal depth while keeping its bumper on the road.
    const scale = rearBumper ? Math.min(point.scale, focalLength / followDistance) * trafficArtScale : point.scale;
    const span = scale * meters;
    const tall = span * art.height / art.width;
    const center = point.x + x * point.scale;
    const left = Math.round(center - span / 2);
    const w = Math.round(center + span / 2) - left;
    const base = Math.round(point.y);
    if (rearBumper) {
      // Row 20 is the visible rear bumper of the boss sprite.
      const h = Math.round(tall);
      return { left, top: base - Math.round(h * 20 / art.height), w, h };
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

  function drawTargetEffects(context, state, x, top, w, h) {
    const { boss, elapsed } = state;
    const unit = Math.max(0.7, w / 30);
    if (boss.hp < encounter.health && boss.hp <= Math.max(1, Math.floor(encounter.health * 0.4))) {
      const heavy = boss.hp <= 1;
      const count = heavy ? 6 : 2;
      const rise = boss.disabled ? 30 : heavy ? 25 : 11;
      const smokeColors = ["#493e3a", "#61534a", "#75685a", "#968575"];
      for (let index = count - 1; index >= 0; index--) {
        const phase = (elapsed * 2.8 + index / count) % 1;
        const y = top + h * 0.34 - (3 + phase * rise) * unit;
        const dx = (5 + phase * 14 + Math.sin(elapsed * 6 + index) * 2) * unit;
        const size = (heavy ? 4 + phase * 10 : 2 + phase * 4) * unit;
        rectangle(context, smokeColors[Math.floor(phase * 4)], x + dx - size / 2, y, size, size * 0.58);
        rectangle(context, smokeColors[Math.floor(phase * 4)], x + dx - size * 0.3, y - size * 0.22, size * 0.56, size * 0.24);
      }
    }
    if (boss.warning && Math.floor(elapsed * 12) % 2 === 0) {
      const side = boss.warning;
      rectangle(context, "#ffcf70", x + w * side * 0.33 - unit, top + h * 0.66, 3 * unit, 2 * unit);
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
    const objects = roadside.filter(onScreen);
    function addTraffic(vehicle, dimensions, sprite) {
      if (vehicle.z > last) return;
      const bounds = trafficBounds(vehicle, dimensions, sprite, state.player.z, project);
      if (bounds.top >= height || bounds.top + bounds.h <= 0 ||
          bounds.left >= width || bounds.left + bounds.w <= 0) return;
      objects.push({ z: vehicle.z - dimensions.length / 2, art: sprite.art, bounds });
    }

    state.trucks.forEach((truck, index) => {
      addTraffic(truck, vehicles.truck, truckSprites[index]);
    });
    for (const car of state.traffic) {
      addTraffic(car, vehicles.traffic, trafficSprites[car.style]);
    }
    if (onScreen(state.target)) {
      const damage = encounter.health - state.boss.hp;
      objects.push({ ...state.target, z: state.target.z - vehicles.target.length / 2,
        art: targetCars[damage], meters: vehicles.target.width, target: true });
    }
    for (const pad of state.boostPads) {
      if (!pad.collected && onScreen(pad)) objects.push({ ...pad, art: boostIcon, meters: 2.25 });
    }
    for (const hazard of state.hazards) {
      if (hazard.type !== "steelSpill") continue;
      const z = hazard.z - hazard.length / 2;
      const pile = { z, x: hazard.x, art: droppedSteel, meters: hazard.width };
      if (onScreen(pile)) objects.push(pile);
    }

    objects.sort((a, b) => b.z - a.z);
    for (const { z, x, meters, art, target, smooth, bounds } of objects) {
      const { left, top, w, h } = bounds ?? (art === dryPole ? poleBounds.get(z) : spriteBounds(project(z), x, meters, art, target));
      if (w < 1 || h < 1 || left + w < 0 || left > width) continue;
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
        if (state.phase === "boss") drawTargetEffects(context, state, centerX, top, w, h);
        if (!state.boss.disabled && z - state.player.z < 240) {
          polygon(context, "#713c37", centerX - 5, top - 8, centerX + 5, top - 8, centerX, top - 2);
          polygon(context, "#f2bd72", centerX - 3, top - 7, centerX + 3, top - 7, centerX, top - 4);
        }
      }
    }
  }

  function drawPlayerEffects(context, state, x, y) {
    const { player } = state;
    const rough = player.offRoad || player.roughTimer > 0;
    if (rough && player.speed > 5) {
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

  function drawPlayerBody(context, layer, state, front) {
    // The first row of the native sprite is the front bumper.
    const x = Math.round(front.x - coupe.width / 2);
    const y = Math.round(front.y);
    if (!layer) {
      context.drawImage(coupe, x, y);
      return;
    }

    // Composite the rigid sprite above the pixel grid for subpixel vertical motion.
    const amplitude = state.mode === "running" ? 0.16 + 0.09 * Math.min(1, state.player.speed / 18) : 0;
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
    playerContext.drawImage(coupe, 0, 0, player.width, player.height);

    const sparks = document.createElement("canvas");
    sparks.className = "spark-layer";
    sparks.width = width;
    sparks.height = height;
    sparks.hidden = true;
    sparks.setAttribute("aria-hidden", "true");
    canvas.after(player, sparks);
    return { player, sparks, sparkContext: sparks.getContext("2d") };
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
      player: placeVehicle(state.player, previous.player),
      target: placeVehicle(state.target, previous.target),
      trucks: state.trucks.map((vehicle, i) => placeVehicle(vehicle, previous.trucks[i])),
      traffic: state.traffic.map((vehicle, i) => placeVehicle(vehicle, previous.traffic[i])),
      elapsed: mix(previous.elapsed, state.elapsed)
    };
  }

  function create(canvas) {
    const context = canvas.getContext("2d", { alpha: false });
    context.imageSmoothingEnabled = false;
    const foreground = createForeground(canvas);

    function draw(current, previous, fraction) {
      const state = previous ? interpolateRenderState(current, previous, fraction) : current;
      const { player } = state;
      const roadAtPlayer = sampleRoad(player.z);
      const camera = {
        z: player.z - followDistance,
        center: roadAtPlayer.center - roadAtPlayer.heading * followDistance + player.x * 0.78,
        heading: roadAtPlayer.heading
      };
      function project(z) {
        const depth = z - camera.z;
        const scale = focalLength / depth;
        const tilt = sampleRoad(z).center - camera.center - camera.heading * depth;
        return { z, scale, x: width / 2 + tilt * scale, y: horizon + cameraHeight * scale };
      }

      const poleBounds = new Map();
      for (const z of poles) {
        if (z >= camera.z + near && z <= camera.z + viewDistance) {
          poleBounds.set(z, spriteBounds(project(z), poleX, poleMeters, dryPole));
        }
      }
      sky(context, camera.heading, player.x, state.elapsed);
      drawRoad(context, camera, project);
      drawSurfaceFeatures(context, state, camera, project);
      drawDeadlineStripe(context, camera, project);
      drawWires(context, camera, project, poleBounds);
      drawWorld(context, state, camera, project, poleBounds);
      const point = project(player.z);
      const x = point.x + player.x * point.scale;
      drawPlayerEffects(context, state, x, point.y);
      const front = project(player.z + vehicles.player.length / 2);
      front.x += player.x * front.scale;
      drawPlayerBody(context, foreground?.player, state, front);
      if (foreground) {
        const { sparks, sparkContext } = foreground;
        if (!sparks.hidden) sparkContext.clearRect(0, 0, width, height);
        sparks.hidden = !drawContactSparks(sparkContext, state.boss, camera, project);
      } else {
        drawContactSparks(context, state.boss, camera, project);
      }
    }

    return { draw };
  }

  game.renderer = { create };
})();

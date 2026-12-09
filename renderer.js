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

  const coupe = makeArt(64, 34, (box, poly) => {
    poly("#2b2828", 1, 29, 9, 25, 55, 25, 63, 29, 62, 33, 2, 33);
    box("#221f24", 5, 23, 9, 11);
    box("#221f24", 50, 23, 9, 11);
    poly("#2b3340", 2, 15, 11, 12, 17, 3, 21, 1, 43, 1, 47, 3, 53, 12, 62, 15, 62, 27, 57, 31, 7, 31, 2, 27);
    poly("#929c9d", 4, 16, 13, 12, 19, 3, 45, 3, 51, 12, 60, 16, 60, 27, 56, 29, 8, 29, 4, 27);
    poly("#d0d2c8", 16, 6, 19, 3, 45, 3, 48, 6);
    poly("#263c4b", 19, 6, 45, 6, 49, 13, 15, 13);
    poly("#405667", 19, 7, 45, 7, 47, 10, 17, 10);
    box("#6b7b81", 20, 7, 18, 1);
    poly("#b9bfba", 14, 13, 50, 13, 57, 16, 7, 16);
    box("#1d5357", 4, 16, 56, 4);
    box("#2b7774", 6, 16, 52, 1);
    box("#202a34", 6, 20, 52, 7);
    box("#434d56", 7, 27, 50, 3);
    box("#747d7d", 7, 27, 50, 1);
    box("#c9c4a4", 28, 22, 8, 4);
    box("#777264", 30, 23, 4, 1);
    for (const x of [8, 12, 16, 46, 50, 54]) {
      box("#ab3539", x, 20, 2, 6);
      box("#ed6650", x, 21, 2, 3);
    }
    box("#252732", 47, 30, 7, 2);
    box("#878a84", 49, 30, 4, 1);
  });

  const targetCars = Array.from({ length: encounter.health + 1 }, (_, damage) => makeArt(42, 23, (box, poly) => {
    const disabled = damage === encounter.health;
    poly("#2b2729", 0, 20, 7, 17, 35, 17, 42, 20, 38, 22, 4, 22);
    box("#292329", 4, 16, 6, 7);
    box("#292329", 32, 16, 6, 7);
    poly("#5b3739", 1, 13, 8, 10, 12, 3, 16, 1, 28, 1, 32, 3, 35, 10, 41, 13, 41, 19, 37, 21, 5, 21, 1, 19);
    poly(disabled ? "#674140" : "#c9663a", 3, 13, 9, 10, 14, 3, 30, 3, 34, 10, 39, 13, 39, 18, 36, 20, 6, 20, 3, 18);
    poly("#263b43", 14, 5, 30, 5, 33, 11, 10, 11);
    box("#53716f", 15, 5, 14, 2);
    box(disabled ? "#895a45" : "#ed9f52", 8, 12, 27, 2);
    box("#362630", 5, 14, 32, 4);
    box(damage >= 1 ? "#8e3b39" : "#f85f4e", 6, 15, 9, 2);
    box(damage >= 2 ? "#8e3b39" : "#f85f4e", 27, 15, 9, 2);
    box("#d9b789", 18, 15, 6, 3);
    if (damage >= 1) {
      poly("#694044", 3, 17, 14, 17, 19, 20, 7, 20);
      box("#e28d54", 6, 18, 5, 1);
    }
    if (damage >= 2) {
      poly("#513b3d", 24, 12, 29, 11, 35, 13, 39, 17, 32, 18, 27, 15);
      box("#f0ad65", 29, 13, 4, 1);
    }
    if (disabled) {
      poly("#342b30", 8, 14, 12, 12, 22, 14, 30, 18, 34, 21, 12, 21);
      box("#dc9f51", 10, 15, 3, 2);
      box("#dc9f51", 30, 15, 3, 2);
    }
  }));

  function makeTruck(cab) {
    return makeArt(46, 58, (box, poly) => {
      poly("#4d3e38", 0, 53, 8, 49, 38, 49, 46, 53, 43, 57, 3, 57);
      box("#292932", 5, 47, 9, 11);
      box("#292932", 32, 47, 9, 11);
      box("#42434a", 7, 51, 2, 6);
      box("#42434a", 37, 51, 2, 6);
      poly("#333b40", 9, 26, 9, 14, 12, 6, 34, 6, 37, 14, 37, 26);
      poly(cab, 11, 23, 11, 15, 14, 8, 32, 8, 35, 15, 35, 23);
      box("#2f4249", 15, 10, 16, 8);
      box("#6c8382", 16, 10, 14, 2);
      box("#333b40", 5, 17, 5, 2);
      box("#333b40", 36, 17, 5, 2);
      poly("#423d3d", 2, 43, 9, 20, 37, 20, 44, 43, 41, 49, 5, 49);
      poly("#8e8d80", 6, 30, 12, 19, 34, 19, 40, 30, 37, 34, 9, 34);
      poly("#b7b2a1", 6, 30, 12, 19, 34, 19, 40, 30);
      poly("#7d7e74", 9, 27, 13, 21, 33, 21, 37, 27);
      for (const [y, color] of [[30, "#715f54"], [34, "#8c7869"], [38, "#665e57"]]) {
        box("#44464a", 4, y, 38, 5);
        box(color, 5, y, 36, 3);
        box("#b4a18c", 6, y, 34, 1);
      }
      box("#75746b", 12, 25, 2, 17);
      box("#75746b", 32, 25, 2, 17);
      box("#a6a296", 12, 26, 1, 16);
      box("#a6a296", 32, 26, 1, 16);
      box("#384147", 3, 43, 40, 8);
      box(cab, 3, 43, 40, 2);
      box("#812f32", 6, 46, 8, 3);
      box("#812f32", 32, 46, 8, 3);
      box("#ec6249", 6, 46, 4, 2);
      box("#ec6249", 36, 46, 4, 2);
      box("#d2b88a", 19, 46, 8, 3);
    });
  }

  const truckSprites = [makeTruck("#657d72"), makeTruck("#a9955d")];

  function makeTraffic(body, highlight, roof) {
    return makeArt(38, 23, (box, poly) => {
      poly("#2d292b", 0, 20, 7, 17, 31, 17, 38, 20, 34, 22, 4, 22);
      box("#292831", 4, 16, 5, 6);
      box("#292831", 29, 16, 5, 6);
      poly("#343944", 1, 13, 7, 10, 10, roof + 2, 14, roof, 24, roof, 28, roof + 2,
        31, 10, 37, 13, 37, 19, 33, 21, 5, 21, 1, 19);
      poly(body, 3, 14, 8, 11, 12, roof + 2, 26, roof + 2, 30, 11, 35, 14, 35, 18, 32, 19, 6, 19, 3, 18);
      poly("#35474d", 13, roof + 4, 25, roof + 4, 28, 11, 10, 11);
      box("#677675", 14, roof + 4, 10, 1);
      box(highlight, 7, 12, 24, 2);
      box("#434348", 5, 16, 28, 3);
      box("#d76952", 5, 15, 5, 2);
      box("#d76952", 28, 15, 5, 2);
      box("#c2b694", 16, 16, 6, 2);
    });
  }

  const trafficSprites = [
    makeTraffic("#648783", "#99ada0", 2),
    makeTraffic("#a98b56", "#ccbb8d", 1),
    makeTraffic("#76778e", "#a3a6af", 4),
    makeTraffic("#ac7664", "#cbb193", 3),
  ];

  const boostIcon = makeArt(17, 22, (box, poly) => {
    box("#535c55", 2, 19, 13, 2);
    box("#2d776d", 4, 17, 9, 2);
    poly("#1b6661", 8, 0, 16, 7, 16, 11, 8, 17, 0, 11, 0, 7);
    poly("#78eacb", 8, 2, 14, 8, 14, 10, 8, 15, 2, 10, 2, 8);
    poly("#245759", 8, 4, 5, 10, 8, 10, 7, 14, 12, 8, 9, 8, 10, 4);
    box("#d8f4ce", 8, 2, 2, 2);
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

  const dryPole = makeArt(17, 39, (box) => {
    box("#a78765", 1, 37, 15, 2);
    box("#665848", 7, 3, 3, 36);
    box("#a18664", 7, 5, 1, 31);
    box("#665848", 0, 7, 17, 2);
    box("#7e7566", 1, 5, 2, 3);
    box("#7e7566", 13, 5, 2, 3);
  });

  const slabStack = makeArt(70, 32, (box, poly) => {
    poly("#8a705a", 0, 29, 13, 23, 62, 23, 70, 28, 63, 31, 0, 31);
    for (const x of [10, 48]) box("#66513f", x, 26, 11, 4);
    for (const y of [22, 16, 10, 4]) {
      poly("#747c80", 3, y, 14, y - 4, 67, y - 4, 56, y);
      poly("#353c42", 56, y, 67, y - 4, 67, y + 1, 56, y + 5);
      box("#262d32", 3, y, 53, 6);
      box("#4e565b", 3, y + 1, 53, 4);
      box("#a7adac", 3, y, 53, 1);
      box("#7e6d53", 12, y + 5, 6, 1);
      box("#7e6d53", 44, y + 5, 6, 1);
    }
  });

  const coil = makeArt(40, 31, (box, poly) => {
    poly("#876e57", 0, 27, 11, 23, 39, 23, 39, 29, 5, 31);
    box("#594b3d", 3, 26, 34, 3);
    poly("#505a60", 5, 9, 19, 3, 31, 3, 38, 9, 39, 19, 33, 25, 19, 28, 8, 24);
    poly("#858f91", 3, 10, 8, 5, 18, 5, 24, 9, 27, 15, 25, 22, 20, 27, 10, 28, 5, 24, 2, 18);
    poly("#454f56", 5, 11, 9, 7, 18, 7, 23, 11, 25, 16, 22, 23, 18, 25, 10, 25, 6, 21, 4, 16);
    poly("#20282d", 9, 12, 12, 10, 17, 10, 21, 14, 21, 19, 17, 22, 12, 22, 8, 18);
    poly("#667276", 8, 17, 12, 20, 16, 20, 20, 16, 21, 19, 17, 22, 12, 22, 8, 18);
    poly("#a8aeaa", 8, 6, 19, 5, 32, 3, 28, 5, 19, 7, 8, 8);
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

  const chevron = makeArt(26, 20, (box) => {
    box("#73634e", 4, 9, 2, 11);
    box("#73634e", 20, 9, 2, 11);
    box("#554b41", 0, 0, 26, 12);
    box("#dac18a", 1, 1, 24, 10);
    for (const x of [1, 9, 17]) {
      [5, 4, 3, 2, 3, 4, 5].forEach((offset, y) => box("#574d40", x + offset, y + 3, 3, 1));
    }
  });

  const letters = {
    A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], D: [6, 5, 5, 5, 6],
    E: [7, 4, 6, 4, 7], G: [7, 4, 5, 5, 7], H: [5, 5, 7, 5, 5],
    I: [7, 2, 2, 2, 7], L: [4, 4, 4, 4, 7], O: [7, 5, 5, 5, 7],
    P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5], S: [7, 4, 7, 1, 7],
    T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2],
  };

  function pixelText(box, label, x, y, color) {
    for (const letter of label) {
      const rows = letters[letter] || [];
      for (let row = 0; row < rows.length; row++) {
        for (let column = 0; column < 3; column++) {
          if (rows[row] & (4 >> column)) box(color, x + column, y + row, 1, 1);
        }
      }
      x += 4;
    }
  }

  function makeSign(label, color) {
    const signWidth = label.length * 4 + 5;
    return makeArt(signWidth, 20, (box) => {
      box("#746853", 5, 8, 2, 12);
      box("#746853", signWidth - 7, 8, 2, 12);
      box("#4d4d44", 0, 0, signWidth, 12);
      box(color, 1, 1, signWidth - 2, 10);
      box("#bfba93", 2, 2, signWidth - 4, 1);
      pixelText(box, label, 3, 5, "#f2dfad");
    });
  }

  function makePersianSign(label, signWidth) {
    const art = makeArt(signWidth, 57, (box) => {
      for (const x of [12, signWidth - 16]) {
        box("#544f46", x, 29, 4, 28);
        box("#9d947f", x, 29, 1, 28);
      }
      box("#333e3e", 0, 0, signWidth, 37);
      box("#b0aa83", 2, 2, signWidth - 4, 33);
      box("#294b49", 4, 4, signWidth - 8, 29);
    });
    const context = art.getContext("2d");
    context.direction = "rtl";
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.font = "bold 22px Tahoma, Arial, sans-serif";
    context.fillStyle = "#fff1c8";
    context.fillText(label, signWidth / 2, 25, signWidth - 12);
    return art;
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
    pixelText(box, "EXIT", 49, 5, "#f4dfaa");
  });

  const roadside = [];
  const poles = [];
  function place(art, x, z, meters, smooth = false) {
    roadside.push({ art, x, z, meters, smooth });
  }

  const bypassSign = makeSign("BYPASS", "#527570");
  const hazardSigns = { slag: makeSign("SLAG", "#9c5036"), repair: makeSign("ROUGH", "#856033") };
  place(bypassSign, 10, 62, 4.8);
  place(makePersianSign("فولاد", 70), -10, 141, 6.8, true);
  place(makePersianSign("استیل کربن راکتور", 171), 15.5, 488, 14, true);
  place(makePersianSign("انبار تختال", 116), 12, 776, 10.8, true);
  place(shed, 31, 159, 21);
  place(tank, 39, 210, 8.8);
  place(tank, 51, 230, 9.5);
  place(shed, 39, 722, 22);
  place(gantry, 33, 1000, 25);
  place(gantry, 37, 1270, 33);
  place(shed, 49, 1358, 28);
  place(tank, 31, 1517, 8.6);
  place(tank, 43, 1532, 10);
  place(shed, -32, 2890, 30);
  place(tank, -19, 3038, 7);
  place(exitGantry, 0, engagementDeadline, 18.2);
  place(shed, -33, 3436, 24);
  place(gantry, 40, 3635, 31);
  place(slabStack, 18, 3764, 10);
  place(slabStack, 26, 3801, 13);
  place(tank, -28, 4050, 11);
  place(tank, -43, 4090, 13);
  place(shed, 31, 4330, 28);
  place(gantry, -38, 4640, 29);
  for (const { type, x, z, length: span } of game.config.hazards) {
    const side = Math.sign(x);
    place(hazardSigns[type], side * 9.5, z - span / 2 - 88, 6.4);
    place(hazardSigns[type], side * 9.5, z - span / 2 - 32, 5.2);
  }
  place(slabStack, 14, 809, 9.8);
  place(slabStack, 24, 820, 11.4);
  place(coil, 16, 835, 5.4);
  place(slabStack, 19, 858, 10.8);
  place(slabStack, 29, 874, 11.4);
  place(coil, 33, 888, 6.3);
  place(slabStack, 17, 1320, 10.8);
  place(slabStack, 27, 1337, 11.4);
  for (let z = 37; z < length; z += 138) {
    place(dryPole, -14.5, z, 3.8);
    poles.push(z);
  }
  for (let z = 2360; z < 2780; z += 38) place(chevron, 9.5, z, 3.5);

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

  function drawRoad(context, camera, project) {
    const first = camera.z + near;
    let b = project(Math.ceil((camera.z + viewDistance) / segmentLength) * segmentLength);
    for (let z = b.z - segmentLength; z + segmentLength > first; z -= segmentLength) {
      const a = project(Math.max(z, first));
      const index = Math.floor(z / segmentLength);
      const darker = Math.floor(index / 2) % 2 !== 0;
      if (Math.round(a.y) > Math.round(b.y)) {
        rectangle(context, darker ? "#b99b75" : "#bea07b", 0, b.y, width, Math.round(a.y) - Math.round(b.y) + 1);
        if (z >= 740 && z < 1570) {
          roadStrip(context, darker ? "#ae8b68" : "#b39270", a, b, 31, 23.8);
          roadStrip(context, "#9e7c5e", a, b, 10.1, 0.075);
        }
        roadStrip(context, "#9b795a", a, b, 0, roadHalfWidth + 0.75);
        roadStrip(context, darker ? "#454851" : "#4b4d55", a, b, 0, roadHalfWidth);
        for (const side of [-1, 1]) {
          roadStrip(context, darker ? "#474a52" : "#4d4f56", a, b, side * 3.0, 1.1);
          roadStrip(context, "#bab6a0", a, b, side * (roadHalfWidth - 0.26), 0.068);
        }
      }
      const dashStart = Math.max(a.z, z + 3);
      const dashEnd = z + 11;
      if (dashEnd > dashStart) {
        roadStrip(context, "#d8c486", project(dashStart), project(dashEnd), 0, 0.079);
      }
      b = a;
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
      band("#b4f1cb", x, span, start, end);
      band("#16545a", x, span - 0.3, start + 0.55, end - 0.55);
      band("#289087", x, span - 0.68, start + 0.85, end - 0.85);
      for (const center of [z - 4.7, z, z + 4.7]) {
        if (center - 1.55 < first || center + 2.45 > last) continue;
        const tail = project(center - 1.55);
        const shoulders = project(center + 0.35);
        const tip = project(center + 2.45);
        const notch = project(center + 0.45);
        const half = span * 0.32;
        polygon(context, "#e4f8d7",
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
      const slag = type === "slag";
      band(slag ? "#b36e53" : "#b19769", x, span, start, end);
      band(slag ? "#593c39" : "#514e4d", x, span - 0.25, start + 0.35, end - 0.35);
      for (let offset = 1, index = 0; offset < depth - 2; offset += 2.9, index++) {
        const stripe = start + offset;
        const drift = ((index * 17) % 9 - 4) * 0.29;
        const tint = index % 2 ? (slag ? "#a56b53" : "#75685a") : (slag ? "#815047" : "#3b3d42");
        band(tint, slag ? x + drift : x, slag ? 0.5 + index % 3 * 0.25 : span - 0.5, stripe, stripe + (slag ? 1.9 : 0.78));
      }
      for (const side of [-1, 1]) {
        for (let stripe = start + 0.45; stripe < end - 1; stripe += 5.4) {
          band("#efbc7c", x + side * (span / 2 - 0.13), 0.23, stripe, stripe + 2.2);
        }
      }
    }
  }

  function drawWires(context, camera, project) {
    const first = camera.z + near;
    const last = camera.z + viewDistance;
    context.strokeStyle = "#8f7d64";
    context.lineWidth = 0.65;
    for (let i = 1; i < poles.length; i++) {
      const start = poles[i - 1];
      const end = poles[i];
      if (end < first || start > last) continue;
      context.beginPath();
      for (let n = 0; n <= 10; n++) {
        const t = n / 10;
        const z = start + (end - start) * t;
        if (z < first) continue;
        const point = project(z);
        const sag = 4 * t * (1 - t) * 1.4;
        context.lineTo(Math.round(point.x - 14.5 * point.scale), Math.round(point.y - (7.15 - sag) * point.scale));
      }
      context.stroke();
    }
  }

  function drawTargetEffects(context, state, x, top, w, h) {
    const { boss, elapsed } = state;
    const unit = Math.max(0.7, w / 30);
    if (boss.hp <= 1) {
      const smokeColors = ["#493e3a", "#61534a", "#75685a", "#968575"];
      for (let index = 3; index >= 0; index--) {
        const phase = ((elapsed * 2.8 + index / 4) % 1);
        const y = top + h * 0.34 - (3 + phase * (boss.disabled ? 27 : 18)) * unit;
        const dx = (5 + phase * 14 + Math.sin(elapsed * 6 + index) * 2) * unit;
        const size = (3 + phase * 9) * unit;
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
    if (boss.hitFlash <= 0.26 || boss.contactZ - camera.z < near) return;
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
  }

  function drawWorld(context, state, camera, project) {
    const first = camera.z + near;
    const last = camera.z + viewDistance;
    const onScreen = ({ z }) => z >= first && z <= last;
    const objects = roadside.filter(onScreen);
    const vehicleArtScale = 1.18;
    state.trucks.forEach((truck, index) => {
      if (onScreen(truck)) objects.push({ ...truck, art: truckSprites[index], meters: vehicles.truck.width * vehicleArtScale });
    });
    for (const car of state.traffic) {
      if (onScreen(car)) objects.push({ ...car, art: trafficSprites[car.style], meters: vehicles.traffic.width * vehicleArtScale });
    }
    if (onScreen(state.target)) {
      const damage = encounter.health - state.boss.hp;
      objects.push({ ...state.target, z: state.target.z - vehicles.target.length / 2,
        art: targetCars[damage], meters: vehicles.target.width, target: true });
    }
    for (const pad of state.boostPads) {
      if (!pad.collected && onScreen(pad)) objects.push({ ...pad, art: boostIcon, meters: 2.25 });
    }

    objects.sort((a, b) => b.z - a.z);
    for (const { z, x, meters, art, target, smooth } of objects) {
      const point = project(z);
      const w = Math.round(point.scale * meters);
      const h = Math.round(w * art.height / art.width);
      const centerX = Math.round(point.x + x * point.scale);
      if (w < 1 || h < 1 || centerX + w / 2 < 0 || centerX - w / 2 > width) continue;
      // Row 20 is the visible rear bumper of the boss sprite.
      const top = Math.round(point.y) - (target ? Math.round(h * 20 / art.height) : h);
      if (smooth) context.imageSmoothingEnabled = true;
      context.drawImage(art, Math.round(centerX - w / 2), top, w, h);
      if (smooth) context.imageSmoothingEnabled = false;
      if (target) {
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
          rectangle(context, i % 2 ? "#76cdb5" : "#95dbbe", x + side * (18 + i * 5), y + 7 + phase * 16, 1, 3 + phase * 4);
        }
      }
    }
  }

  function drawPlayerBody(context, state, front, centerX, throttle) {
    const player = state.player;
    const rough = player.offRoad || player.roughTimer > 0;
    const vibration = rough || state.boostTime > 0 ? 1 : Math.max(throttle * 0.55, Math.min(0.55, player.speed / 110));
    const bob = Math.round(Math.sin(state.elapsed * 34) * vibration);
    const halfBumper = front.scale * vehicles.player.width / 2;
    const x = Math.round(front.x);
    const y = Math.round(front.y);
    const bodyX = Math.round(centerX);
    const roof = y + 4 + bob;
    polygon(context, "#929c9d", x - halfBumper, y, x + halfBumper, y,
      bodyX + 24, roof + 10, bodyX - 24, roof + 10);
    rectangle(context, "#bec5c0", x - halfBumper, y, halfBumper * 2, 1);
    context.drawImage(coupe, bodyX - coupe.width / 2, roof);
  }

  function create(canvas) {
    const context = canvas.getContext("2d", { alpha: false });
    context.imageSmoothingEnabled = false;

    function draw(state, throttle = 0) {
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

      sky(context, camera.heading, player.x, state.elapsed);
      drawRoad(context, camera, project);
      drawSurfaceFeatures(context, state, camera, project);
      drawDeadlineStripe(context, camera, project);
      drawWires(context, camera, project);
      drawWorld(context, state, camera, project);
      const point = project(player.z);
      const x = point.x + player.x * point.scale;
      drawPlayerEffects(context, state, x, point.y);
      const front = project(player.z + vehicles.player.length / 2);
      front.x += player.x * front.scale;
      drawPlayerBody(context, state, front, x, throttle);
      drawContactSparks(context, state.boss, camera, project);
    }

    return { draw };
  }

  game.renderer = { create };
})();

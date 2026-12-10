(() => {
  "use strict";

  const game = window.Steelshift;

  game.makeTankerArt = function (makeArt, health, cabHealth) {
    function signalCenters(left, right, row) {
      return { left: [left + 2, row + 3.5], right: [right + 5, row + 3.5] };
    }

    function lights(box, left, right, row, disabled) {
      for (const [x, outside, inside] of [[left, 1, 4], [right, 4, 1]]) {
        box("#26282a", x, row, 7, 5);
        box("#824638", x + 1, row + 1, 5, 3);
        box(disabled ? "#a75041" : "#d9513e", x + 1, row + 1, 5, 2);
        box(disabled ? "#c67453" : "#fa8a5b", x + 1, row + 1, 5, 1);
        box("#ba874b", x + outside, row + 3, 2, 1);
        box("#9c9b82", x + inside, row + 3, 2, 1);
      }
    }

    function mirrors(box, left, right, row) {
      for (const x of [left, right]) {
        box("#2d3230", x, row, 6, 5);
        box("#674a36", x + 1, row, 4, 1);
        box("#737b70", x + 1, row + 1, 4, 3);
        box("#b0b3a0", x + 1, row + 1, 4, 1);
        box("#434e49", x + 1, row + 3, 4, 1);
      }
    }

    function tank(box, poly, damage, attached) {
      if (attached) {
        poly("#302e29", 9, 4, 14, 0, 38, 0, 43, 4, 44, 21, 8, 21);
        poly("#ab723c", 11, 5, 15, 2, 37, 2, 41, 5, 42, 21, 10, 21);
        poly("#e0a859", 12, 4, 16, 2, 36, 2, 40, 4, 39, 6, 13, 6);
        box("#f3c582", 16, 2, 20, 1);
        box("#443e32", 14, 7, 24, 7);
        box("#385452", 15, 8, 22, 5);
        box("#769189", 16, 8, 20, 1);
        box("#4c4c41", 7, 9, 5, 2);
        box("#4c4c41", 40, 9, 5, 2);
        mirrors(box, 3, 43, 7);
        for (const x of [10, 39]) {
          box("#383b35", x, 4, 3, 11);
          box("#899084", x + 1, 5, 1, 9);
          box("#b4b1a0", x, 4, 2, 1);
        }
      } else {
        box("#292a29", 20, 7, 12, 5);
        box("#969382", 23, 6, 6, 2);
        box("#a38663", 14, 8, 24, 4);
      }

      poly("#24272a", 3, 60, 8, 54, 44, 54, 49, 61, 48, 65, 4, 65);
      box("#202523", 5, 48, 9, 17);
      box("#202523", 38, 48, 9, 17);
      box("#45423b", 6, 55, 5, 8);
      box("#45423b", 40, 55, 5, 8);
      box("#242623", 7, 45, 38, 12);
      box("#725746", 9, 48, 34, 6);

      poly("#383731", 2, 29, 7, 20, 16, 10, 36, 10, 45, 20, 50, 29,
        51, 42, 46, 50, 37, 54, 15, 54, 6, 50, 1, 42);
      poly("#7a7263", 4, 30, 9, 20, 17, 12, 35, 12, 43, 20, 48, 30,
        49, 41, 44, 48, 36, 51, 16, 51, 8, 48, 3, 41);
      poly("#b0a494", 6, 28, 12, 19, 18, 14, 34, 14, 40, 19, 46, 28,
        48, 38, 41, 46, 33, 48, 17, 47, 10, 44, 5, 38);
      poly("#d4c3a9", 8, 26, 13, 20, 19, 16, 33, 16, 38, 20, 43, 26, 39, 32, 12, 32);
      poly("#ead8ba", 12, 23, 18, 18, 34, 18, 39, 23, 32, 25, 16, 25);
      poly("#a5683f", 5, 34, 14, 37, 36, 37, 47, 34, 47, 39, 37, 42, 14, 42, 5, 39);
      poly("#c18b53", 6, 34, 14, 37, 36, 37, 46, 34, 46, 36, 36, 39, 14, 39, 6, 36);
      box("#f3debd", 19, 18, 15, 1);
      box("#dfccb1", 15, 20, 17, 1);
      box("#706256", 9, 28, 2, 6);
      box("#e2cab0", 42, 25, 2, 8);
      box("#716457", 4, 30, 2, 10);
      for (let y = 24; y <= 44; y += 4) box("#8f806b", 6, y, 5, 1);
      poly("#583f30", 26, 32, 33, 39, 26, 46, 19, 39);
      poly("#dd9a50", 26, 33, 32, 39, 26, 45, 20, 39);
      poly("#533633", 26, 35, 28, 38, 28, 41, 25, 42, 23, 40, 25, 40);
      box("#322b28", 8, 52, 36, 5);
      box("#6c6255", 8, 51, 36, 2);
      box("#c3ad8b", 22, 55, 8, 3);
      box("#716452", 24, 56, 4, 1);
      lights(box, 6, 39, 54, damage === health);
      box("#a1937b", 6, 60, 40, 2);
      box("#665d53", 8, 62, 36, 1);

      if (damage >= 2) {
        poly("#625449", 38, 31, 41, 29, 44, 32, 43, 35, 38, 36, 34, 39, 35, 35);
        box("#e2be94", 35, 35, 3, 1);
      }
      if (damage >= 5) {
        poly("#615449", 9, 41, 15, 42, 18, 46, 14, 49, 7, 47);
        box("#423833", 24, 46, 12, 4);
        box("#312726", 28, 45, 5, 7);
        box("#553831", 36, 59, 9, 3);
      }
      if (damage >= 8) {
        poly("#3c3431", 27, 21, 33, 24, 32, 29, 36, 33, 32, 36,
          29, 31, 25, 28, 27, 26, 24, 24);
        box("#886a50", 28, 28, 3, 1);
        box("#9a5142", 7, 60, 11, 3);
        box("#49352f", 38, 59, 8, 1);
      }
    }

    function tractor(box, poly, damage) {
      // The rear axle, kingpin slot and rear window share the centerline at x = 32.
      const disabled = damage === cabHealth;
      poly("#20282c", 14, 29, 50, 29, 57, 57, 55, 62, 9, 62, 7, 57);
      for (const x of [6, 45]) {
        box("#20282a", x, 44, 13, 20);
        box("#30393a", x + 2, 45, 9, 17);
        box("#182022", x + 6, 49, 2, 14);
        box("#59605b", x + 1, 50, 11, 2);
        box("#38413f", x + 1, 59, 11, 2);
      }
      poly("#606b69", 19, 32, 24, 32, 20, 57, 14, 57);
      poly("#606b69", 40, 32, 45, 32, 50, 57, 44, 57);
      box("#424d4c", 17, 47, 30, 4);
      // The fifth wheel opens toward the back of the frame.
      poly("#222b2e", 20, 44, 23, 39, 28, 37, 36, 37, 41, 39, 44, 44,
        43, 48, 37, 50, 32, 46, 27, 50, 21, 48);
      poly("#788481", 21, 43, 25, 39, 29, 38, 35, 38, 39, 39, 43, 43,
        41, 46, 37, 47, 34, 43, 34, 41, 30, 41, 30, 43, 27, 47, 23, 46);
      box("#a9afa0", 26, 39, 12, 1);
      box("#56635f", 24, 44, 4, 1);
      box("#56635f", 36, 44, 4, 1);

      // Flat rear bulkhead under a shallow, foreshortened roof.
      poly("#383431", 9, 9, 14, 3, 50, 3, 55, 9, 55, 30, 52, 34, 12, 34, 9, 30);
      poly("#cc8b48", 11, 9, 15, 5, 49, 5, 53, 9, 53, 29, 51, 32, 13, 32, 11, 29);
      poly("#e7ba77", 11, 9, 16, 4, 48, 4, 53, 9);
      box("#f2cc91", 17, 4, 30, 1);
      box("#d5a467", 16, 7, 32, 1);
      box("#a46636", 11, 9, 42, 2);
      for (const x of [13, 47]) {
        box("#6f4738", x, 9, 4, 2);
        box("#ec9a63", x + 1, 9, 2, 1);
      }
      box("#edb365", 12, 11, 2, 18);
      box("#ac6939", 50, 11, 2, 18);

      box("#edd19a", 19, 13, 26, 10);
      box("#343d3d", 19, 12, 26, 10);
      box("#20383f", 21, 14, 22, 6);
      box("#526f73", 21, 14, 22, 3);
      box("#94aaa0", 22, 14, 19, 1);
      poly("#718c8b", 26, 15, 30, 15, 26, 18, 22, 18);
      box("#bd7b42", 14, 24, 36, 7);
      for (const x of [16, 23, 30, 37, 44]) {
        box("#a46b3c", x, 25, 3, 5);
        box("#dfa562", x, 25, 1, 4);
      }
      box("#774d36", 14, 31, 36, 2);
      box("#394344", 23, 32, 18, 3);
      for (const x of [25, 36]) {
        box("#ac926f", x, 33, 3, 2);
        box("#323a38", x + 1, 35, 1, 4);
      }
      for (const x of [24, 27, 30]) {
        box("#785447", x, 34, 2, 3);
        box("#be8060", x, 34, 2, 1);
      }

      for (const x of [7, 54]) {
        box("#303a39", x, 2, 3, 31);
        box("#a9b0a2", x, 4, 1, 26);
        box("#798680", x, 17, 3, 12);
        box("#424b47", x, 20, 3, 1);
        box("#424b47", x, 26, 3, 1);
        box("#363d39", x, 1, 3, 2);
      }
      box("#414842", 3, 13, 7, 2);
      box("#414842", 54, 13, 7, 2);
      mirrors(box, 0, 58, 11);

      // Fenders widen toward the camera. The two lamp pods sit on the rear crossmember.
      for (const x of [5, 44]) {
        poly("#343c40", x, 48, x + 3, 37, x + 12, 37, x + 15, 48, x + 15, 53, x, 53);
        poly("#697472", x + 1, 47, x + 4, 38, x + 11, 38, x + 14, 47);
        poly("#818b84", x + 2, 45, x + 4, 39, x + 10, 39, x + 10, 40, x + 5, 40);
        box("#a2a796", x + 2, 47, 11, 1);
        box("#474f50", x + 1, 50, 13, 2);
      }
      box("#303638", 6, 54, 52, 7);
      box("#92998b", 7, 54, 50, 1);
      box("#575e5c", 9, 60, 46, 2);
      lights(box, 8, 49, 55, disabled);
      box("#d2b88b", 27, 56, 10, 4);
      box("#57564b", 29, 58, 6, 1);
      box("#8f6646", 18, 56, 4, 1);
      box("#8f6646", 42, 56, 4, 1);

      if (damage >= 1) box("#a9987d", 8, 48, 5, 1);
      if (damage >= 2) {
        poly("#895e41", 15, 24, 19, 25, 21, 28, 18, 27, 16, 28, 14, 26);
        box("#dfad71", 16, 27, 3, 1);
      }
      if (damage >= 3) {
        poly("#a8b7ad", 37, 14, 38, 14, 36, 17, 38, 19, 37, 20, 35, 17);
      }
      if (damage >= 4) box("#53564c", 10, 56, 3, 2);
      if (damage >= 5) {
        poly("#77583f", 42, 24, 48, 23, 50, 26, 47, 29, 43, 29, 46, 26);
        box("#cca16b", 43, 29, 4, 1);
      }
      if (damage >= 6) poly("#424c4d", 46, 42, 50, 40, 55, 44, 54, 47, 49, 45, 46, 46);
      if (damage >= 7) poly("#866c50", 14, 6, 19, 4, 27, 4, 24, 6, 19, 6, 18, 8, 13, 9);
      if (damage >= 8) {
        box("#4b4540", 33, 26, 6, 4);
        box("#6c6355", 31, 26, 4, 1);
      }
      if (disabled) box("#4a4942", 28, 55, 12, 3);
    }

    return {
      rig: { bumperRow: 61, exhaust: [40.5, 4], signals: signalCenters(6, 39, 54), frames: Array.from({ length: health + 1 }, (_, damage) =>
        makeArt(52, 65, (box, poly) => tank(box, poly, damage, true))) },
      trailer: { bumperRow: 61, art: makeArt(52, 65, (box, poly) => tank(box, poly, health, false)) },
      cab: { bumperRow: 61, exhaust: [55.5, 2], signals: signalCenters(8, 49, 55), frames: Array.from({ length: cabHealth + 1 }, (_, damage) =>
        makeArt(64, 65, (box, poly) => tractor(box, poly, damage))) },
    };
  };
})();

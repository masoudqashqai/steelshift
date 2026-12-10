(() => {
  "use strict";

  const game = window.Steelshift;
  const sampleRate = 24000;
  const tau = Math.PI * 2;
  const frequency = (note) => 440 * 2 ** ((note - 69) / 12);
  const approachRoots = [40, 40, 41, 43, 40, 40, 36, 35];
  const approachMotif = [
    [[0, 64, 3.2], [5, 67, 1.8], [9, 66, 3.1], [14, 64, 1.6]],
    [[2, 59, 3.6], [8, 62, 2.4], [13, 64, 2.7]],
    [[0, 65, 4.1], [7, 64, 2.4], [12, 60, 3.5]],
    [[1, 62, 2.3], [6, 67, 2.2], [10, 69, 3.1]],
    [[0, 64, 3.2], [5, 67, 1.8], [9, 66, 3.1], [14, 64, 1.6]],
    [[2, 59, 3.6], [8, 62, 2.4], [13, 67, 2.7]],
    [[0, 72, 3.6], [6, 67, 2.7], [11, 64, 3.1]],
    [[2, 63, 2.8], [7, 66, 2.2], [11, 59, 4.5]],
  ];
  const approachBass = [[0, 0, 3.2], [5, -12, 1.3], [8, 0, 2.8], [12, 7, 1.4], [14, 0, 1.6]];
  const approach2Roots = [38, 38, 34, 36, 38, 41, 39, 33];
  const approach2Motif = [
    [[0, 62, 1.8], [3, 65, 1.1], [6, 64, 1.6], [10, 69, 2.4], [14, 67, 0.85]],
    [[1, 62, 2.1], [5, 60, 1.2], [8, 65, 2.2], [12, 64, 1.1], [14, 57, 1.5]],
    [[0, 65, 1.8], [4, 62, 1.7], [7, 58, 2], [11, 60, 1.3], [14, 62, 1.4]],
    [[0, 64, 2.2], [3, 67, 1.1], [6, 62, 1.5], [10, 60, 2.1], [14, 64, 1.3]],
    [[0, 62, 1.8], [3, 65, 1.1], [6, 64, 1.6], [10, 72, 2.4], [14, 69, 0.85]],
    [[1, 65, 2.1], [5, 69, 1.2], [8, 72, 2.2], [12, 67, 1.1], [14, 65, 1.5]],
    [[0, 63, 1.8], [4, 67, 1.7], [7, 70, 2], [11, 69, 1.3], [14, 67, 1.4]],
    [[0, 61, 2.2], [3, 64, 1.1], [6, 67, 1.5], [10, 70, 1.3], [12, 69, 1.2], [15, 61, 0.8]],
  ];
  const approach2Bass = [[0, 0, 1.6], [2, 0, 0.8], [3, 12, 0.8], [5, 0, 0.9], [6, 7, 1.4],
    [8, 0, 1.7], [10, 0, 0.8], [11, 12, 1.4], [14, 7, 0.8], [15, -12, 0.8]];
  const approach3Chords = [
    [40, [52, 59, 67]], [41, [53, 60, 69]], [38, [50, 57, 65]], [40, [52, 59, 67]],
    [36, [48, 55, 64]], [43, [55, 62, 71]], [41, [53, 60, 69]], [35, [47, 54, 63]],
  ];
  const approach3Motif = [
    [[0, 76, 2.8], [3, 77, 0.8], [4, 76, 2], [7, 79, 2.4], [11, 83, 2.2], [14, 81, 1.5]],
    [[0, 77, 3.2], [5, 81, 1.7], [8, 79, 1.8], [11, 77, 1.8], [13, 76, 0.9], [15, 72, 0.9]],
    [[0, 74, 3.4], [5, 77, 1.5], [7, 76, 1], [9, 74, 2.8], [13, 69, 2.3]],
    [[0, 76, 2.8], [5, 83, 2.7], [8, 84, 0.9], [9, 83, 2.9], [14, 79, 1.6]],
    [[0, 79, 3.2], [4, 76, 2.3], [7, 72, 2.4], [11, 74, 1.6], [14, 76, 1.7]],
    [[0, 74, 2.8], [4, 79, 2.7], [8, 81, 1.8], [11, 83, 2.5], [14, 86, 1.5]],
    [[0, 84, 3.4], [5, 81, 2.3], [9, 79, 1.6], [11, 77, 2.4], [14, 76, 1.5]],
    [[0, 75, 2.4], [3, 78, 2.2], [7, 81, 3.4], [12, 78, 1.3], [14, 71, 1.8]],
  ];
  const approach3Bass = [[0, 0, 2.7], [3, 0, 1.6], [6, 7, 1.7], [8, 0, 2.5], [11, 12, 1.8], [14, 7, 1.65]];
  const bossRoots = [37, 37, 38, 37, 33, 40, 38, 36];
  const bossRiff = [
    [[0, 61], [2, 61], [3, 64], [6, 62], [8, 59], [11, 61], [13, 56], [15, 59]],
    [[0, 61], [2, 61], [3, 68], [6, 67], [8, 64], [11, 62], [13, 59], [15, 56]],
    [[0, 62], [2, 69], [3, 65], [6, 64], [8, 62], [11, 57], [13, 60], [15, 62]],
    [[0, 61], [2, 64], [3, 67], [6, 68], [8, 64], [11, 62], [13, 61], [15, 56]],
    [[0, 57], [2, 57], [3, 60], [6, 62], [8, 64], [11, 67], [13, 64], [15, 60]],
    [[0, 64], [2, 67], [3, 68], [6, 71], [8, 68], [11, 67], [13, 62], [15, 59]],
    [[0, 62], [2, 69], [3, 65], [6, 64], [8, 62], [11, 57], [13, 60], [15, 62]],
    [[0, 60], [2, 63], [3, 66], [6, 60], [8, 58], [11, 55], [13, 58], [15, 60]],
  ];
  const bossBass = [[0, 0, 1.65], [2, 0, 0.75], [3, 7, 1.3], [5, 0, 0.8], [6, 12, 1.45],
    [8, 0, 1.6], [10, 0, 0.72], [11, 7, 1.55], [13, 0, 0.8], [14, 0, 1.6]];
  const finalBossChords = [
    [37, [49, 56, 64]], [33, [45, 52, 61]], [40, [52, 59, 68]], [35, [47, 54, 63]],
    [37, [49, 56, 64]], [33, [45, 52, 61]], [42, [54, 61, 69]], [44, [56, 63, 72]],
  ];
  const cabSynthPhrase = [
    [[0, 49, 3.6], [5, 56, 1.65], [8, 52, 4.8], [14, 50, 1.6]],
    [[0, 49, 3.1], [6, 52, 1.65], [8, 57, 4.7], [14, 56, 1.6]],
    [[0, 52, 3.8], [6, 59, 1.7], [8, 56, 4.8], [14, 54, 1.4]],
    [[0, 54, 3.1], [5, 51, 2.4], [8, 59, 3.4], [12, 56, 3.65]],
    [[0, 49, 3.6], [5, 56, 1.6], [8, 61, 4.7], [14, 64, 1.6]],
    [[0, 57, 3.5], [6, 52, 1.65], [8, 64, 4.3], [13, 61, 2.7]],
    [[0, 54, 3.8], [5, 57, 2.3], [8, 66, 4.6], [14, 64, 1.5]],
    [[0, 56, 2.9], [4, 51, 2.7], [8, 60, 3.8], [12, 56, 2.65]],
  ];
  const cabGuitarRiffs = [
    [[0, 0, 1.82], [2, 0, 0.83], [3, 0, 0.82], [4, 0, 0.85], [6, 3, 1.65], [8, 0, 1.76],
      [10, 0, 0.82], [11, 0, 0.82], [12, 0, 0.85], [14, 1, 0.85], [15, 0, 0.86]],
    [[0, 0, 2.35], [3, 0, 0.82], [4, 0, 0.8], [6, 0, 0.82], [7, 0, 0.82], [8, 7, 1.74],
      [10, 0, 0.83], [11, 0, 0.81], [12, 0, 1.62], [14, 3, 0.84], [15, 5, 0.83]],
    [[0, 0, 1.82], [2, 0, 0.82], [3, 0, 0.83], [4, 0, 0.84], [6, 7, 1.71], [8, 0, 1.8],
      [10, 0, 0.81], [11, 0, 0.82], [12, 0, 0.89], [14, 5, 0.83], [15, 7, 0.84]],
    [[0, 0, 2.58], [3, 0, 0.8], [4, 0, 0.83], [6, 0, 0.83], [7, 0, 0.85], [8, 0, 1.7],
      [10, 0, 0.88], [11, 0, 0.86], [12, 1, 1.56], [14, 0, 0.76], [15, 1, 0.73]],
  ];
  const cabFlute = [
    [], [[9, 76, 2.2], [12, 73, 3.5]],
    [[1, 76, 4.65], [8, 80, 2.1], [11, 78, 3.8]], [],
    [], [[9, 76, 2.15], [12, 81, 3.55]],
    [[1, 78, 4.2], [7, 81, 3.1], [12, 76, 2.75]], [[4, 75, 3.2], [9, 80, 4.2]],
  ];
  const approachKinds = ["approach", "approach2", "approach3"];
  const musicLevels = { approach: 0.57, approach2: 0.52, approach3: 0.54, boss: 0.48, finalBoss: 0.52 };
  const musicDuckEvents = new Set([
    "boost", "bossHit", "slag", "repair", "oil", "steelSpill", "oilWarning", "oilDrop", "brakeWarning", "brakeCheck",
  ]);
  const crossfade = 0.28;

  function noiseGenerator(seed = 0x5ca11ab) {
    return () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 2147483648 - 1;
    };
  }

  function write(samples, offset, duration, level, wave) {
    const start = Math.round(offset * sampleRate);
    const count = Math.round(duration * sampleRate);
    for (let i = 0; i < count; i++) {
      const position = i / count;
      const edge = Math.min(1, i / 56, (count - i) / 96);
      samples[(start + i) % samples.length] += level * edge * wave(i / sampleRate, position);
    }
  }

  function chipTone(note) {
    const pitch = frequency(note);
    return (time, position) => {
      const angle = tau * pitch * time + Math.sin(tau * 6.2 * time) * time * 0.24;
      const pulse = Math.sin(angle) + 0.28 * Math.sin(angle * 2) + 0.22 * Math.sin(angle * 3);
      return pulse * (1 - 0.55 * position) + 0.24 * Math.sin(angle * 0.5);
    };
  }

  function fmBass(note) {
    const pitch = frequency(note);
    return (time, position) => {
      const angle = tau * pitch * time;
      const index = 0.48 + 2.5 * Math.exp(-time * 20);
      return (0.82 * Math.sin(angle + index * Math.sin(angle * 2)) + 0.28 * Math.sin(angle)) * (1 - position * 0.65);
    };
  }

  function kick(time) {
    const angle = tau * (49 * time + 2.8 * (1 - Math.exp(-time * 55)));
    return Math.sin(angle) * Math.exp(-time * 22);
  }

  function snare(noise, weight) {
    return (time) => (noise() * 0.78 + Math.sin(tau * weight * time) * 0.22) * Math.exp(-time * 31);
  }

  function metallicTap(time) {
    const body = Math.sin(tau * 374 * time) + 0.44 * Math.sin(tau * 611 * time) + 0.22 * Math.sin(tau * 873 * time);
    return body * Math.exp(-time * 13);
  }

  function mutedKeys(note) {
    const pitch = frequency(note);
    return (time, position) => {
      const angle = tau * pitch * time;
      const swell = Math.min(1, time * 40) * (1 - position * 0.76);
      return swell * (0.76 * Math.sin(angle) + 0.25 * Math.sin(angle * 2) + 0.11 * Math.sin(angle * 3 + Math.sin(angle) * 1.7));
    };
  }

  function alarmLead(note) {
    const pitch = frequency(note);
    return (time, position) => {
      const angle = tau * pitch * time;
      const edge = Math.exp(-time * 23);
      return (0.54 * Math.sin(angle) + 0.36 * Math.sin(angle * 2 + edge * 2.1 * Math.sin(angle * 3)) +
        0.16 * Math.sin(angle * 5)) * (1 - position * 0.47);
    };
  }

  function pickedString(note) {
    const pitch = frequency(note);
    return (time) => {
      const angle = tau * pitch * time + 0.14 * Math.sin(tau * 5.6 * time);
      return (0.76 * Math.sin(angle) + 0.28 * Math.sin(angle * 2.002) * Math.exp(-time * 9) +
        0.21 * Math.sin(angle * 3.009) * Math.exp(-time * 17)) * Math.exp(-time * 4.6);
    };
  }

  function stringPad(note) {
    const pitch = frequency(note);
    return (time, position) => {
      const angle = tau * pitch * time;
      const swell = Math.min(1, time * 8, (1 - position) * 8);
      return swell * (0.52 * Math.sin(angle) + 0.28 * Math.sin(angle * 1.004) + 0.23 * Math.sin(angle * 2));
    };
  }

  function cabSynth(note) {
    const pitch = frequency(note);
    return (time, position) => {
      const angle = tau * pitch * time;
      const envelope = Math.min(1, time * 65, (1 - position) * 7);
      const filter = 0.46 + 0.27 * Math.sin(tau * 5.1 * time) + 0.49 * Math.exp(-time * 13);
      const pulse = Math.sin(angle) + filter * (0.44 * Math.sin(angle * 3) + 0.22 * Math.sin(angle * 5)) +
        0.27 * Math.sin(angle * 1.006);
      return envelope * pulse * (0.83 + 0.17 * Math.sin(tau * 12 * time));
    };
  }

  function guitarString(pitch, decay, noise) {
    // The delay loop sustains a plucked string. The averaging filter damps its upper harmonics.
    const delay = sampleRate / pitch - 0.5;
    const lag = Math.floor(delay);
    const fraction = delay - lag;
    const string = new Float32Array(lag + 1);
    for (let i = 0; i < string.length; i++) {
      const position = i / lag;
      const shape = Math.min(position / 0.17, (1 - position) / 0.83);
      string[i] = 0.98 * (shape - 0.5) + 0.29 * noise();
    }
    let cursor = 0;
    let previous = 0;
    return () => {
      const next = (cursor + 1) % string.length;
      const signal = string[next] + (string[cursor] - string[next]) * fraction;
      string[cursor] = (signal + previous) * 0.5 * decay;
      previous = signal;
      cursor = next;
      return signal;
    };
  }

  function rhythmGuitar(note, muted, tuning, noise) {
    const pitch = frequency(note) * tuning;
    const decay = muted ? 0.93 : 0.995;
    const root = guitarString(pitch, decay, noise);
    const fifth = muted ? null : guitarString(pitch * 2 ** (7 / 12), decay, noise);
    const octave = muted ? null : guitarString(pitch * 2, decay, noise);
    let cabinet = 0;
    let low = 0;
    return (time, position) => {
      const powerChord = muted ? 0 : 0.67 * fifth() + 0.34 * octave();
      const pick = 0.12 * noise() * Math.exp(-time * 165);
      const overdrive = (root() + powerChord + pick) * 11;
      const clipped = overdrive / (0.7 + Math.abs(overdrive));
      cabinet += (clipped - cabinet) * (muted ? 0.29 : 0.43);
      low += (cabinet - low) * 0.022;
      const envelope = muted ? Math.exp(-time * 14) : 1 - position * 0.46;
      return (cabinet - low * 0.82) * envelope;
    };
  }

  function breathFlute(note, noise) {
    const pitch = frequency(note);
    let breath = 0;
    return (time, position) => {
      breath += (noise() - breath) * 0.13;
      const bend = 0.48 * Math.sin(tau * 5.3 * time) * Math.min(1, time * 3) - 0.33 * Math.exp(-time * 36);
      const angle = tau * pitch * time + bend;
      const envelope = Math.min(1, time * 19, (1 - position) * 6);
      return envelope * (0.86 * Math.sin(angle) + 0.14 * Math.sin(angle * 2) + 0.26 * breath);
    };
  }

  function metalKick(time) {
    const thump = Math.sin(tau * (50 * time + 2.5 * (1 - Math.exp(-time * 69)))) * Math.exp(-time * 25);
    const snap = Math.sin(tau * (2830 * time - 4100 * time * time)) * Math.exp(-time * 153);
    return 0.86 * thump + 0.29 * snap;
  }

  function metalSnare(noise) {
    let previous = 0;
    return (time) => {
      const grit = noise();
      const wire = (grit - previous * 0.79) * Math.exp(-time * 34);
      previous = grit;
      const shell = Math.sin(tau * 183 * time) + 0.38 * Math.sin(tau * 297 * time);
      return 0.60 * wire + 0.38 * shell * Math.exp(-time * 25);
    };
  }

  function steelStrike(time) {
    const plate = Math.sin(tau * 413 * time) + 0.52 * Math.sin(tau * 713 * time) + 0.26 * Math.sin(tau * 1327 * time);
    return plate * Math.exp(-time * 15);
  }

  function floorTom(time) {
    const angle = tau * (91 * time + 1.7 * (1 - Math.exp(-time * 29)));
    return (Math.sin(angle) + 0.23 * Math.sin(angle * 1.45)) * Math.exp(-time * 14);
  }

  function fanRumble(samples) {
    for (let index = 0; index < samples.length; index++) {
      const turn = tau * index / samples.length;
      const wobble = 0.71 + 0.16 * Math.sin(6 * turn) + 0.12 * Math.sin(17 * turn);
      const rotor = Math.sin(511 * turn) + 0.39 * Math.sin(1022 * turn + 0.7) + 0.26 * Math.sin(513 * turn);
      const air = Math.sin(871 * turn + 1.1 * Math.sin(19 * turn)) + 0.38 * Math.sin(1337 * turn);
      samples[index] = 0.022 * wobble * rotor + 0.009 * air;
    }
  }

  function makeApproach(context) {
    const tick = 15 / 108;
    const track = context.createBuffer(1, Math.round(approachRoots.length * 16 * tick * sampleRate), sampleRate);
    const samples = track.getChannelData(0);
    const noise = noiseGenerator();
    fanRumble(samples);
    for (const [bar, root] of approachRoots.entries()) {
      const base = bar * 16 * tick;
      for (const [step, pitch, duration] of approachBass) {
        write(samples, base + step * tick, duration * tick, 0.30, fmBass(root + pitch));
      }
      for (const [step, note, duration] of approachMotif[bar]) {
        write(samples, base + step * tick, duration * tick, 0.18, mutedKeys(note));
        write(samples, base + (step + 3.5) * tick, duration * tick * 0.82, 0.028, mutedKeys(note));
      }
      for (const step of [0, 7, 10]) write(samples, base + step * tick, 0.15, 0.23, kick);
      for (const step of [4, 12]) write(samples, base + step * tick, 0.095, 0.16, snare(noise, 153));
      for (const step of [2, 6, 11, 14]) {
        write(samples, base + step * tick, 0.048, 0.047, (time) => (noise() - noise()) * Math.exp(-time * 114));
      }
      write(samples, base + (bar % 2 ? 15.5 : 6.5) * tick, 0.48, 0.068, metallicTap);
    }
    return track;
  }

  function makeBoss(context) {
    const tick = 15 / 164;
    const track = context.createBuffer(1, Math.round(bossRoots.length * 16 * tick * sampleRate), sampleRate);
    const samples = track.getChannelData(0);
    const noise = noiseGenerator(0x61b27d);
    for (const [bar, root] of bossRoots.entries()) {
      const base = bar * 16 * tick;
      for (const [step, pitch, duration] of bossBass) {
        write(samples, base + step * tick, duration * tick, 0.33, fmBass(root + pitch));
      }
      for (const [step, note] of bossRiff[bar]) {
        const accent = step === 0 || step === 6 || step === 11;
        write(samples, base + step * tick, (accent ? 1.72 : 0.75) * tick, accent ? 0.25 : 0.17, alarmLead(note));
      }
      for (const step of [0, 3, 6, 8, 11, 14]) write(samples, base + step * tick, 0.115, step % 8 ? 0.17 : 0.31, kick);
      for (const step of [4, 12]) write(samples, base + step * tick, 0.102, 0.25, snare(noise, 211));
      for (const step of [1, 2, 5, 7, 9, 10, 13, 15]) {
        write(samples, base + step * tick, step % 2 ? 0.043 : 0.032, 0.084, (time) =>
          (noise() * 0.57 + Math.sin(tau * 617 * time + 2.8 * Math.sin(tau * 923 * time))) * Math.exp(-time * 101));
      }
      write(samples, base + 14.5 * tick, 0.17, 0.095, (time) => metallicTap(time) * Math.exp(-time * 18));
    }
    return track;
  }

  function makeApproach2(context) {
    const tick = 15 / 120;
    const track = context.createBuffer(1, Math.round(approach2Roots.length * 16 * tick * sampleRate), sampleRate);
    const samples = track.getChannelData(0);
    const noise = noiseGenerator(0x2d10a7);
    fanRumble(samples);
    for (const [bar, root] of approach2Roots.entries()) {
      const base = bar * 16 * tick;
      for (const [step, pitch, duration] of approach2Bass) {
        write(samples, base + step * tick, duration * tick, step % 8 === 0 ? 0.34 : 0.27, fmBass(root + pitch));
      }
      for (const [step, note, duration] of approach2Motif[bar]) {
        write(samples, base + step * tick, duration * tick, 0.17, mutedKeys(note));
        write(samples, base + (step + 3) * tick, duration * tick * 0.72, 0.026, mutedKeys(note));
      }
      for (const step of [0, 6, 8, 11, 14]) {
        write(samples, base + step * tick, 0.14, step % 8 === 0 ? 0.27 : 0.18, kick);
      }
      for (const step of [4, 12]) write(samples, base + step * tick, 0.1, 0.21, snare(noise, 178));
      for (const step of [0, 2, 4, 6, 8, 10, 12, 14]) {
        write(samples, base + step * tick, step % 4 === 2 ? 0.054 : 0.033, step % 4 === 2 ? 0.068 : 0.037,
          (time) => (noise() - noise()) * Math.exp(-time * 104));
      }
      for (const step of [3, 7, 11, 15]) {
        write(samples, base + step * tick, 0.031, 0.025, (time) => noise() * Math.exp(-time * 125));
      }
      write(samples, base + (bar % 2 ? 13.5 : 5.5) * tick, 0.27, 0.065, metallicTap);
      if (bar === 3 || bar === 7) {
        for (const step of [14.5, 15.5]) {
          write(samples, base + step * tick, 0.072, 0.082, snare(noise, bar === 7 ? 146 : 196));
        }
      }
    }
    return track;
  }

  function* makeApproach3(context) {
    const tick = 15 / 126;
    const track = context.createBuffer(1, Math.round(approach3Chords.length * 16 * tick * sampleRate), sampleRate);
    const samples = track.getChannelData(0);
    const noise = noiseGenerator(0x71d2ce);
    for (const [bar, [root, chord]] of approach3Chords.entries()) {
      const base = bar * 16 * tick;
      for (const note of chord) {
        write(samples, base, 16.8 * tick, 0.051, stringPad(note));
      }
      for (const [step, pitch, duration] of approach3Bass) {
        write(samples, base + step * tick, duration * tick, step % 8 === 0 ? 0.31 : 0.22, fmBass(root + pitch));
      }
      yield;
      for (const [step, note, duration] of approach3Motif[bar]) {
        write(samples, base + step * tick, duration * tick, 0.29, pickedString(note));
        write(samples, base + (step + 3) * tick, duration * tick, 0.064, pickedString(note));
      }
      for (const step of [0, 6, 8, 14]) write(samples, base + step * tick, 0.15, 0.27, kick);
      for (const step of [4, 12]) write(samples, base + step * tick, 0.106, 0.17, snare(noise, 153));
      for (const step of [2, 5, 10, 13, 15]) {
        write(samples, base + step * tick, 0.043, 0.053, (time) => (noise() - noise()) * Math.exp(-time * 96));
      }
      const toms = bar % 2 ? [3, 11, 15.5] : [3, 11];
      for (const step of toms) write(samples, base + step * tick, 0.23, 0.14, floorTom);
      yield;
    }
    return track;
  }

  function* makeFinalBoss(context) {
    const tick = 15 / 158;
    const track = context.createBuffer(2, Math.round(finalBossChords.length * 16 * tick * sampleRate), sampleRate);
    const left = track.getChannelData(0);
    const right = track.getChannelData(1);
    const center = new Float32Array(left.length);
    const noise = noiseGenerator(0x87a9f3);
    const guitarNoise = noiseGenerator(0x4ab381);
    for (const [bar, [root, chord]] of finalBossChords.entries()) {
      const base = bar * 16 * tick;
      for (const note of chord) {
        write(center, base, 16.25 * tick, 0.046, stringPad(note));
      }
      for (const [step, pitch, duration] of cabGuitarRiffs[bar % cabGuitarRiffs.length]) {
        const note = root + pitch;
        const at = base + step * tick;
        const muted = duration < 1;
        const level = muted ? 0.31 : 0.39;
        write(left, at, duration * tick, level, rhythmGuitar(note, muted, 0.998, guitarNoise));
        write(right, at + (step % 2 ? 0.009 : 0.005), duration * tick, level,
          rhythmGuitar(note, muted, 1.003, guitarNoise));
        write(center, at, duration * tick, muted ? 0.15 : 0.23, fmBass(note));
      }
      yield;
      for (const [step, note, duration] of cabSynthPhrase[bar]) {
        write(center, base + step * tick, duration * tick, 0.16, cabSynth(note));
        write(center, base + (step + 3) * tick, duration * tick * 0.74, 0.033, cabSynth(note + 12));
      }
      for (const [step, note, duration] of cabFlute[bar]) {
        write(center, base + step * tick, duration * tick, 0.099, breathFlute(note, noise));
        write(right, base + (step + 2.5) * tick, duration * tick, 0.035, breathFlute(note, noise));
      }
      for (const step of [0, 2, 3, 6, 8, 10, 11, 14, 15]) {
        write(center, base + step * tick, 0.13, step % 8 === 0 ? 0.43 : 0.28, metalKick);
      }
      for (const step of [4, 12]) {
        write(center, base + step * tick, 0.16, 0.31, metalSnare(noise));
      }
      for (const step of [0, 3, 6, 8, 11, 13]) {
        write(center, base + step * tick, 0.064, 0.067, (time) => (noise() - noise()) * Math.exp(-time * 89));
      }
      for (const step of [1.5, 9.5, 13.5]) {
        write(step === 9.5 ? left : right, base + step * tick, 0.24, 0.12, steelStrike);
      }
      if (bar % 4 === 3) {
        write(center, base + 13.5 * tick, 0.19, 0.17, floorTom);
        write(center, base + 15 * tick, 0.17, 0.18, floorTom);
      }
      yield;
    }
    // Keep the kick and bass centered while the two guitar takes stay distinct in stereo.
    for (let start = 0; start < center.length; start += sampleRate) {
      const end = Math.min(start + sampleRate, center.length);
      for (let i = start; i < end; i++) {
        const leftTake = left[i];
        const rightTake = right[i];
        left[i] = 0.83 * center[i] + 0.88 * leftTake + 0.21 * rightTake;
        right[i] = 0.83 * center[i] + 0.88 * rightTake + 0.21 * leftTake;
      }
      yield;
    }
    return track;
  }

  const cutsceneBuffers = {
    approach3: makeApproach3,
    finalBoss: makeFinalBoss,
    ending: makeEnding,
  };

  function* makeEnding(context) {
    const duration = 7.5;
    const buffer = context.createBuffer(1, Math.round(duration * sampleRate), sampleRate);
    const samples = buffer.getChannelData(0);
    const noise = noiseGenerator(0x74ab39);
    let rumble = 0;
    write(samples, 0, 1.1, 0.26, (time, position) => {
      rumble += (noise() - rumble) * 0.11;
      const motor = Math.sin(tau * (57 * time - 14 * time * time));
      return (0.74 * motor + 0.36 * rumble) * Math.sin(Math.PI * position) * Math.exp(-time * 3);
    });
    yield;

    const changes = [
      [0.19, 2.3, [37, 49, 56, 64]],
      [1.73, 2.63, [33, 45, 57, 64]],
      [3.49, 4.01, [40, 52, 59, 66, 68]],
    ];
    for (const [at, length, chord] of changes) {
      for (const [index, note] of chord.entries()) {
        const voice = stringPad(note);
        write(samples, at, length, index === 0 ? 0.105 : 0.059, (time, position) =>
          voice(time, position) * (1 - 0.84 * position));
        yield;
      }
    }

    const motif = [[0.88, 68, 0.67], [1.56, 71, 0.48], [2.03, 73, 0.93], [3.08, 71, 0.58], [3.64, 68, 0.71], [4.5, 64, 1.33]];
    for (const [at, note, length] of motif) {
      write(samples, at, length, 0.105, breathFlute(note, noise));
      write(samples, at + 0.28, length * 1.22, 0.027, breathFlute(note, noise));
      write(samples, at + 0.05, length, 0.043, pickedString(note - 12));
      yield;
    }
    return buffer;
  }

  function makeCue(context, event) {
    const duration = {
      engage: 0.31, boost: 0.46, truckHit: 0.28, trafficHit: 0.21, bossHit: 0.37,
      slag: 0.39, repair: 0.29, oil: 0.28, steelSpill: 0.36, win: 0.93, lose: 0.75,
      oilWarning: 0.43, oilDrop: 0.36, relay: 0.38,
      brakeWarning: 0.29, brakeCheck: 0.46, brakeCounter: 0.19,
      rampLaunch: 0.3, rampLand: 0.2, detach: 0.96,
    }[event];
    if (!duration) return null;
    const buffer = context.createBuffer(1, Math.ceil(duration * sampleRate), sampleRate);
    const samples = buffer.getChannelData(0);
    const noise = noiseGenerator();

    if (event === "win" || event === "lose" || event === "engage") {
      const notes = {
        win: [64, 67, 71, 76, 79],
        lose: [67, 64, 60, 59],
        engage: [49, 55],
      }[event];
      const interval = event === "engage" ? 0.1 : 0.125;
      notes.forEach((note, i) => write(samples, i * interval, i === notes.length - 1 ? duration - i * interval : interval,
        event === "lose" ? 0.27 : 0.34, chipTone(note)));
      if (event === "win") write(samples, 0.49, 0.4, 0.19, chipTone(76));
    } else if (event === "oilWarning") {
      for (const [index, note] of [62, 62, 69].entries()) {
        write(samples, index * 0.13, 0.09, 0.23, alarmLead(note));
      }
    } else if (event === "oilDrop") {
      write(samples, 0, 0.075, 0.19, (time) => metallicTap(time) * Math.exp(-time * 35));
      let splash = 0;
      write(samples, 0.035, 0.31, 0.4, (time, position) => {
        splash += (noise() - splash) * 0.15;
        const valve = Math.sin(tau * (117 * time - 98 * time * time)) * Math.exp(-time * 32);
        return (splash * 0.78 + valve * 0.22) * Math.sin(Math.PI * position) ** 1.5;
      });
    } else if (event === "brakeWarning") {
      write(samples, 0, 0.083, 0.28, alarmLead(81));
      write(samples, 0.125, 0.137, 0.25, alarmLead(76));
    } else if (event === "brakeCheck") {
      write(samples, 0, 0.085, 0.13, (time) => metallicTap(time) * Math.exp(-time * 47));
      let chamber = 0;
      write(samples, 0.012, 0.448, 0.54, (time, position) => {
        const grit = noise();
        chamber += (grit - chamber) * 0.23;
        const hiss = 0.66 * (grit - chamber) + 0.34 * chamber;
        const tire = Math.sin(tau * (1030 * time - 755 * time * time) + 1.1 * Math.sin(tau * 63 * time));
        const airRelease = Math.min(1, time * 90) * (1 - position) ** 2.4;
        return airRelease * (hiss + 0.29 * tire * Math.exp(-time * 7));
      });
    } else if (event === "brakeCounter") {
      write(samples, 0, 0.19, 0.18, floorTom);
      write(samples, 0.013, 0.095, 0.087, snare(noise, 136));
    } else if (event === "relay") {
      write(samples, 0, 0.065, 0.13, mutedKeys(76));
      write(samples, 0.13, 0.17, 0.11, mutedKeys(69));
      write(samples, 0.02, 0.1, 0.035, (time) => noise() * Math.exp(-time * 58));
    } else if (event === "rampLaunch") {
      write(samples, 0, 0.095, 0.12, metallicTap);
      let air = 0;
      write(samples, 0.02, 0.28, 0.34, (_, position) => {
        air += (noise() - air) * 0.1;
        return air * Math.sin(Math.PI * position);
      });
    } else if (event === "rampLand") {
      write(samples, 0, 0.17, 0.34, kick);
      write(samples, 0.016, 0.13, 0.18, snare(noise, 110));
    } else if (event === "detach") {
      write(samples, 0, 0.2, 0.32, metallicTap);
      write(samples, 0.08, 0.26, 0.31, snare(noise, 112));
      write(samples, 0.17, 0.33, 0.4, floorTom);
      let rumble = 0;
      write(samples, 0.2, 0.76, 0.39, (time, position) => {
        rumble += (noise() - rumble) * 0.18;
        const scrape = Math.sin(tau * (91 * time - 27 * time * time));
        return (0.63 * rumble + 0.37 * scrape) * Math.exp(-position * 4) *
          (0.57 + 0.43 * Math.sin(tau * (19 * time - 5 * time * time)) ** 2);
      });
    } else if (event === "boost") {
      write(samples, 0, duration, 0.43, (time, position) => {
        const angle = tau * (144 * time + 770 * time * time);
        const grit = noise() * 0.18 * Math.exp(-time * 11);
        return (Math.sin(angle + Math.sin(angle * 1.5)) * 0.62 + grit) * Math.sin(Math.PI * position);
      });
    } else if (event === "slag") {
      let grit = 0;
      write(samples, 0, duration, 0.58, (time) => {
        const spark = noise();
        grit += (spark - grit) * 0.28;
        const chatter = 0.58 + 0.42 * Math.sin(tau * (29 * time - 16 * time * time)) ** 2;
        return (0.65 * grit + 0.48 * spark) * Math.exp(-time * 9) * chatter;
      });
    } else if (event === "oil") {
      let wash = 0;
      write(samples, 0, duration, 0.42, (time, position) => {
        wash += (noise() - wash) * 0.19;
        const glide = Math.sin(tau * (390 * time - 580 * time * time));
        return (wash * 0.36 + glide * 0.28) * Math.sin(Math.PI * position) ** 2;
      });
    } else if (event === "repair" || event === "steelSpill") {
      const pitchScale = event === "steelSpill" ? 1.65 : 1;
      for (const [at, pitch, level] of [[0, 77, 0.39], [0.07, 53, 0.53], [0.15, 69, 0.37]]) {
        write(samples, at, 0.13, level, (time) =>
          (0.69 * Math.sin(tau * pitch * pitchScale * time) + 0.34 * noise()) * Math.exp(-time * 32));
      }
    } else {
      const solid = event === "bossHit";
      const light = event === "trafficHit";
      const resonance = solid ? 557 : light ? 316 : 190;
      write(samples, 0, duration, solid ? 0.68 : light ? 0.36 : 0.52, (time) => {
        const thud = Math.sin(tau * (55 * time + 3 * (1 - Math.exp(-time * 46)))) * Math.exp(-time * 33);
        const crack = noise() * Math.exp(-time * (solid ? 27 : 48));
        const ring = Math.sin(tau * resonance * time + Math.sin(tau * 271 * time) * 2) * Math.exp(-time * 17);
        return 0.52 * thud + 0.65 * crack + (solid ? 0.53 : 0.22) * ring;
      });
    }
    return buffer;
  }

  function makeAsphaltSlide(context) {
    const buffer = context.createBuffer(1, sampleRate * 2, sampleRate);
    const samples = buffer.getChannelData(0);
    const noise = noiseGenerator(0x7143);
    for (let i = 0; i < samples.length; i++) samples[i] = noise();
    let fast = 0;
    let mid = 0;
    let soft = 0;
    let low = 0;
    function rubber(input) {
      fast += (input - fast) * 0.36;
      mid += (fast - mid) * 0.22;
      soft += (mid - soft) * 0.16;
      low += (soft - low) * 0.05;
      return (soft - low) * 2.7 + (mid - soft) * 0.58;
    }
    // Prime the filters from the end of the loop to keep its join quiet.
    for (let i = samples.length - 512; i < samples.length; i++) rubber(samples[i]);
    for (let i = 0; i < samples.length; i++) samples[i] = rubber(samples[i]);
    return buffer;
  }

  function create() {
    let context;
    let master;
    let tracks;
    let gravelNoise;
    let asphaltSlide;
    let transport;
    let offset = 0;
    let nextStart = 0;
    let mode = "ready";
    let phase = "approach";
    let stageIndex = 0;
    let bossPhase = 1;
    let muted = false;
    let unavailable = false;
    const pendingBuffers = {};
    const cues = new Map();
    const cueVoices = new Set();

    function musicKind() {
      if (phase === "boss") return stageIndex === 2 && bossPhase === 2 ? "finalBoss" : "boss";
      return approachKinds[stageIndex] ?? "approach";
    }

    function unlock() {
      if (unavailable) return;
      if (!context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        try {
          context = new AudioContext();
          master = context.createGain();
          master.gain.value = muted ? 0 : 0.76;
          const compressor = context.createDynamicsCompressor();
          compressor.threshold.value = -13;
          compressor.ratio.value = 3;
          compressor.attack.value = 0.003;
          compressor.release.value = 0.1;
          master.connect(compressor).connect(context.destination);
        } catch {
          unavailable = true;
          context = null;
          return;
        }
      }
      if (context.state !== "running") context.resume().catch(() => {});
      if (mode === "running") startTransport();
    }

    function setMuted(value) {
      muted = value;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.76, context.currentTime, 0.012);
    }

    function oscillator(type, destination, when) {
      const source = context.createOscillator();
      source.type = type;
      source.connect(destination);
      source.start(when);
      return source;
    }

    function loop(buffer, destination, when, position = 0) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(destination);
      source.start(when, position);
      return source;
    }

    function startMusic(running, kind, when, position, fade = 0) {
      const gain = context.createGain();
      const level = musicLevels[kind];
      gain.gain.value = fade ? 0 : level;
      if (fade) {
        gain.gain.setValueAtTime(0, when);
        gain.gain.linearRampToValueAtTime(level, when + fade);
      }
      gain.connect(running.musicBus);
      const source = loop(tracks[kind], gain, when, position);
      const voice = { source, gain, kind, when, position };
      running.voices.add(voice);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        running.voices.delete(voice);
      };
      running.score = voice;
    }

    // Prepare new scores in cutscene frames so synthesis stays off the first driving or ending frame.
    function buildBuffer(kind, complete) {
      const builder = pendingBuffers[kind] ??= cutsceneBuffers[kind](context);
      let progress;
      do {
        progress = builder.next();
      } while (complete && !progress.done);
      if (!progress.done) return null;
      delete pendingBuffers[kind];
      return progress.value;
    }

    function buildMusic(kind, complete = true) {
      if (tracks[kind]) return;
      const track = kind === "approach2" ? makeApproach2(context) : buildBuffer(kind, complete);
      if (track) tracks[kind] = track;
    }

    function changeMusic(kind) {
      buildMusic(kind);
      const previous = transport.score;
      const when = Math.max(context.currentTime + 0.006, transport.when);
      previous.gain.gain.cancelScheduledValues(when);
      previous.gain.gain.setValueAtTime(previous.gain.gain.value, when);
      previous.gain.gain.linearRampToValueAtTime(0, when + crossfade);
      previous.source.stop(when + crossfade);
      offset = 0;
      startMusic(transport, kind, when, offset, crossfade);
    }

    function startTransport() {
      if (!context || transport) return;
      if (!tracks) {
        tracks = { approach: makeApproach(context), boss: makeBoss(context) };
        asphaltSlide = makeAsphaltSlide(context);
        gravelNoise = context.createBuffer(1, sampleRate, sampleRate);
        const noise = noiseGenerator();
        const samples = gravelNoise.getChannelData(0);
        let tread = 0;
        let low = 0;
        for (let i = 0; i < samples.length; i++) {
          tread += (noise() - tread) * 0.24;
          low += (tread - low) * 0.018;
          const pulse = 0.86 + 0.14 * Math.cos(tau * 17 * i / sampleRate);
          samples[i] = (tread - low) * pulse;
        }
      }
      const kind = musicKind();
      buildMusic(kind);
      const when = Math.max(context.currentTime + 0.01, nextStart);
      const gate = context.createGain();
      gate.connect(master);
      gate.gain.value = 0;
      gate.gain.setTargetAtTime(1, when, 0.014);

      const musicBus = context.createGain();
      musicBus.connect(gate);

      const motorFilter = context.createBiquadFilter();
      motorFilter.type = "lowpass";
      motorFilter.frequency.value = 290;
      const motorGain = context.createGain();
      motorGain.gain.value = 0.016;
      motorFilter.connect(motorGain).connect(gate);
      const motor = oscillator("sawtooth", motorFilter, when);
      const sub = oscillator("triangle", motorFilter, when);
      motor.frequency.value = 58;
      sub.frequency.value = 29;

      const tireFilter = context.createBiquadFilter();
      tireFilter.type = "bandpass";
      tireFilter.Q.value = 0.7;
      tireFilter.frequency.value = 830;
      const tireGain = context.createGain();
      tireGain.gain.value = 0;
      tireFilter.connect(tireGain).connect(gate);
      const tire = loop(gravelNoise, tireFilter, when);
      const slideGain = context.createGain();
      slideGain.gain.value = 0;
      slideGain.connect(gate);
      const slide = loop(asphaltSlide, slideGain, when);

      transport = { gate, when, musicBus, motor, sub, motorFilter, motorGain, tireGain, slide, slideGain, voices: new Set(),
        sources: [motor, sub, tire, slide], nodes: [gate, musicBus, motorFilter, motorGain, tireFilter, tireGain, slideGain] };
      startMusic(transport, kind, when, offset);
    }

    function stopTransport(remember, fade = 0.03) {
      if (!transport) return;
      const previous = transport;
      transport = null;
      const now = context.currentTime;
      const { score } = previous;
      if (remember) offset = (score.position + Math.max(0, now - score.when)) % tracks[score.kind].duration;
      const end = now + fade;
      nextStart = end;
      previous.gate.gain.cancelScheduledValues(now);
      previous.gate.gain.setTargetAtTime(0, now, fade / 6);
      previous.sources[0].onended = () => {
        for (const node of [...previous.sources, ...previous.nodes]) node.disconnect();
      };
      for (const source of previous.sources) source.stop(end);
      for (const voice of previous.voices) voice.source.stop(end);
    }

    function clearCues() {
      for (const source of cueVoices) source.stop();
      cueVoices.clear();
    }

    function begin() {
      stopTransport(false);
      clearCues();
      offset = 0;
    }

    function setScene(nextMode, nextPhase, nextStageIndex = 0, nextBossPhase = 1) {
      const previousKind = musicKind();
      mode = nextMode;
      phase = nextPhase;
      stageIndex = nextStageIndex;
      bossPhase = nextBossPhase;
      const kind = musicKind();
      if (previousKind !== kind) offset = 0;
      if (mode === "running") {
        startTransport();
        if (transport && transport.score.kind !== kind) changeMusic(kind);
      } else {
        const fadingOut = mode === "transition" || mode === "detaching" || mode === "ending";
        stopTransport(mode === "paused", fadingOut ? crossfade : 0.03);
        if (tracks && stageIndex === 2) {
          if (mode === "transition") buildMusic("approach3", false);
          if (mode === "detaching") {
            buildMusic("finalBoss", false);
            if (tracks.finalBoss && !cues.has("ending")) {
              const ending = buildBuffer("ending", false);
              if (ending) cues.set("ending", ending);
            }
          }
        }
        if (mode === "paused" || mode === "ready") clearCues();
      }
    }

    function update({ speed, throttle, scrub, offRoad }) {
      if (!transport) return;
      const now = context.currentTime;
      const ratio = Math.min(speed / 68, 1.18);
      const pitch = 58 + ratio * 124 + throttle * (12 + 10 * ratio);
      transport.motor.frequency.setTargetAtTime(pitch, now, 0.06);
      transport.sub.frequency.setTargetAtTime(pitch * 0.5, now, 0.06);
      transport.motorFilter.frequency.setTargetAtTime(260 + ratio * 560 + throttle * 220, now, 0.07);
      transport.motorGain.gain.setTargetAtTime(0.012 + 0.021 * ratio + 0.025 * throttle, now, 0.06);
      transport.tireGain.gain.setTargetAtTime(offRoad ? scrub * 0.17 : 0, now, 0.043);
      transport.slide.playbackRate.setTargetAtTime(0.92 + ratio * 0.16 + scrub * 0.08, now, 0.055);
      transport.slideGain.gain.setTargetAtTime(offRoad ? 0 : scrub ** 1.35 * 0.15, now, 0.028);
    }

    function play(event) {
      if (!context || muted || mode === "paused" || mode === "ready") return;
      if (!cues.has(event)) cues.set(event, event === "ending" ? buildBuffer(event, true) : makeCue(context, event));
      const buffer = cues.get(event);
      if (!buffer) return;
      const now = context.currentTime;
      if (transport && musicDuckEvents.has(event)) {
        const volume = transport.musicBus.gain;
        volume.cancelScheduledValues(now);
        volume.setValueAtTime(volume.value, now);
        volume.setTargetAtTime(0.55, now, 0.015);
        volume.setTargetAtTime(1, now + 0.15, 0.09);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(master);
      source.onended = () => {
        source.disconnect();
        cueVoices.delete(source);
      };
      cueVoices.add(source);
      source.start(now + (event === "win" ? 0.13 : 0));
    }

    return { unlock, setMuted, begin, setScene, update, play };
  }

  game.audio = { create };
})();

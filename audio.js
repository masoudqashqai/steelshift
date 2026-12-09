(() => {
  "use strict";

  const game = window.Steelshift;
  const sampleRate = 24000;
  const beat = 60 / 144;
  const tick = beat / 4;
  const measure = beat * 4;
  const bars = 8;
  const tau = Math.PI * 2;
  const frequency = (note) => 440 * 2 ** ((note - 69) / 12);
  const roots = [40, 43, 36, 35, 40, 43, 36, 35];
  const chords = [[52, 55, 59], [55, 59, 62], [48, 52, 55], [47, 51, 54]];
  const melody = [
    [[0, 76, 2], [3, 79, 2], [6, 81, 3], [10, 79, 2], [13, 74, 2]],
    [[0, 74, 3], [4, 76, 2], [7, 79, 3], [12, 83, 3]],
    [[0, 84, 3], [4, 83, 2], [7, 79, 2], [10, 76, 3], [14, 74, 2]],
    [[0, 75, 4], [6, 78, 2], [9, 81, 2], [12, 78, 2], [15, 75, 1]],
    [[0, 76, 3], [4, 79, 2], [7, 83, 3], [11, 81, 2], [14, 79, 2]],
    [[0, 74, 3], [4, 79, 2], [7, 81, 2], [10, 83, 2], [13, 86, 3]],
    [[0, 84, 3], [4, 83, 2], [7, 79, 2], [10, 76, 3], [14, 79, 2]],
    [[0, 78, 3], [4, 75, 2], [7, 71, 3], [11, 75, 2], [14, 78, 2]],
  ];
  const bassLine = [[0, 0, 2.6], [3, 12, 0.75], [4, 0, 1.8], [7, 7, 0.85],
    [8, 0, 2.4], [11, 12, 0.8], [12, 0, 1.8], [14, 7, 1.35]];

  function noiseGenerator() {
    let seed = 0x5ca11ab;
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

  function percussion(samples, base, note, noise) {
    for (const step of [0, 6, 8, 11]) write(samples, base + step * tick, 0.17, 0.27, kick);
    for (const step of [4, 12]) {
      write(samples, base + step * tick, 0.125, 0.21, (time) =>
        (noise() * 0.78 + Math.sin(tau * 172 * time) * 0.22) * Math.exp(-time * 28));
    }
    for (const step of [2, 5, 7, 10, 14, 15]) {
      write(samples, base + step * tick, step === 14 ? 0.086 : 0.042, 0.054, (time) =>
        (noise() - noise()) * Math.exp(-time * 105));
    }
    write(samples, base + 15.5 * tick, 0.075, 0.052, (time) =>
      Math.sin(tau * frequency(note + 24) * time + Math.sin(tau * 391 * time) * 2.5) * Math.exp(-time * 52));
  }

  function makeMusic(context) {
    const frames = Math.round(bars * measure * sampleRate);
    const score = context.createBuffer(1, frames, sampleRate);
    const pressure = context.createBuffer(1, frames, sampleRate);
    const scoreData = score.getChannelData(0);
    const pressureData = pressure.getChannelData(0);
    const noise = noiseGenerator();
    roots.forEach((root, bar) => {
      const base = bar * measure;
      percussion(scoreData, base, root, noise);
      for (const [step, note, duration] of bassLine) {
        write(scoreData, base + step * tick, duration * tick, 0.29, fmBass(root + note));
      }
      for (const [step, note, duration] of melody[bar]) {
        const voice = chipTone(note);
        write(scoreData, base + step * tick, duration * tick * 0.9, 0.175, voice);
        write(scoreData, base + (step + 3) * tick, duration * tick * 0.82, 0.023, voice);
      }
      for (const step of [2, 10, 13]) {
        for (const note of chords[bar % chords.length]) {
          write(scoreData, base + step * tick, 1.5 * tick, 0.047, (time, position) => {
            const angle = tau * frequency(note) * time;
            return (Math.sin(angle) + 0.36 * Math.sin(angle * 3)) * (1 - position);
          });
        }
      }
      for (const step of [0, 4, 8, 12]) write(pressureData, base + step * tick, 0.16, 0.22, kick);
      for (const step of [1, 5, 9, 13, 15]) {
        write(pressureData, base + step * tick, 0.08, 0.14, (time) =>
          (noise() * 0.45 + Math.sin(tau * 674 * time + 2.4 * Math.sin(tau * 927 * time))) * Math.exp(-time * 68));
      }
      for (const step of [2, 6, 10, 14]) {
        write(pressureData, base + step * tick, 1.23 * tick, 0.24, fmBass(root - 12));
      }
    });
    return [score, pressure];
  }

  function makeCue(context, event) {
    const duration = { engage: 0.36, boost: 0.46, truckHit: 0.28, bossHit: 0.37, win: 0.93, lose: 0.75 }[event];
    if (!duration) return null;
    const buffer = context.createBuffer(1, Math.ceil(duration * sampleRate), sampleRate);
    const samples = buffer.getChannelData(0);
    const noise = noiseGenerator();

    if (event === "win" || event === "lose" || event === "engage") {
      const notes = {
        win: [64, 67, 71, 76, 79],
        lose: [67, 64, 60, 59],
        engage: [52, 64],
      }[event];
      const interval = event === "engage" ? 0.1 : 0.125;
      notes.forEach((note, i) => write(samples, i * interval, i === notes.length - 1 ? duration - i * interval : interval,
        event === "lose" ? 0.27 : 0.34, chipTone(note)));
      if (event === "win") write(samples, 0.49, 0.4, 0.19, chipTone(76));
    } else if (event === "boost") {
      write(samples, 0, duration, 0.43, (time, position) => {
        const angle = tau * (144 * time + 770 * time * time);
        const grit = noise() * 0.18 * Math.exp(-time * 11);
        return (Math.sin(angle + Math.sin(angle * 1.5)) * 0.62 + grit) * Math.sin(Math.PI * position);
      });
    } else {
      const solid = event === "bossHit";
      write(samples, 0, duration, solid ? 0.61 : 0.52, (time) => {
        const thud = Math.sin(tau * (55 * time + 3 * (1 - Math.exp(-time * 46)))) * Math.exp(-time * 33);
        const crack = noise() * Math.exp(-time * (solid ? 27 : 48));
        const ring = Math.sin(tau * (solid ? 557 : 190) * time + Math.sin(tau * 271 * time) * 2) * Math.exp(-time * 17);
        return 0.52 * thud + 0.65 * crack + (solid ? 0.53 : 0.22) * ring;
      });
    }
    return buffer;
  }

  function create() {
    let context;
    let master;
    let tracks;
    let scrubNoise;
    let transport;
    let offset = 0;
    let nextStart = 0;
    let mode = "ready";
    let phase = "approach";
    let muted = false;
    let unavailable = false;
    const cues = new Map();
    const cueVoices = new Set();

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

    function startTransport() {
      if (!context || transport) return;
      if (!tracks) {
        tracks = makeMusic(context);
        scrubNoise = context.createBuffer(1, sampleRate, sampleRate);
        const noise = noiseGenerator();
        const samples = scrubNoise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = noise();
      }
      const when = Math.max(context.currentTime + 0.01, nextStart);
      const gate = context.createGain();
      gate.connect(master);
      gate.gain.value = 0;
      gate.gain.setTargetAtTime(1, when, 0.014);

      const music = context.createGain();
      const boss = context.createGain();
      music.gain.value = 0.49;
      boss.gain.value = phase === "boss" ? 0.48 : 0;
      music.connect(gate);
      boss.connect(gate);
      const score = loop(tracks[0], music, when, offset);
      const pressure = loop(tracks[1], boss, when, offset);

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
      tireFilter.Q.value = 1.65;
      tireFilter.frequency.value = 1830;
      const tireGain = context.createGain();
      tireGain.gain.value = 0;
      tireFilter.connect(tireGain).connect(gate);
      const tire = loop(scrubNoise, tireFilter, when);

      transport = { gate, when, boss, motor, sub, motorFilter, motorGain, tireGain,
        sources: [score, pressure, motor, sub, tire], nodes: [gate, music, boss, motorFilter, motorGain, tireFilter, tireGain] };
    }

    function stopTransport(remember) {
      if (!transport) return;
      const previous = transport;
      transport = null;
      const now = context.currentTime;
      if (remember) offset = (offset + Math.max(0, now - previous.when)) % tracks[0].duration;
      const end = now + 0.03;
      nextStart = end;
      previous.gate.gain.cancelScheduledValues(now);
      previous.gate.gain.setTargetAtTime(0, now, 0.005);
      previous.sources[0].onended = () => {
        for (const node of [...previous.sources, ...previous.nodes]) node.disconnect();
      };
      for (const source of previous.sources) source.stop(end);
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

    function setScene(nextMode, nextPhase) {
      const changed = phase !== nextPhase;
      mode = nextMode;
      phase = nextPhase;
      if (mode === "running") {
        startTransport();
        if (transport && changed) transport.boss.gain.setTargetAtTime(phase === "boss" ? 0.48 : 0, context.currentTime, 0.13);
      } else {
        stopTransport(mode === "paused");
        if (mode === "paused" || mode === "ready") clearCues();
      }
    }

    function update({ speed, throttle, scrub }) {
      if (!transport) return;
      const now = context.currentTime;
      const ratio = Math.min(speed / 68, 1.18);
      const pitch = 58 + ratio * 124 + throttle * (12 + 10 * ratio);
      transport.motor.frequency.setTargetAtTime(pitch, now, 0.06);
      transport.sub.frequency.setTargetAtTime(pitch * 0.5, now, 0.06);
      transport.motorFilter.frequency.setTargetAtTime(260 + ratio * 560 + throttle * 220, now, 0.07);
      transport.motorGain.gain.setTargetAtTime(0.013 + 0.024 * ratio + 0.028 * throttle, now, 0.06);
      transport.tireGain.gain.setTargetAtTime(scrub * 0.14, now, 0.05);
    }

    function play(event) {
      if (!context || muted || mode === "paused" || mode === "ready") return;
      if (!cues.has(event)) cues.set(event, makeCue(context, event));
      const buffer = cues.get(event);
      if (!buffer) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(master);
      source.onended = () => {
        source.disconnect();
        cueVoices.delete(source);
      };
      cueVoices.add(source);
      source.start(context.currentTime + (event === "win" ? 0.13 : 0));
    }

    return { unlock, setMuted, begin, setScene, update, play };
  }

  game.audio = { create };
})();

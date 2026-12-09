(() => {
  "use strict";

  const game = window.Steelshift;
  const config = game.config;
  const shoulderLimit = config.roadHalfWidth + 4.5;
  const impactTime = 0.45;
  const bossCruiseSpeed = config.target.speed + 3;
  const rearClosingSpeed = 7;
  const rearAlignment = 1.4;
  const hitCooldown = 0.8;
  const laneChangeStart = 4.3;
  const laneChangeDuration = 1.35;
  const laneWarningLead = 1.15;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function createState() {
    return {
      mode: "ready",
      phase: "approach",
      player: { x: 0, z: 0, speed: 0, steer: 0, offRoad: false, hitTimer: 0 },
      target: { ...config.target },
      trucks: config.trucks.map((truck) => ({ ...truck })),
      boss: {
        hp: config.encounter.health,
        timeLeft: config.encounter.duration,
        engagedCue: 0,
        hitFlash: 0,
        warning: 0,
        disabled: false,
        latched: false,
        cooldown: 0,
        stagger: 0,
        laneFrom: config.target.x,
        laneTo: -config.target.x,
      },
      failure: null,
      events: [],
      elapsed: 0,
      boost: config.boost ? { ...config.boost, collected: false } : null,
      boostTime: 0,
    };
  }

  function drive(player, input, dt, speedBonus) {
    const speedRatio = player.speed / config.maxSpeed;
    const segment = config.segments[Math.floor(player.z / config.segmentLength)];
    const curve = segment?.curve ?? 0;
    const drag = 1.2 + player.speed * 0.045;
    const engine = input.throttle * (12.5 - 4.1 * Math.min(1, speedRatio));
    const braking = input.brake * 19;
    const terrainDrag = player.offRoad ? Math.max(0, player.speed - 18) * 0.82 : 0;
    const speedLimit = config.maxSpeed + speedBonus;
    const excessSpeed = Math.max(0, player.speed - speedLimit);
    const speedRecovery = excessSpeed > 0 ? 8 + excessSpeed * 0.45 : 0;

    const acceleration = engine - drag - braking - terrainDrag - speedRecovery;
    player.speed = clamp(player.speed + acceleration * dt, 0, Math.max(speedLimit, player.speed));
    player.steer += clamp(input.steer - player.steer, -8 * dt, 8 * dt);

    const steeringSpeed = Math.min(11, player.speed * 0.2);
    const bendDrift = curve * Math.min(1, speedRatio) ** 2 * 3.8;
    player.x = clamp(player.x + (player.steer * steeringSpeed - bendDrift) * dt, -shoulderLimit, shoulderLimit);
    player.z += player.speed * dt;
  }

  function resolveTruckContact(state, obstacle, previousX, previousZ) {
    const { player } = state;
    const sideClearance = (config.vehicles.player.width + config.vehicles.truck.width) / 2;
    const endClearance = (config.vehicles.player.length + config.vehicles.truck.length) / 2;
    const lateralGap = player.x - obstacle.x;
    const longitudinalGap = player.z - obstacle.z;

    if (Math.abs(lateralGap) >= sideClearance || Math.abs(longitudinalGap) >= endClearance) return;

    const previousGap = previousZ - obstacle.z;
    const sideOverlap = sideClearance - Math.abs(lateralGap);
    const endOverlap = endClearance - Math.abs(longitudinalGap);
    const fromBehind = previousGap <= 0 && endOverlap <= sideOverlap;

    if (fromBehind) {
      player.z = obstacle.z - endClearance;
    } else {
      const direction = Math.sign(previousX - obstacle.x) || Math.sign(lateralGap) || -Math.sign(obstacle.x) || 1;
      player.x = clamp(obstacle.x + direction * sideClearance, -shoulderLimit, shoulderLimit);
    }

    if (player.hitTimer <= 0) {
      const impactSpeed = player.speed * 0.67;
      player.speed = fromBehind ? Math.min(impactSpeed, obstacle.speed * 0.9) : impactSpeed;
      player.hitTimer = impactTime;
      state.events.push("truckHit");
    }
  }

  function collectBoost(state, previousX, previousZ) {
    const { player, boost } = state;
    if (!boost || boost.collected || boost.z <= previousZ || boost.z > player.z) return;

    const fraction = (boost.z - previousZ) / (player.z - previousZ);
    const crossingX = previousX + (player.x - previousX) * fraction;
    if (Math.abs(crossingX - boost.x) > boost.radius) return;

    boost.collected = true;
    state.boostTime = boost.duration;
    player.speed = Math.min(config.maxSpeed + boost.speedBonus, player.speed + boost.speedBonus);
    state.events.push("boost");
  }

  function engage(state) {
    const { boss, target } = state;
    state.phase = "boss";
    boss.engagedCue = 1.4;
    boss.laneFrom = target.x;
    boss.laneTo = target.x > 0 ? -Math.abs(config.target.x) : Math.abs(config.target.x);
    state.events.push("engage");
  }

  function advanceTarget(state, dt) {
    const { boss, target } = state;
    if (state.phase === "boss") {
      boss.timeLeft = Math.max(0, boss.timeLeft - dt);
      boss.engagedCue = Math.max(0, boss.engagedCue - dt);
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      boss.cooldown = Math.max(0, boss.cooldown - dt);
      boss.stagger = Math.max(0, boss.stagger - dt);
      target.speed = Math.min(bossCruiseSpeed, target.speed + (boss.stagger > 0 ? 1.4 : 5.2) * dt);

      const encounterTime = config.encounter.duration - boss.timeLeft;
      const change = clamp((encounterTime - laneChangeStart) / laneChangeDuration, 0, 1);
      const blend = change * change * (3 - 2 * change);
      target.x = boss.laneFrom + (boss.laneTo - boss.laneFrom) * blend;
      const signaling = encounterTime >= laneChangeStart - laneWarningLead && change < 1;
      boss.warning = signaling ? Math.sign(boss.laneTo - boss.laneFrom) : 0;
    }
    target.z += target.speed * dt;
    if (state.phase === "approach") target.z = Math.min(config.engagementDeadline, target.z);
  }

  function damageBoss(state) {
    const { boss, player, target } = state;
    if (state.phase === "approach") engage(state);
    boss.hp -= 1;
    boss.cooldown = hitCooldown;
    boss.stagger = 0.85;
    boss.hitFlash = 0.55;
    player.hitTimer = Math.max(impactTime, player.hitTimer);
    target.speed = Math.max(32, target.speed - 5.8);
    player.speed = Math.min(player.speed, target.speed - 9.5);
    state.events.push("bossHit");

    if (boss.hp === 0) {
      boss.disabled = true;
      boss.warning = 0;
      target.speed = 0;
      state.mode = "won";
      state.events.push("win");
    }
  }

  function resolveBossContact(state, previousX, previousGap) {
    const { boss, player, target } = state;
    const sideClearance = (config.vehicles.player.width + config.vehicles.target.width) / 2;
    const endClearance = (config.vehicles.player.length + config.vehicles.target.length) / 2;
    const lateralGap = player.x - target.x;
    const gap = target.z - player.z;
    const sideOverlap = sideClearance - Math.abs(lateralGap);
    const endOverlap = endClearance - Math.abs(gap);

    if (sideOverlap <= 0 || endOverlap <= 0) {
      if (sideOverlap < -0.3 || endOverlap < -1.25) boss.latched = false;
      return;
    }

    const newContact = !boss.latched;
    boss.latched = true;
    const endContact = endOverlap <= sideOverlap;
    const rearContact = gap >= 0 && endContact;
    const closingSpeed = player.speed - target.speed;

    if (endContact) {
      player.z = target.z + (rearContact ? -endClearance : endClearance);
    } else {
      const side = Math.sign(previousX - target.x) || Math.sign(lateralGap) || 1;
      player.x = clamp(target.x + side * sideClearance, -shoulderLimit, shoulderLimit);
    }

    if (newContact && boss.cooldown === 0 && rearContact && previousGap >= endClearance - 1e-8 &&
        Math.abs(lateralGap) <= rearAlignment && closingSpeed >= rearClosingSpeed) {
      damageBoss(state);
    } else if (rearContact && closingSpeed > 0) {
      player.speed = Math.min(player.speed, Math.max(0, target.speed - 4.5));
    }
  }

  function lose(state, failure) {
    state.failure = failure;
    state.mode = "lost";
    state.events.push("lose");
  }

  function step(state, input, dt) {
    if (state.mode !== "running") return;

    const { boss, player, target, trucks } = state;
    const approach = state.phase === "approach";
    const timeToLimit = approach ? Math.max(0, (config.engagementDeadline - target.z) / target.speed) : boss.timeLeft;
    const duration = Math.min(dt, timeToLimit);
    const previousX = player.x;
    const previousZ = player.z;
    const previousGap = target.z - player.z;
    const speedBonus = state.boostTime > 0 ? state.boost.speedBonus : 0;

    player.hitTimer = Math.max(0, player.hitTimer - duration);
    drive(player, input, duration, speedBonus);
    state.boostTime = Math.max(0, state.boostTime - duration);
    advanceTarget(state, duration);
    for (const truck of trucks) {
      truck.z += truck.speed * duration;
      resolveTruckContact(state, truck, previousX, previousZ);
    }
    resolveBossContact(state, previousX, previousGap);
    collectBoost(state, previousX, previousZ);
    player.offRoad = Math.abs(player.x) > config.roadHalfWidth;
    state.elapsed += duration;

    if (state.phase === "approach") {
      const gap = target.z - player.z;
      if (gap >= 0 && gap <= config.encounter.range) {
        engage(state);
      } else if (timeToLimit <= dt) {
        lose(state, "approach");
      }
    } else if (!approach && state.mode === "running" && timeToLimit <= dt) {
      lose(state, "timeout");
    }
  }

  game.simulation = { createState, step };
})();

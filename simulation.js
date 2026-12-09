(() => {
  "use strict";

  const game = window.Steelshift;
  const config = game.config;
  const shoulderLimit = config.roadHalfWidth + 4.5;
  const minimumGap = 6;
  const maximumGap = 36;
  const lateralTolerance = 2.5;
  const holdDrain = 1.6;
  const impactTime = 0.45;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function createState() {
    return {
      mode: "ready",
      player: { x: 0, z: 0, speed: 0, steer: 0, offRoad: false, hitTimer: 0 },
      target: { ...config.target },
      trucks: config.trucks.map((truck) => ({ ...truck })),
      hold: 0,
      inRange: false,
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

  function resolveContact(player, obstacle, dimensions, previousX, previousZ) {
    const sideClearance = (config.vehicles.player.width + dimensions.width) / 2;
    const endClearance = (config.vehicles.player.length + dimensions.length) / 2;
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
  }

  function step(state, input, dt) {
    if (state.mode !== "running") return;

    const { player, target, trucks } = state;
    const timeToExit = Math.max(0, (config.length - target.z) / target.speed);
    const duration = Math.min(dt, timeToExit);
    const previousX = player.x;
    const previousZ = player.z;
    const speedBonus = state.boostTime > 0 ? state.boost.speedBonus : 0;

    player.hitTimer = Math.max(0, player.hitTimer - duration);
    drive(player, input, duration, speedBonus);
    state.boostTime = Math.max(0, state.boostTime - duration);
    target.z = Math.min(config.length, target.z + target.speed * duration);
    for (const truck of trucks) {
      truck.z += truck.speed * duration;
      resolveContact(player, truck, config.vehicles.truck, previousX, previousZ);
    }
    resolveContact(player, target, config.vehicles.target, previousX, previousZ);
    collectBoost(state, previousX, previousZ);
    player.offRoad = Math.abs(player.x) > config.roadHalfWidth;
    state.elapsed += duration;

    const gap = target.z - player.z;
    state.inRange = gap >= minimumGap && gap <= maximumGap && Math.abs(target.x - player.x) <= lateralTolerance;
    state.hold = clamp(state.hold + (state.inRange ? duration : -duration * holdDrain), 0, config.holdSeconds);

    if (state.hold >= config.holdSeconds - 1e-9) {
      state.hold = config.holdSeconds;
      state.mode = "won";
    } else if (timeToExit <= dt) {
      state.mode = "lost";
    }
  }

  game.simulation = { createState, step };
})();

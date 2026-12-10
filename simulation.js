(() => {
  "use strict";

  const game = window.Steelshift;
  const impactTime = 0.45;
  const flankGap = 3;
  const rearClosingSpeed = 4.5;
  const rearReboundSpeed = rearClosingSpeed + 1.5;
  const rearAlignment = 1.55;
  const sideImpactSpeed = 2.2;
  const hitCooldown = 0.72;
  const sideRecoveryTime = 2.8;
  const laneChangeStart = 4.3;
  const laneChangeDuration = 1.35;
  const laneWarningLead = 1.15;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const smooth = (fraction) => fraction * fraction * (3 - 2 * fraction);
  const stageConfig = (state) => game.stages?.[state.stageIndex ?? 0] ?? game.config;
  const encounterFor = (state, config) => state.boss.phase === 2 ? config.encounter.secondPhase : config.encounter;
  const targetDimensions = (state, config) => state.boss.phase === 2 ? config.vehicles.targetCab : config.vehicles.target;

  function createBoss(encounter, x, phase = 1) {
    return {
      phase,
      hp: encounter.health,
      timeLeft: encounter.duration,
      engagedCue: 0,
      hitFlash: 0,
      contactX: 0,
      contactZ: 0,
      warning: 0,
      disabled: false,
      latched: false,
      cooldown: 0,
      stagger: 0,
      sideEscape: 0,
      sideEscapeCooldown: 0,
      laneFrom: x,
      laneTo: -x,
      oilWarning: 0,
      oilLane: x,
      oilDrops: 0,
      oilAttempts: 0,
      oilWindup: 0,
      oilPreparing: false,
      nextOilAt: encounter.oil?.firstAt ?? Infinity,
      brakeWarning: 0,
      brakeActive: 0,
      brakeRecovery: 0,
      brakeAttempts: 0,
      nextBrakeAt: encounter.brakeCheck?.firstAt ?? Infinity,
    };
  }

  function createState(random = Math.random, stageIndex = 0) {
    stageIndex = Number.isInteger(stageIndex) && game.stages?.[stageIndex] ? stageIndex : 0;
    const config = game.stages?.[stageIndex] ?? game.config;
    return {
      stageIndex,
      mode: "ready",
      phase: "approach",
      player: {
        x: 0, z: 0, speed: 0, steer: 0, braking: false, offRoad: false, hitTimer: 0, roughTimer: 0, slipTimer: 0,
        airTime: 0, airHeight: 0, rampUsed: false,
      },
      target: { ...config.target },
      trucks: config.trucks.map((truck) => ({ ...truck })),
      traffic: config.traffic.map((vehicle) => ({ ...vehicle })),
      boss: createBoss(config.encounter, config.target.x),
      split: null,
      trailer: null,
      failure: null,
      events: [],
      elapsed: 0,
      boostPads: config.boostPads.map((pad) => ({ ...pad, collected: false })),
      hazards: [...config.hazards, ...config.optionalTraps.filter(() => random() < 0.5)]
        .map((hazard) => ({ ...hazard, triggered: false })),
      boostTime: 0,
    };
  }

  function drive(player, input, dt, speedBonus, config) {
    const shoulderLimit = config.roadHalfWidth + 4.5;
    if (player.airTime > 0) {
      player.steer += clamp(input.steer * 0.25 - player.steer, -2 * dt, 2 * dt);
      player.x = clamp(player.x + player.steer * Math.min(11, player.speed * 0.2) * 0.35 * dt,
        -shoulderLimit, shoulderLimit);
      player.z += player.speed * dt;
      return;
    }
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
    const grip = player.slipTimer > 0 ? 0.45 : 1;
    player.steer += clamp(input.steer - player.steer, -8 * dt * grip, 8 * dt * grip);

    const steeringSpeed = Math.min(11, player.speed * 0.2) * grip;
    const bendDrift = curve * Math.min(1, speedRatio) ** 2 * 3.8;
    player.x = clamp(player.x + (player.steer * steeringSpeed - bendDrift) * dt, -shoulderLimit, shoulderLimit);
    player.z += player.speed * dt;
  }

  function advanceRamp(state, previousX, previousZ, dt) {
    const config = stageConfig(state);
    const ramp = config.ramp;
    if (!ramp) return false;
    const { player } = state;
    let flightTime = dt;
    if (player.airTime <= 0) {
      const lip = ramp.z + ramp.length / 2;
      if (player.rampUsed || previousZ >= lip || player.z < lip || player.speed < ramp.minSpeed) return false;
      const crossing = (lip - previousZ) / (player.z - previousZ);
      const launchX = previousX + (player.x - previousX) * crossing;
      if (Math.abs(launchX - ramp.x) > (ramp.width - config.vehicles.player.width) / 2) return false;
      player.rampUsed = true;
      player.airTime = ramp.airTime;
      player.steer = clamp(player.steer, -0.25, 0.25);
      flightTime *= 1 - crossing;
      state.events.push("rampLaunch");
    }
    player.airTime = Math.max(0, player.airTime - flightTime);
    const progress = 1 - player.airTime / ramp.airTime;
    // The flight arc starts at the lip and returns to the road beyond the crossing.
    const fromLip = Math.sqrt(ramp.height - ramp.rise);
    const fromRoad = Math.sqrt(ramp.height);
    player.airHeight = ramp.height - ((fromLip + fromRoad) * progress - fromLip) ** 2;
    if (player.airTime === 0) {
      player.airHeight = 0;
      state.events.push("rampLand");
    }
    return true;
  }

  function resolveTrafficContact(state, obstacle, dimensions, event, previousX, previousZ) {
    const config = stageConfig(state);
    const shoulderLimit = config.roadHalfWidth + 4.5;
    const { player } = state;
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
      state.events.push(event);
    }
  }

  function axisInterval(from, to, halfSize) {
    const delta = to - from;
    if (delta === 0) return Math.abs(from) <= halfSize ? [-Infinity, Infinity] : [Infinity, -Infinity];
    const near = (-halfSize - from) / delta;
    const far = (halfSize - from) / delta;
    return [Math.min(near, far), Math.max(near, far)];
  }

  function crossesArea(player, previousX, previousZ, area, footprint) {
    const halfWidth = (area.width + (footprint?.width ?? 0)) / 2;
    const halfLength = (area.length + (footprint?.length ?? 0)) / 2;
    const [sideEntry, sideExit] = axisInterval(previousX - area.x, player.x - area.x, halfWidth);
    const [endEntry, endExit] = axisInterval(previousZ - area.z, player.z - area.z, halfLength);
    return Math.max(0, sideEntry, endEntry) <= Math.min(1, sideExit, endExit);
  }

  function crossRoadFeatures(state, previousX, previousZ) {
    const config = stageConfig(state);
    const { player } = state;
    for (const pad of state.boostPads) {
      if (pad.collected || !crossesArea(player, previousX, previousZ, pad, config.vehicles.player)) continue;
      pad.collected = true;
      state.boostTime = config.boost.duration;
      player.speed = Math.min(config.maxSpeed + config.boost.speedBonus, player.speed + config.boost.speedBonus);
      state.events.push("boost");
    }
    for (const hazard of state.hazards) {
      if (hazard.triggered || !crossesArea(player, previousX, previousZ, hazard)) continue;
      hazard.triggered = true;
      player.roughTimer = 0.62;
      if (hazard.slipDuration) player.slipTimer = hazard.slipDuration;
      player.speed *= hazard.speedFactor;
      state.events.push(hazard.type);
    }
  }

  function engage(state) {
    const config = stageConfig(state);
    const { boss, target } = state;
    state.phase = "boss";
    boss.engagedCue = 1.4;
    boss.laneFrom = target.x;
    boss.laneTo = target.x > 0 ? -Math.abs(config.target.x) : Math.abs(config.target.x);
    state.events.push("engage");
  }

  function advanceBossBrake(state, check, encounterTime, bumperGap, lateralGap, dt) {
    const { boss, player, target } = state;
    boss.brakeRecovery = Math.max(0, boss.brakeRecovery - dt);
    if (boss.brakeActive > 0) {
      boss.brakeActive = Math.max(0, boss.brakeActive - dt);
      if (boss.brakeActive === 0) boss.brakeRecovery = check.recoveryDuration;
      return;
    }

    const linedUp = lateralGap <= check.alignment && player.airTime === 0;
    const inRange = bumperGap > 1.5 && bumperGap <= check.range;
    if (boss.brakeWarning > 0) {
      boss.brakeWarning = Math.max(0, boss.brakeWarning - dt);
      if (boss.brakeWarning > 0) return;
      if (linedUp && inRange && player.speed >= target.speed - 3) {
        boss.brakeActive = check.activeDuration;
        state.events.push("brakeCheck");
      } else {
        boss.brakeRecovery = check.recoveryDuration;
      }
      return;
    }

    if (!linedUp || !inRange || boss.brakeRecovery > 0 || boss.oilPreparing ||
      boss.brakeAttempts >= check.maxChecks || encounterTime < boss.nextBrakeAt ||
      boss.timeLeft <= check.warningDuration + check.activeDuration) return;
    // Leave room for the warning even when the driver approaches on Boost.
    const closingSpeed = Math.max(0, player.speed - target.speed);
    if (bumperGap < 2 + closingSpeed * check.warningDuration) return;
    boss.brakeWarning = check.warningDuration;
    boss.brakeAttempts += 1;
    boss.nextBrakeAt = encounterTime + check.interval;
    state.events.push("brakeWarning");
  }

  function advanceTarget(state, previousX, previousZ, dt) {
    const config = stageConfig(state);
    const encounter = encounterFor(state, config);
    const cruiseSpeed = encounter.speed ?? config.target.speed;
    const rearCruiseSpeed = cruiseSpeed + 8;
    const flankCruiseSpeed = cruiseSpeed + 3;
    const { boss, player, target } = state;
    if (state.phase === "boss") {
      boss.timeLeft = Math.max(0, boss.timeLeft - dt);
      boss.engagedCue = Math.max(0, boss.engagedCue - dt);
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      boss.cooldown = Math.max(0, boss.cooldown - dt);
      boss.stagger = Math.max(0, boss.stagger - dt);
      boss.sideEscape = Math.max(0, boss.sideEscape - dt);
      boss.sideEscapeCooldown = Math.max(0, boss.sideEscapeCooldown - dt);
      const encounterTime = encounter.duration - boss.timeLeft;
      const change = clamp((encounterTime - laneChangeStart) / laneChangeDuration, 0, 1);
      target.x = boss.laneFrom + (boss.laneTo - boss.laneFrom) * smooth(change);
      const signaling = encounterTime >= laneChangeStart - laneWarningLead && change < 1;
      boss.warning = signaling ? Math.sign(boss.laneTo - boss.laneFrom) : 0;

      // Defend the rear at cruise speed, then pace just ahead when the player pulls alongside.
      const gap = target.z - previousZ;
      const lateralGap = Math.abs((previousX + player.x) / 2 - target.x);
      const outsideLane = smooth(clamp((lateralGap - 1.45) / 0.65, 0, 1));
      const brakeCheck = encounter.brakeCheck;
      if (brakeCheck) {
        const bumperGap = gap - (config.vehicles.player.length + targetDimensions(state, config).length) / 2;
        advanceBossBrake(state, brakeCheck, encounterTime, bumperGap, lateralGap, dt);
      }
      // A side impact opens a temporary gap before the next flank opportunity.
      const recovery = Math.max(0, boss.cooldown - hitCooldown) / (sideRecoveryTime - hitCooldown);
      const desiredGap = flankGap + 5 * recovery;
      const paceSpeed = clamp(player.speed + (desiredGap - gap) * 1.8,
        flankCruiseSpeed, config.maxSpeed + config.boost.speedBonus + 10);
      let goal = rearCruiseSpeed + (paceSpeed - rearCruiseSpeed) * outsideLane;
      if (boss.sideEscape > 0) {
        // Clear a soft flank contact even while the player keeps steering inward.
        goal = Math.max(goal, Math.min(config.maxSpeed + config.boost.speedBonus + 10, player.speed + 10));
      }
      if (boss.oilPreparing) {
        // The announced oil attack opens a gap before leaving a trail in one lane.
        const oilPace = clamp(player.speed + (40 - gap) * 1.8,
          rearCruiseSpeed, Math.min(90, player.speed + 14));
        goal = Math.max(goal, oilPace);
      }
      if (boss.brakeActive > 0) goal -= brakeCheck.speedDrop * (1 - outsideLane);
      if (boss.brakeRecovery > 0) goal -= brakeCheck.recoverySpeedDrop * (1 - outsideLane);
      const urgency = outsideLane * smooth(clamp((10 - gap) / 8, 0, 1));
      const closingSpeed = Math.max(0, player.speed - target.speed);
      const accelerate = boss.sideEscape > 0 ? 48 : boss.oilPreparing ? 40 :
        boss.stagger > 0 && outsideLane < 0.5 ? 2 : 28 + Math.min(80, closingSpeed * 2.6) * urgency;
      const decelerate = boss.stagger > 0 ? 8 : 26;
      target.speed += clamp(goal - target.speed, -decelerate * dt, accelerate * dt);
    }
    target.z += target.speed * dt;
    if (state.phase === "approach") target.z = Math.min(config.engagementDeadline, target.z);
  }

  function advanceBossOil(state, dt) {
    const config = stageConfig(state);
    const encounter = encounterFor(state, config);
    const oil = encounter.oil;
    const { boss, player, target } = state;
    if (!oil || state.phase !== "boss" || boss.disabled ||
      boss.brakeWarning > 0 || boss.brakeActive > 0 || boss.brakeRecovery > 0) return;
    const encounterTime = encounter.duration - boss.timeLeft;
    if (!boss.oilPreparing && boss.oilAttempts < oil.maxDrops && encounterTime >= boss.nextOilAt &&
      boss.timeLeft > oil.warningDuration) {
      boss.oilPreparing = true;
      boss.oilWarning = oil.warningDuration;
      boss.oilWindup = 0;
      boss.oilLane = target.x;
      boss.oilAttempts += 1;
      state.events.push("oilWarning");
    }
    if (!boss.oilPreparing) return;
    boss.oilWindup += dt;
    boss.oilWarning = Math.max(0.1, oil.warningDuration - boss.oilWindup);
    const oilFront = target.z - targetDimensions(state, config).length / 2;
    const oilRear = oilFront - oil.length;
    const safe = oilRear >= player.z + config.vehicles.player.length / 2 + oil.clearance;
    if (boss.oilWindup >= oil.warningDuration && safe) {
      state.hazards.push({
        type: "oil", source: "boss", x: boss.oilLane,
        z: (oilFront + oilRear) / 2,
        width: oil.width, length: oil.length,
        speedFactor: oil.speedFactor, slipDuration: oil.slipDuration,
        triggered: false,
      });
      boss.oilDrops += 1;
      state.events.push("oilDrop");
    } else if (boss.oilWindup < oil.maxWindup) {
      return;
    }
    boss.oilPreparing = false;
    boss.oilWarning = 0;
    boss.nextOilAt = encounterTime + oil.interval;
  }

  function damageBoss(state, sideHit) {
    const { boss, player, target } = state;
    if (state.phase === "approach") engage(state);
    boss.hp -= 1;
    boss.cooldown = sideHit ? sideRecoveryTime : hitCooldown;
    boss.stagger = sideHit ? 0.72 : 0.42;
    boss.hitFlash = 0.55;
    boss.sideEscape = 0;
    player.hitTimer = Math.max(impactTime, player.hitTimer);
    target.speed = Math.max(32, target.speed - 4.5);
    player.speed = Math.min(player.speed, target.speed - 8.5);
    state.events.push("bossHit");

    if (boss.hp === 0) {
      boss.warning = 0;
      boss.oilWarning = 0;
      boss.oilPreparing = false;
      boss.brakeWarning = 0;
      boss.brakeActive = 0;
      boss.brakeRecovery = 0;
      if (boss.phase === 1 && stageConfig(state).encounter.secondPhase) {
        state.mode = "detaching";
        state.split = { time: 0, player: { ...player }, target: { ...target } };
        return;
      }
      boss.disabled = true;
      target.speed = 0;
      state.mode = "won";
      state.events.push("win");
    }
  }

  function resolveBossContact(state, previousX, previousZ, previousTargetX, previousTargetZ, dt) {
    const config = stageConfig(state);
    const shoulderLimit = config.roadHalfWidth + 4.5;
    const { boss, player, target } = state;
    const playerHalfWidth = config.vehicles.player.width / 2;
    const dimensions = targetDimensions(state, config);
    const targetHalfWidth = dimensions.width / 2;
    const targetHalfLength = dimensions.length / 2;
    const sideClearance = playerHalfWidth + targetHalfWidth;
    const playerHalfLength = config.vehicles.player.length / 2;
    const endClearance = playerHalfLength + targetHalfLength;
    const previousSide = previousX - previousTargetX;
    const previousEnd = previousZ - previousTargetZ;
    const side = player.x - target.x;
    const end = player.z - target.z;
    const [sideEntry, sideExit] = axisInterval(previousSide, side, sideClearance);
    const [endEntry, endExit] = axisInterval(previousEnd, end, endClearance);
    const contact = Math.max(0, sideEntry, endEntry);
    const leave = Math.min(sideExit, endExit);
    // Let touching bumpers separate despite roundoff in their world positions.
    const separatingEnd = Math.abs(previousEnd) >= endClearance - 1e-8 && previousEnd * (end - previousEnd) > 0;
    const separatingSide = Math.abs(previousSide) >= sideClearance - 1e-8 && previousSide * (side - previousSide) > 0;

    if (leave <= 0 || contact > Math.min(1, leave) || separatingEnd || separatingSide) {
      if (Math.abs(side) > sideClearance + 0.3 || Math.abs(end) > endClearance + 1.25) boss.latched = false;
      return;
    }

    const newContact = !boss.latched;
    boss.latched = true;
    const crossingRear = previousEnd <= -endClearance + 1e-8 && end > previousEnd && endEntry >= sideEntry;
    const endContact = crossingRear || (contact > 0 ? endEntry >= sideEntry :
      endClearance - Math.abs(end) <= sideClearance - Math.abs(side));
    const contactEnd = previousEnd + (end - previousEnd) * contact;
    const contactSide = previousSide + (side - previousSide) * contact;
    const rearContact = endContact && contactEnd <= 0;
    const closingSpeed = player.speed - target.speed;
    const direction = Math.sign(contactSide) || Math.sign(previousSide) || 1;
    const crossingSide = !endContact && direction * previousSide >= sideClearance - 1e-8 &&
      direction * (player.x - previousX) < -sideImpactSpeed * dt;
    const rearHit = crossingRear && Math.abs(contactSide) <= rearAlignment && closingSpeed >= rearClosingSpeed;

    if (endContact) {
      player.z = target.z + (rearContact ? -endClearance : endClearance);
    } else {
      player.x = clamp(target.x + direction * sideClearance, -shoulderLimit, shoulderLimit);
    }

    if (newContact && boss.brakeActive > 0 && rearHit) {
      const check = encounterFor(state, config).brakeCheck;
      boss.brakeActive = 0;
      boss.brakeRecovery = check.recoveryDuration;
      player.speed = Math.min(player.speed, Math.max(0, target.speed - check.rebound));
      player.hitTimer = Math.max(0.28, player.hitTimer);
      state.events.push("brakeCounter");
    } else if (newContact && boss.cooldown === 0 && (rearHit || crossingSide)) {
      if (crossingSide) {
        const overlapRear = Math.max(-targetHalfLength, contactEnd - playerHalfLength);
        const overlapFront = Math.min(targetHalfLength, contactEnd + playerHalfLength);
        boss.contactX = target.x + direction * targetHalfWidth;
        boss.contactZ = target.z + (overlapRear + overlapFront) / 2;
      } else {
        const overlapLeft = Math.max(-targetHalfWidth, contactSide - playerHalfWidth);
        const overlapRight = Math.min(targetHalfWidth, contactSide + playerHalfWidth);
        boss.contactX = target.x + (overlapLeft + overlapRight) / 2;
        boss.contactZ = target.z - targetHalfLength;
      }
      damageBoss(state, crossingSide);
    } else if (rearContact && closingSpeed > 0) {
      // Open enough room after a soft touch to build a damaging rear impact.
      player.speed = Math.min(player.speed, Math.max(0, target.speed - rearReboundSpeed));
    } else if (!endContact && boss.sideEscapeCooldown === 0) {
      // The rearm delay also covers a new scrape that starts during recovery.
      boss.sideEscape = 1.1;
      boss.sideEscapeCooldown = 2.2;
    }
  }

  function lose(state, failure) {
    state.failure = failure;
    state.mode = "lost";
    state.events.push("lose");
  }

  function advanceSplit(state, dt) {
    const config = stageConfig(state);
    const next = config.encounter.secondPhase;
    const { split, boss, player, target } = state;
    const duration = Math.min(dt, next.cutsceneDuration - split.time);
    split.time += duration;
    const { time } = split;
    const releaseAt = 0.8;
    const releasedFor = Math.max(0, time - releaseAt);
    const direction = Math.sign(split.target.x) || 1;
    const targetLane = -direction * Math.abs(config.target.x);
    const speed = clamp(split.target.speed, 43, 61);
    const laneChange = smooth(clamp(releasedFor / 1.5, 0, 1));
    const followLane = smooth(clamp((time - 0.3) / 1.55, 0, 1));
    player.x = split.player.x + (targetLane - split.player.x) * followLane;
    player.z = split.player.z + (speed - 2) * time;
    player.speed = speed - 2;
    player.steer = 0;
    player.braking = false;
    player.hitTimer = Math.max(0, split.player.hitTimer - time);
    player.roughTimer = Math.max(0, split.player.roughTimer - time);
    player.slipTimer = Math.max(0, split.player.slipTimer - time);
    player.offRoad = Math.abs(player.x) > config.roadHalfWidth;
    target.x = split.target.x + (targetLane - split.target.x) * laneChange;
    target.z = split.target.z + speed * time;
    target.speed = speed;
    boss.hitFlash = Math.max(0, boss.hitFlash - duration);
    state.boostTime = Math.max(0, state.boostTime - duration);
    for (const vehicle of [...state.trucks, ...state.traffic]) vehicle.z += vehicle.speed * duration;

    if (time >= releaseAt) {
      const trailerLength = config.vehicles.target.length - config.vehicles.targetCab.length;
      const trailerDrift = smooth(clamp(releasedFor / 2.25, 0, 1));
      const roll = 1 - Math.exp(-releasedFor / 1.1);
      if (!state.trailer) state.events.push("detach");
      state.trailer = {
        x: split.target.x + (direction * (config.roadHalfWidth + 2.3) - split.target.x) * trailerDrift,
        z: split.target.z + speed * releaseAt - config.vehicles.targetCab.length / 2 + speed * 1.1 * roll,
        width: config.vehicles.target.width,
        length: trailerLength,
      };
      const surge = 1 - Math.exp(-releasedFor);
      target.z += trailerLength / 2 + 22 * (releasedFor - surge);
      target.speed += 22 * surge;
    }

    if (time >= next.cutsceneDuration) {
      state.mode = "running";
      state.split = null;
      state.boss = createBoss(next, target.x, 2);
      state.boss.engagedCue = 2.2;
    }
  }

  function step(state, input, dt) {
    if (state.mode === "detaching") {
      advanceSplit(state, dt);
      return;
    }
    if (state.mode !== "running") return;

    const config = stageConfig(state);
    const { boss, player, target, trucks, traffic } = state;
    const approach = state.phase === "approach";
    const timeToLimit = approach ? Math.max(0, (config.engagementDeadline - target.z) / target.speed) : boss.timeLeft;
    const duration = Math.min(dt, timeToLimit);
    const previousX = player.x;
    const previousZ = player.z;
    const previousTargetX = target.x;
    const previousTargetZ = target.z;
    const speedBonus = state.boostTime > 0 ? config.boost.speedBonus : 0;

    player.hitTimer = Math.max(0, player.hitTimer - duration);
    player.roughTimer = Math.max(0, player.roughTimer - duration);
    player.slipTimer = Math.max(0, player.slipTimer - duration);
    player.braking = input.brake > 0;
    drive(player, input, duration, speedBonus, config);
    const airborneStep = advanceRamp(state, previousX, previousZ, duration);
    state.boostTime = Math.max(0, state.boostTime - duration);
    advanceTarget(state, previousX, previousZ, duration);
    advanceBossOil(state, duration);
    for (const truck of trucks) {
      truck.z += truck.speed * duration;
      if (!airborneStep) resolveTrafficContact(state, truck, config.vehicles.truck, "truckHit", previousX, previousZ);
    }
    for (const car of traffic) {
      car.z += car.speed * duration;
      if (!airborneStep) resolveTrafficContact(state, car, config.vehicles.traffic, "trafficHit", previousX, previousZ);
    }
    // Limit the swept path to the moving lead before testing bumper and flank contact.
    const minimumBossLead = targetDimensions(state, config).length / 2 + 0.15;
    const paceLimit = approach ? Infinity : target.z - minimumBossLead;
    const paceLimited = player.z > paceLimit;
    player.z = Math.min(player.z, paceLimit);
    if (airborneStep) {
      boss.latched = false;
    } else {
      resolveBossContact(state, previousX, previousZ, previousTargetX, previousTargetZ, duration);
      crossRoadFeatures(state, previousX, previousZ);
    }
    if (paceLimited && !boss.disabled) player.speed = Math.min(player.speed, target.speed);
    player.offRoad = player.airTime <= 0 && Math.abs(player.x) > config.roadHalfWidth;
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

/* Non-schema validation checks for mobs, rounds, spawn points, difficulty profiles, and headshot config. */
(function (root) {
  'use strict';

  const SUPPORTED_MOB_EQUIPMENT_SLOTS = new Set([
    'mainhand', 'hand', 'weapon', 'offhand',
    'helmet', 'head', 'chestplate', 'chest', 'leggings', 'legs', 'boots', 'feet'
  ]);

  const SIZE_SUPPORTED_ENTITY_TYPES = new Set(['SLIME', 'MAGMA_CUBE']);

  const ABILITY_TRIGGER_BY_TYPE = {
    EXPLOSION: new Set(['DEATH', 'TICK']),
    DAMAGE_AREA: new Set(['DEATH', 'TICK', 'DAMAGE']),
    SPAWN_MOBS: new Set(['DEATH', 'TICK', 'DAMAGE']),
    SPAWN_AT_TARGET: new Set(['DEATH', 'PROJECTILE_HIT']),
    SUMMON_DECOYS: new Set(['TICK', 'DAMAGE', 'ATTACK']),
    IGNITE_TARGET: new Set(['ATTACK', 'DAMAGE']),
    POTION_EFFECT: new Set(['ATTACK', 'DAMAGE', 'TICK']),
    BEAM: new Set(['TICK']),
    GUN_SHOT: new Set(['TICK']),
    PROJECTILE_BURST: new Set(['TICK']),
    TELEPORT_TO_TARGET: new Set(['TICK', 'DAMAGE']),
    FIRE_TRAIL: new Set(['TICK']),
    ACCELERATE: new Set(['DAMAGE']),
    DISGUISE_PLAYERS_AS_ZOMBIE: new Set(['TICK', 'ATTACK', 'DAMAGE'])
  };

  const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
  const HEX_64_RE = /^[0-9a-fA-F]{64}$/;
  const BASE64_RE = /^[A-Za-z0-9+/=_-]+$/;
  const PLAYER_NAME_RE = /^[A-Za-z0-9_]{1,16}$/;

  function isValidSkinInput(rawInput, allowRandomPlaceholder) {
    const raw = String(rawInput || '').trim();
    if (!raw) return true;
    const up = raw.toUpperCase();
    if (allowRandomPlaceholder && (up === 'RANDOM_PLAYER' || raw.toLowerCase() === '@random')) return true;
    if (UUID_RE.test(raw) || HEX_64_RE.test(raw) || PLAYER_NAME_RE.test(raw)) return true;
    if (/^https?:\/\//i.test(raw)) {
      try {
        const u = new URL(raw);
        return Boolean(u.hostname);
      } catch (_) {
        return false;
      }
    }
    if (raw.length >= 21 && raw.length <= 32767 && BASE64_RE.test(raw)) {
      if (typeof atob === 'function') {
        try {
          const decoded = atob(raw.replace(/-/g, '+').replace(/_/g, '/'));
          const parsed = JSON.parse(decoded);
          return Boolean(parsed && typeof parsed === 'object' && Object.prototype.hasOwnProperty.call(parsed, 'textures'));
        } catch (_) {
          return false;
        }
      }
      return true;
    }
    return false;
  }

  function normSlot(slot) {
    return String(slot || '').toLowerCase().replace(/[_-]/g, '');
  }

  function normMat(raw) {
    let t = String(raw || '').trim();
    if (t.toLowerCase().startsWith('minecraft:')) t = t.slice('minecraft:'.length);
    return t.toUpperCase();
  }

  function materialFitsArmorSlot(matName, slot) {
    switch (slot) {
      case 'helmet':
      case 'head':
        return matName.endsWith('_HELMET') || matName.endsWith('_HEAD') || matName.endsWith('_SKULL') || matName === 'CARVED_PUMPKIN';
      case 'chestplate':
      case 'chest':
        return matName.endsWith('_CHESTPLATE') || matName === 'ELYTRA';
      case 'leggings':
      case 'legs':
        return matName.endsWith('_LEGGINGS');
      case 'boots':
      case 'feet':
        return matName.endsWith('_BOOTS');
      default:
        return true;
    }
  }

  function toRuntimeAbilityConfigs(mob) {
    const out = [...(mob.abilityConfigs || [])];
    if (mob.explosion) {
      out.push({ type: 'EXPLOSION', trigger: mob.explosion.trigger, radius: mob.explosion.radius, damage: mob.explosion.damage });
    }
    if (mob.beam) {
      out.push({ type: 'BEAM', trigger: 'TICK', distance: mob.beam.distance, damage: mob.beam.damage });
    }
    if (mob.fire) {
      const trig = String(mob.fire.trigger || '').toUpperCase();
      out.push({ type: trig === 'TICK' ? 'FIRE_TRAIL' : 'IGNITE_TARGET', trigger: mob.fire.trigger, setFire: trig === 'ATTACK' });
    }
    if (mob.deathSummon) {
      const locMode = String(mob.deathSummon.locationMode || '').toUpperCase();
      out.push({ type: locMode === 'TARGET' ? 'SPAWN_AT_TARGET' : 'SPAWN_MOBS', trigger: 'DEATH', count: mob.deathSummon.count, mobId: mob.deathSummon.mobId });
    }
    if (mob.gunAttack) {
      out.push({ type: 'GUN_SHOT', trigger: 'TICK', weaponId: mob.gunAttack.weaponId, burstCount: mob.gunAttack.burstCount, burstIntervalTicks: mob.gunAttack.burstIntervalTicks });
    }
    return out;
  }

  function checkHeadshot(hs, label, warn) {
    if (!hs) return;
    const mode = String(hs.mode || '').trim().toUpperCase();
    if (mode === 'SPHERE' && hs.radius === 0) {
      warn(`${label} has mode=SPHERE with radius=0.0; sphere hits will never register.`, 'mobs');
    }
    if (mode === 'EYE_DISTANCE' && hs.eyeHeightTolerance === 0) {
      warn(`${label} has mode=EYE_DISTANCE with eyeHeightTolerance=0.0; vertical tolerance is zero.`, 'mobs');
    }
  }

  function checkEquipmentSlots(mobLabel, section, slots, err, warn, itemSet) {
    if (!slots || typeof slots !== 'object') return;
    for (const [slot, matRaw] of Object.entries(slots)) {
      if (!slot.trim()) {
        err(`${mobLabel} has ${section} entry with empty slot.`, 'mobs');
        continue;
      }
      const ns = normSlot(slot);
      if (!SUPPORTED_MOB_EQUIPMENT_SLOTS.has(ns)) {
        err(`${mobLabel} has unsupported ${section} slot: ${slot}`, 'mobs');
        continue;
      }
      if (matRaw === null || matRaw === undefined || !String(matRaw).trim()) {
        warn(`${mobLabel} has ${section}.${slot} empty; the slot will stay empty.`, 'mobs');
        continue;
      }
      const mat = normMat(matRaw);
      if (mat === 'AIR') {
        warn(`${mobLabel} uses AIR in ${section}.${slot}; the slot will stay empty.`, 'mobs');
        continue;
      }
      if (itemSet && itemSet.has(mat) && section === 'armor' && !materialFitsArmorSlot(mat, ns)) {
        warn(`${mobLabel} uses non-armor item ${matRaw} in armor.${slot}; runtime will ignore it.`, 'mobs');
      }
    }
  }

  function checkMobItemMap(mobLabel, items, err, enchantmentSet) {
    if (!items || typeof items !== 'object') return;
    for (const [slot, item] of Object.entries(items)) {
      if (!slot.trim()) {
        err(`${mobLabel} has detailed equipment with empty slot.`, 'mobs');
      } else if (!SUPPORTED_MOB_EQUIPMENT_SLOTS.has(normSlot(slot))) {
        err(`${mobLabel} has unsupported detailed equipment slot: ${slot}`, 'mobs');
      }
      if (!item || typeof item !== 'object') continue;
      if (item.enchantments && typeof item.enchantments === 'object') {
        for (const enchName of Object.keys(item.enchantments)) {
          if (!enchName.trim()) {
            err(`${mobLabel} detailed equipment ${slot} has an empty enchantment name.`, 'mobs');
          } else if (enchantmentSet && !enchantmentSet.has(enchName.trim().toUpperCase())) {
            err(`${mobLabel} detailed equipment ${slot} has invalid enchantment: ${enchName}`, 'mobs');
          }
        }
      }
      if (item.headTexture && String(item.headTexture).trim()) {
        if (!isValidSkinInput(item.headTexture, false)) {
          err(`${mobLabel} detailed equipment ${slot} has invalid headTexture: ${item.headTexture}`, 'mobs');
        }
      }
    }
  }

  window.ZombiesChecks = window.ZombiesChecks || {};
  window.ZombiesChecks.mobs = function (ctx) {
    const c = ctx.c || {};
    const s = ctx.s || {};
    const shared = ctx.shared || {};
    const err = ctx.err;
    const warn = ctx.warn;

    const catalogs = (root.ZOMBIES_VALIDATION && root.ZOMBIES_VALIDATION.catalogs) || {};
    const itemSet = catalogs.itemMaterial ? new Set(catalogs.itemMaterial) : null;
    const enchantmentSet = catalogs.enchantment ? new Set(catalogs.enchantment) : null;

    const areaIds = new Set((s.areas || []).map(a => a && a.areaId).filter(Boolean));
    const weaponIds = new Set([
      ...(c.weapons || []).map(w => w && w.weaponId),
      ...(shared.weapons || []).map(w => w && w.weaponId)
    ].filter(Boolean));
    const powerUpIds = new Set([
      ...(c.powerUps || []).map(p => p && p.powerUpId),
      ...(shared.powerUps || []).map(p => p && p.powerUpId)
    ].filter(Boolean));

    // Difficulty profiles (ported from ConfigValidator.kt lines 75-79)
    const diffProfiles = c.difficultyProfiles || [];
    const seenDiff = new Set();
    for (const prof of diffProfiles) {
      const id = String((prof && prof.difficultyId) || '').trim();
      if (!id) continue;
      if (seenDiff.has(id)) err(`Duplicate difficultyId: ${id}`, 'rules');
      else seenDiff.add(id);
    }
    if (diffProfiles.length > 0) {
      const defDiff = String(c.defaultDifficulty || '').trim().toLowerCase();
      if (!diffProfiles.some(p => String((p && p.difficultyId) || '').trim().toLowerCase() === defDiff)) {
        err(`defaultDifficulty references missing profile: ${c.defaultDifficulty}`, 'rules');
      }
    }

    // Mob spawns (ported from ConfigValidator.kt lines 272-275)
    for (const sp of (s.mobSpawns || [])) {
      if (!sp) continue;
      if (sp.enabled && !(sp.location && sp.location.world && String(sp.location.world).trim())) {
        err(`Spawn point ${sp.spawnId} must have location.world.`, 'spatial');
      }
      if (sp.areaId && areaIds.size > 0 && !areaIds.has(sp.areaId)) {
        err(`Spawn point ${sp.spawnId} references missing areaId: ${sp.areaId}`, 'spatial');
      }
    }

    // Map-level headshot warnings
    checkHeadshot(c.headshot, 'headshot', warn);

    // Resolve effective rounds (local rounds or shared roundSet)
    let effectiveRounds = c.rounds || [];
    if (effectiveRounds.length === 0 && c.roundSetId) {
      const rs = (shared.roundSets || []).find(r => r && r.roundSetId === c.roundSetId);
      if (!rs) {
        err(`roundSetId "${c.roundSetId}" not found in shared roundSets.`, 'rounds');
      } else {
        effectiveRounds = rs.rounds || [];
      }
    }

    // Collect effective mobs (local mobs + shared mobs referenced by map)
    const localMobIds = new Set((c.mobs || []).map(m => m && m.mobId).filter(Boolean));
    const sharedById = new Map();
    for (const m of (shared.mobs || [])) {
      if (m && m.mobId) sharedById.set(m.mobId, m);
    }
    const referencedIds = new Set();
    for (const r of effectiveRounds) {
      for (const w of (r && r.waves) || []) {
        for (const e of (w && w.entries) || []) {
          if (e && e.mobId) referencedIds.add(e.mobId);
        }
      }
    }
    for (const w of (c.weapons || [])) {
      for (const mid of (w && w.targetMobIds) || []) {
        if (mid) referencedIds.add(mid);
      }
    }
    const effectiveMobs = [...(c.mobs || [])];
    const queue = [...referencedIds];
    const addedShared = new Set();
    while (queue.length > 0) {
      const id = queue.shift();
      if (localMobIds.has(id) || addedShared.has(id)) continue;
      const sm = sharedById.get(id);
      if (sm) {
        addedShared.add(id);
        effectiveMobs.push(sm);
        for (const ab of toRuntimeAbilityConfigs(sm)) {
          if (ab.mobId) queue.push(ab.mobId);
        }
        for (const mod of (sm.roundModifiers || [])) {
          for (const ab of (mod.addAbilities || [])) {
            if (ab.mobId) queue.push(ab.mobId);
          }
        }
      }
    }
    const allMobIds = new Set([...localMobIds, ...sharedById.keys()]);

    // Mob checks
    const summonEdges = new Map();
    for (const mob of effectiveMobs) {
      if (!mob) continue;
      const mobLabel = `Mob ${mob.mobId || '(unnamed)'}`;

      checkHeadshot(mob.headshot, `${mobLabel} headshot`, warn);

      const entUp = String(mob.entityType || '').toUpperCase();
      if (typeof mob.size === 'number' && mob.size >= 0 && !SIZE_SUPPORTED_ENTITY_TYPES.has(entUp)) {
        warn(`${mobLabel} sets size=${mob.size} which is only used for SLIME/MAGMA_CUBE.`, 'mobs');
      }
      if ((String(mob.skinUuid || '').trim() || mob.mimicRandomPlayer || String(mob.belowName || '').trim()) && entUp !== 'MANNEQUIN') {
        warn(`${mobLabel} sets Mannequin skin/mimic/belowName options on non-MANNEQUIN entityType ${mob.entityType}.`, 'mobs');
      }
      if (mob.skinUuid && String(mob.skinUuid).trim() && !isValidSkinInput(mob.skinUuid, true)) {
        err(`${mobLabel} has invalid skinUuid: ${mob.skinUuid}`, 'mobs');
      }

      if (mob.powerUpDrop && Array.isArray(mob.powerUpDrop.powerUpIds)) {
        for (const pid of mob.powerUpDrop.powerUpIds) {
          if (pid && String(pid).trim() && !powerUpIds.has(pid)) {
            warn(`${mobLabel} powerUpDrop references powerUpId not in map powerUps: ${pid}`, 'mobs');
          }
        }
      }

      checkEquipmentSlots(mobLabel, 'equipment', mob.equipment, err, warn, itemSet);
      checkEquipmentSlots(mobLabel, 'armor', mob.armor, err, warn, itemSet);
      checkMobItemMap(mobLabel, mob.equipmentItems, err, enchantmentSet);
      checkMobItemMap(mobLabel, mob.armorItems, err, enchantmentSet);

      if (mob.gunAttack && mob.gunAttack.weaponId && String(mob.gunAttack.weaponId).trim()) {
        if (!weaponIds.has(mob.gunAttack.weaponId)) {
          err(`${mobLabel} gunAttack references missing weaponId: ${mob.gunAttack.weaponId}`, 'mobs');
        }
      }

      for (const wid of (mob.immuneWeaponEffectsFrom || [])) {
        if (wid && !weaponIds.has(wid)) {
          err(`${mobLabel} immuneWeaponEffectsFrom references missing weaponId: ${wid}`, 'mobs');
        }
      }

      const runtimeAbilities = toRuntimeAbilityConfigs(mob);
      const modifierAbilities = (mob.roundModifiers || []).flatMap(mod => (mod && mod.addAbilities) || []);
      const allAbilities = [...runtimeAbilities, ...modifierAbilities];

      if (mob.mobId) {
        const targets = new Set();
        for (const ab of allAbilities) {
          const t = String((ab && ab.type) || '').toUpperCase();
          const cnt = ab && ab.count !== undefined ? ab.count : 0;
          const ch = ab && ab.chance !== undefined ? ab.chance : 1;
          if ((t === 'SPAWN_MOBS' || t === 'SPAWN_AT_TARGET') && cnt > 0 && ch > 0 && ab.mobId) {
            targets.add(ab.mobId);
          }
        }
        summonEdges.set(mob.mobId, targets);
      }

      allAbilities.forEach((ab, idx) => {
        if (!ab) return;
        const type = String(ab.type || '').toUpperCase();
        const trigger = String(ab.trigger || '').toUpperCase();
        const abLabel = `${mobLabel} ability[${idx}](${type})`;
        const allowedTriggers = ABILITY_TRIGGER_BY_TYPE[type];
        if (allowedTriggers && !allowedTriggers.has(trigger)) {
          err(`${abLabel} type ${type} is not implemented for trigger ${trigger}.`, 'mobs');
        }
        if (ab.setFire && trigger !== 'ATTACK') {
          err(`${abLabel} setFire is supported only with trigger ATTACK.`, 'mobs');
        }
        if ((type === 'SPAWN_MOBS' || type === 'SPAWN_AT_TARGET') && !allMobIds.has(ab.mobId)) {
          err(`${abLabel} references missing mobId: ${ab.mobId}`, 'mobs');
        }
        if (type === 'POTION_EFFECT' && (!ab.effect || !String(ab.effect).trim())) {
          err(`${abLabel} requires potion effect for POTION_EFFECT.`, 'mobs');
        }
        if (type === 'GUN_SHOT' && ab.weaponId && String(ab.weaponId).trim() && !weaponIds.has(ab.weaponId)) {
          err(`${abLabel} references missing weaponId: ${ab.weaponId}`, 'mobs');
        }
        if (type === 'PROJECTILE_BURST' && (ab.burstCount || 1) > 1 && (ab.burstIntervalTicks || 0) <= 0) {
          err(`${abLabel} with burstCount > 1 requires burstIntervalTicks >= 1.`, 'mobs');
        }
        if ((type === 'SPAWN_MOBS' || type === 'SPAWN_AT_TARGET') && ab.count === 0) {
          warn(`${abLabel} has count=0 and will spawn nothing.`, 'mobs');
        }
        if ((type === 'EXPLOSION' || type === 'DAMAGE_AREA') && ((ab.radius || 0) <= 0 || (ab.damage || 0) <= 0)) {
          warn(`${abLabel} has radius <= 0 or damage <= 0 and will deal no damage.`, 'mobs');
        }
      });

      (mob.roundModifiers || []).forEach((mod, idx) => {
        if (!mod) return;
        const modLabel = `${mobLabel} roundModifiers[${idx}]`;
        checkEquipmentSlots(modLabel, 'equipment', mod.equipment, err, warn, itemSet);
        checkEquipmentSlots(modLabel, 'armor', mod.armor, err, warn, itemSet);
        checkMobItemMap(modLabel, mod.equipmentItems, err, enchantmentSet);
        checkMobItemMap(modLabel, mod.armorItems, err, enchantmentSet);
      });
    }

    // Summon cycle detection (DFS)
    const dfsState = new Map();
    const stack = [];
    const reportedCycles = new Set();
    function dfs(node) {
      dfsState.set(node, 1);
      stack.push(node);
      const nexts = summonEdges.get(node);
      if (nexts) {
        for (const next of nexts) {
          const st = dfsState.get(next) || 0;
          if (st === 1) {
            const idx = stack.indexOf(next);
            const cycle = [...stack.slice(idx), next].join(' -> ');
            if (!reportedCycles.has(cycle)) {
              reportedCycles.add(cycle);
              err(`Mob summon cycle detected: ${cycle}`, 'mobs');
            }
          } else if (st === 0 && summonEdges.has(next)) {
            dfs(next);
          }
        }
      }
      stack.pop();
      dfsState.set(node, 2);
    }
    for (const mobId of summonEdges.keys()) {
      if ((dfsState.get(mobId) || 0) === 0) dfs(mobId);
    }

    // Rounds & fixedSpawn checks (ported from ConfigValidator.kt lines 399-418 & ConfigRepository.kt lines 313-314)
    const maxRounds = c.maxRounds || 0;
    const roundNums = new Set();
    for (const r of effectiveRounds) {
      if (!r) continue;
      roundNums.add(r.roundNumber);
      if (r.roundNumber > maxRounds) {
        warn(`Round ${r.roundNumber} is above maxRounds ${maxRounds} and will never run.`, 'rounds');
      }
      if (!(r.waves || []).length) {
        warn(`Round ${r.roundNumber} has no waves.`, 'rounds');
      }
      for (const w of (r.waves || [])) {
        for (const e of (w && w.entries) || []) {
          if (!e) continue;
          if (c.roundSetId && !(c.rounds || []).length) {
            if (!allMobIds.has(e.mobId)) err(`Round ${r.roundNumber} references missing mobId: ${e.mobId}`, 'rounds');
            if ((e.count || 0) < 1) err(`Round ${r.roundNumber} mob ${e.mobId} count must be greater than 0.`, 'rounds');
          }
          if (e.fixedSpawn) {
            const fs = e.fixedSpawn;
            if (fs.areaId && !areaIds.has(fs.areaId)) {
              err(`Round ${r.roundNumber} mob ${e.mobId} fixedSpawn references missing areaId: ${fs.areaId}`, 'rounds');
            }
            (fs.locations || []).forEach((loc, li) => {
              if (!loc || !loc.world || !String(loc.world).trim()) {
                err(`Round ${r.roundNumber} mob ${e.mobId} fixedSpawn.locations[${li}] must have world.`, 'rounds');
              } else if (s.world && loc.world !== s.world) {
                err(`Round ${r.roundNumber} mob ${e.mobId} fixedSpawn.locations[${li}] must be in configured world ${s.world}.`, 'rounds');
              }
            });
          }
        }
      }
    }
    if (c.roundSetId && !(c.rounds || []).length && effectiveRounds.length > 0) {
      for (let n = 1; n <= maxRounds; n++) {
        if (!roundNums.has(n)) err(`Missing roundNumber: ${n} (rounds must cover 1..${maxRounds}).`, 'rounds');
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/*
 * Progression, shops, perks, skills, machines, power-ups, effect presets, and
 * effect-condition checks for the web editor.
 *
 * Ports ConfigValidator.kt checks missing from app.js and mirrors ProgressionChecks.kt.
 */
window.ZombiesChecks = window.ZombiesChecks || {};
window.ZombiesChecks.progression = function (ctx) {
  'use strict';

  const c = ctx.c || {};
  const s = ctx.s || {};
  const shared = ctx.shared || {};
  const err = ctx.err;
  const warn = ctx.warn;

  const str = v => (v == null ? '' : String(v)).trim();
  const upper = v => str(v).toUpperCase();
  const arr = v => (Array.isArray(v) ? v : []);

  const areaIds = new Set(arr(s.areas).map(a => str(a.areaId)).filter(Boolean));
  const doorIds = new Set(arr(s.doors).map(d => str(d.doorId)).filter(Boolean));
  const weaponIds = new Set([...arr(c.weapons), ...arr(shared.weapons)].map(w => str(w.weaponId)).filter(Boolean));
  const mobIds = new Set([...arr(c.mobs), ...arr(shared.mobs)].map(m => str(m.mobId)).filter(Boolean));
  const perkIds = new Set([...arr(c.perks), ...arr(shared.perks)].map(p => str(p.perkId)).filter(Boolean));
  const skillIds = new Set([...arr(c.skills), ...arr(shared.skills)].map(sk => str(sk.skillId)).filter(Boolean));
  const powerUpIds = new Set([...arr(c.powerUps), ...arr(shared.powerUps)].map(p => str(p.powerUpId)).filter(Boolean));
  const presetIds = new Set([...arr(c.effectPresets), ...arr(shared.effectPresets)].map(p => str(p.presetId)).filter(Boolean));
  const roleIds = new Set(arr(c.roleProfiles).map(r => str(r.roleId)).filter(Boolean));
  const allExclusionIds = new Set([...weaponIds, ...perkIds, ...skillIds]);

  const hasIdCI = (set, target) => {
    const t = target.toLowerCase();
    for (const v of set) {
      if (v.toLowerCase() === t) return true;
    }
    return false;
  };

  // --- Helper: armor pieces ---
  function nonEmptyArmorEntries(pieces) {
    if (!pieces || typeof pieces !== 'object') return [];
    return ['helmet', 'chestplate', 'leggings', 'boots']
      .map(slot => [slot, str(pieces[slot])])
      .filter(([, val]) => val !== '');
  }

  function checkArmorPiecesMaterials(label, pieces, view) {
    if (!pieces || typeof pieces !== 'object') return;
    const stripNs = v => str(v).toUpperCase().replace(/^MINECRAFT:/, '');
    const chest = stripNs(pieces.chestplate);
    if (chest && !chest.endsWith('_CHESTPLATE') && chest !== 'ELYTRA') {
      warn(`${label} chestplate material '${pieces.chestplate}' is not a standard chestplate item.`, view);
    }
    const legs = stripNs(pieces.leggings);
    if (legs && !legs.endsWith('_LEGGINGS')) {
      warn(`${label} leggings material '${pieces.leggings}' is not a standard leggings item.`, view);
    }
    const boots = stripNs(pieces.boots);
    if (boots && !boots.endsWith('_BOOTS')) {
      warn(`${label} boots material '${pieces.boots}' is not a standard boots item.`, view);
    }
  }

  // --- Helper: targetWeaponIds / targetMobIds ---
  function checkTargetIds(label, targetWeaponIds, targetMobIds, view) {
    arr(targetWeaponIds).forEach(wid => {
      const id = str(wid);
      if (id && !weaponIds.has(id)) warn(`${label} targetWeaponIds references unknown weaponId: ${id}`, view);
    });
    arr(targetMobIds).forEach(mid => {
      const id = str(mid);
      if (id && !mobIds.has(id)) warn(`${label} targetMobIds references unknown mobId: ${id}`, view);
    });
  }

  // --- Helper: recursive EffectConditionConfig ---
  const LOGIC_GATES = new Set(['AND', 'OR', 'MATCH_ALL', 'NOT', 'XOR']);
  const NON_EMPTY_GATES = new Set(['OR', 'MATCH_ALL', 'XOR', 'NOT']);
  const PERK_CONDS = new Set(['HAS_PERK', 'ACTIVE_PERK']);
  const SKILL_CONDS = new Set(['HAS_SKILL', 'ACTIVE_SKILL']);
  const WEAPON_CONDS = new Set(['HAS_WEAPON', 'ACTIVE_WEAPON', 'HELD_WEAPON']);
  const MOB_CONDS = new Set(['NEARBY_MOBS', 'TOTAL_ALIVE_MOBS']);

  function checkCondition(label, cond, view, depth) {
    if (!cond || typeof cond !== 'object') return;
    const d = depth || 0;
    if (d > 16) {
      err(`${label} exceeds max condition nesting depth of 16.`, view);
      return;
    }
    const nodeType = upper(cond.type);
    if (!nodeType) {
      arr(cond.requiredPerkIds).forEach(id => {
        const t = str(id);
        if (t && !hasIdCI(perkIds, t)) err(`${label} requiredPerkIds references missing perkId: ${t}`, view);
      });
      arr(cond.requiredSkillIds).forEach(id => {
        const t = str(id);
        if (t && !hasIdCI(skillIds, t)) err(`${label} requiredSkillIds references missing skillId: ${t}`, view);
      });
      arr(cond.nearbyMobIds).forEach(id => {
        const t = str(id);
        if (t && !mobIds.has(t)) warn(`${label} nearbyMobIds references unknown mobId: ${t}`, view);
      });
      if (cond.maxNearbyMobs != null && Number(cond.maxNearbyMobs) < Number(cond.minNearbyMobs || 0)) {
        err(`${label} maxNearbyMobs (${cond.maxNearbyMobs}) must be >= minNearbyMobs (${cond.minNearbyMobs || 0}).`, view);
      }
      if (cond.minHealth != null && cond.maxHealth != null && Number(cond.maxHealth) < Number(cond.minHealth)) {
        err(`${label} maxHealth (${cond.maxHealth}) must be >= minHealth (${cond.minHealth}).`, view);
      }
      return;
    }

    if (LOGIC_GATES.has(nodeType)) {
      const children = arr(cond.children);
      if (NON_EMPTY_GATES.has(nodeType) && children.length === 0) {
        warn(`${label} logic gate ${nodeType} has no children.`, view);
      }
      children.forEach((child, idx) => checkCondition(`${label}.children[${idx}]`, child, view, d + 1));
      return;
    }

    if (upper(cond.op) === 'BETWEEN' && Number(cond.maxValue || 0) < Number(cond.value || 0)) {
      err(`${label} has op=BETWEEN with maxValue (${cond.maxValue || 0}) < value (${cond.value || 0}).`, view);
    }

    const targetId = str(cond.targetId);
    if (PERK_CONDS.has(nodeType)) {
      if (!targetId) err(`${label} condition ${nodeType} requires targetId.`, view);
      else if (!hasIdCI(perkIds, targetId)) err(`${label} condition ${nodeType} references missing perkId: ${targetId}`, view);
    } else if (SKILL_CONDS.has(nodeType)) {
      if (!targetId) err(`${label} condition ${nodeType} requires targetId.`, view);
      else if (!hasIdCI(skillIds, targetId)) err(`${label} condition ${nodeType} references missing skillId: ${targetId}`, view);
    } else if (WEAPON_CONDS.has(nodeType)) {
      if (!targetId) err(`${label} condition ${nodeType} requires targetId.`, view);
      else if (!hasIdCI(weaponIds, targetId)) err(`${label} condition ${nodeType} references missing weaponId: ${targetId}`, view);
    } else if (nodeType === 'DOOR_OPENED') {
      if (!targetId) err(`${label} condition DOOR_OPENED requires targetId.`, view);
      else if (!hasIdCI(doorIds, targetId)) err(`${label} condition DOOR_OPENED references missing doorId: ${targetId}`, view);
    } else if (nodeType === 'AREA_UNLOCKED') {
      if (!targetId) err(`${label} condition AREA_UNLOCKED requires targetId.`, view);
      else if (!hasIdCI(areaIds, targetId)) err(`${label} condition AREA_UNLOCKED references missing areaId: ${targetId}`, view);
    } else if (nodeType === 'POWERUP_ACTIVE') {
      if (targetId && !hasIdCI(powerUpIds, targetId)) warn(`${label} condition POWERUP_ACTIVE references unknown powerUpId: ${targetId}`, view);
    } else if (MOB_CONDS.has(nodeType)) {
      if (targetId && !hasIdCI(mobIds, targetId)) warn(`${label} condition ${nodeType} references unknown mobId: ${targetId}`, view);
    } else if (nodeType === 'HAS_ROLE' || nodeType === 'TEAM_ROLE_COUNT') {
      if (targetId && !hasIdCI(roleIds, targetId)) err(`${label} condition ${nodeType} references missing roleId: ${targetId}`, view);
    }
  }

  // --- 1. Progression slots ---
  (function checkProgressionSlots() {
    const prog = c.progression || {};
    const skillSlots = arr(prog.skillSlots);
    const perkSlots = arr(prog.perkSlots);

    const seenSkill = new Set();
    skillSlots.forEach(slot => {
      if (seenSkill.has(slot)) warn(`progression.skillSlots contains duplicate slot ${slot}.`, 'progression');
      seenSkill.add(slot);
    });
    const seenPerk = new Set();
    perkSlots.forEach(slot => {
      if (seenPerk.has(slot)) warn(`progression.perkSlots contains duplicate slot ${slot}.`, 'progression');
      seenPerk.add(slot);
    });

    const maxSkills = prog.maxSkills ?? 1;
    const maxPerks = prog.maxPerks ?? 3;
    if (maxSkills > 0 && skillSlots.length > 0 && skillSlots.length !== maxSkills) {
      warn(`progression.skillSlots size (${skillSlots.length}) differs from progression.maxSkills (${maxSkills}); skillSlots size takes precedence.`, 'progression');
    }
    if (maxPerks > 0 && perkSlots.length > 0 && perkSlots.length !== maxPerks) {
      warn(`progression.perkSlots size (${perkSlots.length}) differs from progression.maxPerks (${maxPerks}); perkSlots size takes precedence.`, 'progression');
    }

    const claimed = new Map();
    const claim = (oneBased, owner) => {
      if (typeof oneBased !== 'number' || oneBased < 1 || oneBased > 36) return;
      if (claimed.has(oneBased)) {
        warn(`Inventory slot ${oneBased} is claimed by both ${claimed.get(oneBased)} and ${owner} (runtime will overflow to another slot).`, 'progression');
      } else {
        claimed.set(oneBased, owner);
      }
    };

    const melee = c.meleeWeapon;
    if (melee && melee.enabled !== false && melee.slot != null && melee.slot >= 0) {
      claim(melee.slot + 1, 'meleeWeapon.slot');
    }
    arr(c.initialGunSlots).forEach(slot => claim(slot, 'initialGunSlots'));
    const effSkillSlots = skillSlots.length > 0 ? skillSlots : (maxSkills > 0 ? [prog.skillSlot ?? 5] : []);
    effSkillSlots.forEach(slot => claim(slot, 'progression.skillSlots'));
    const effPerkSlots = perkSlots.length > 0 ? perkSlots : (maxPerks > 0 ? [7, 8, 9].slice(0, maxPerks) : []);
    effPerkSlots.forEach(slot => claim(slot, 'progression.perkSlots'));
    claim(prog.extraGunSlot ?? 4, 'progression.extraGunSlot');
  })();

  // --- 2. ArmorTiers (ported + material slot warning) ---
  const localArmorTiers = arr(c.armorTiers);
  const allArmorTiers = localArmorTiers.length > 0 ? localArmorTiers : arr(shared.armorTiers);
  const armorTierSet = new Set(allArmorTiers.map(t => t.tier));
  (function checkArmorTiers() {
    const seenTiers = new Set();
    localArmorTiers.forEach(t => {
      const key = String(t.tier);
      if (seenTiers.has(key)) err(`Duplicate armor tier: ${key}`, 'progression');
      seenTiers.add(key);
      if (nonEmptyArmorEntries(t.armorPieces).length === 0) {
        err(`Armor tier ${t.tier} must have at least one armorPiece.`, 'progression');
      }
      checkArmorPiecesMaterials(`Armor tier ${t.tier}`, t.armorPieces, 'progression');
    });
    if (allArmorTiers.length > 0 && !allArmorTiers.some(t => (t.tier || 0) > 0)) {
      warn('armorTiers has no purchasable tier above 0.', 'progression');
    }
    if (c.deathPolicy && c.deathPolicy.loseArmor && allArmorTiers.length === 0 && arr(s.shops).some(sh => upper(sh.type) === 'ARMOR')) {
      warn('deathPolicy.loseArmor=true but armorTiers is not configured; player armorTier state will reset to 0.', 'progression');
    }
  })();

  // --- 3. EffectPresets ---
  (function checkEffectPresets() {
    const seen = new Set();
    arr(c.effectPresets).forEach(preset => {
      const id = str(preset.presetId);
      if (id) {
        if (seen.has(id)) err(`Duplicate effectPreset presetId: ${id}`, 'progression');
        seen.add(id);
      }
      const label = `EffectPreset ${preset.presetId || ''}`;
      if (arr(preset.effects).length === 0) {
        warn(`${label} has no effects configured.`, 'progression');
      }
      arr(preset.effects).forEach((eff, idx) => {
        const effLabel = `${label} effects[${idx}]`;
        if (upper(eff.type) === 'POTION_EFFECT' && !str(eff.potionType)) {
          err(`${effLabel} POTION_EFFECT requires potionType.`, 'progression');
        }
        checkTargetIds(effLabel, eff.targetWeaponIds, eff.targetMobIds, 'progression');
        checkCondition(`${effLabel}.condition`, eff.condition, 'progression', 0);
      });
    });
  })();

  // --- 4. Perks (ported + new) ---
  const perkById = new Map([...arr(shared.perks), ...arr(c.perks)].map(p => [str(p.perkId), p]));
  arr(c.perks).forEach(perk => {
    const label = `Perk ${perk.perkId || ''}`;
    arr(perk.presetIds).forEach(pid => {
      const id = str(pid);
      if (id && !presetIds.has(id)) err(`${label} references missing effectPreset: ${id}`, 'progression');
    });
    arr(perk.incompatibleIds).forEach(inc => {
      const id = str(inc);
      if (!id) return;
      if (id.toLowerCase() === str(perk.perkId).toLowerCase()) warn(`${label} lists itself in incompatibleIds.`, 'progression');
      else if (!hasIdCI(allExclusionIds, id)) warn(`${label} incompatibleIds references unknown id: ${id}`, 'progression');
    });
    arr(perk.effects).forEach((eff, idx) => {
      const effLabel = `${label} effects[${idx}]`;
      if (upper(eff.type) === 'POTION_EFFECT' && !str(eff.potionType)) {
        err(`${label} POTION_EFFECT has invalid potionType: ${eff.potionType || ''}`, 'progression');
      }
      checkTargetIds(effLabel, eff.targetWeaponIds, [], 'progression');
      checkCondition(`${effLabel}.condition`, eff.condition, 'progression', 0);
    });
    const seenLevels = new Set();
    arr(perk.levels).forEach(lvl => {
      if (seenLevels.has(lvl.level)) err(`${label} has duplicate level: ${lvl.level}`, 'progression');
      seenLevels.add(lvl.level);
      arr(lvl.effects).forEach((eff, idx) => {
        const effLabel = `${label} (Lv${lvl.level}) effects[${idx}]`;
        if (upper(eff.type) === 'POTION_EFFECT' && !str(eff.potionType)) {
          err(`${label} (Lv${lvl.level}) POTION_EFFECT has invalid potionType: ${eff.potionType || ''}`, 'progression');
        }
        checkTargetIds(effLabel, eff.targetWeaponIds, [], 'progression');
        checkCondition(`${effLabel}.condition`, eff.condition, 'progression', 0);
      });
    });
  });

  // --- 5. Skills (ported + new) ---
  const skillById = new Map([...arr(shared.skills), ...arr(c.skills)].map(sk => [str(sk.skillId), sk]));
  arr(c.skills).forEach(skill => {
    const label = `Skill ${skill.skillId || ''}`;
    if (arr(skill.effects).length === 0 && arr(skill.presetIds).length === 0 && !str(skill.type)) {
      err(`${label} has invalid type: ${skill.type || ''}`, 'progression');
    }
    arr(skill.presetIds).forEach(pid => {
      const id = str(pid);
      if (id && !presetIds.has(id)) err(`${label} references missing effectPreset: ${id}`, 'progression');
    });
    arr(skill.incompatibleIds).forEach(inc => {
      const id = str(inc);
      if (!id) return;
      if (id.toLowerCase() === str(skill.skillId).toLowerCase()) warn(`${label} lists itself in incompatibleIds.`, 'progression');
      else if (!hasIdCI(allExclusionIds, id)) warn(`${label} incompatibleIds references unknown id: ${id}`, 'progression');
    });
    arr(skill.effects).forEach((eff, idx) => {
      const effLabel = `${label} effects[${idx}]`;
      if (upper(eff.type) === 'POTION_EFFECT' && !str(eff.potionType)) {
        err(`${label} POTION_EFFECT has invalid potionType: ${eff.potionType || ''}`, 'progression');
      }
      checkTargetIds(effLabel, eff.targetWeaponIds, eff.targetMobIds, 'progression');
      checkCondition(`${effLabel}.condition`, eff.condition, 'progression', 0);
    });
  });

  // --- 6. Shops (ported + new) ---
  const weaponById = new Map([...arr(shared.weapons), ...arr(c.weapons)].map(w => [str(w.weaponId), w]));
  const extractTier = raw => {
    const digits = str(raw).replace(/\D+/g, '');
    if (!digits) return null;
    const n = parseInt(digits, 10);
    return n > 0 ? n : null;
  };
  arr(s.shops).forEach(shop => {
    const type = upper(shop.type);
    if (!str(shop.location && shop.location.world) && !str(s.world)) {
      err(`Shop ${shop.shopId || ''} must have location.world or map.world.`, 'facilities');
    }
    if (type === 'WEAPON') {
      const w = weaponById.get(str(shop.weaponId));
      if (w && (shop.refillPrice || 0) > 0 && (w.reserveAmmo ?? 0) === 0) {
        warn(`WEAPON shop ${shop.shopId} has refillPrice=${shop.refillPrice} for weapon ${w.weaponId} with reserveAmmo=0.`, 'facilities');
      }
    } else if (type === 'AMMO') {
      const t = upper(shop.target);
      if (t !== 'HELD_WEAPON' && t !== 'ALL_WEAPONS') {
        err(`AMMO shop ${shop.shopId} has invalid target: ${shop.target}`, 'facilities');
      }
    } else if (type === 'ARMOR') {
      const armorTierId = str(shop.armorTierId);
      const requestedTier = (shop.armorTier || 0) > 0 ? shop.armorTier : extractTier(armorTierId);
      const dynamicTier = armorTierId.toLowerCase() === 'next' || armorTierId.toLowerCase() === 'auto';
      const upgradeMode = upper(shop.purchaseMode) === 'UPGRADE';
      if (!upgradeMode && (shop.armorTier || 0) <= 0 && !armorTierId) {
        err(`ARMOR shop ${shop.shopId} must have armorTier or armorTierId.`, 'facilities');
      }
      if (armorTierId && requestedTier == null && !dynamicTier) {
        err(`ARMOR shop ${shop.shopId} has invalid armorTierId: ${armorTierId}`, 'facilities');
      }
      if (requestedTier != null && allArmorTiers.length > 0 && !armorTierSet.has(requestedTier)) {
        err(`ARMOR shop ${shop.shopId} references missing armorTier: ${requestedTier}`, 'facilities');
      }
      if (allArmorTiers.length === 0 && nonEmptyArmorEntries(shop.armorPieces).length === 0) {
        err(`ARMOR shop ${shop.shopId} must have at least one armorPiece.`, 'facilities');
      }
      checkArmorPiecesMaterials(`ARMOR shop ${shop.shopId}`, shop.armorPieces, 'facilities');
    } else if (type === 'PERK') {
      const p = perkById.get(str(shop.perkId));
      if (p && p.enabled === false) {
        warn(`PERK shop ${shop.shopId} references disabled perk: ${p.perkId}`, 'facilities');
      }
    } else if (type === 'SKILL') {
      const sk = skillById.get(str(shop.skillId));
      if (sk && sk.enabled === false) {
        warn(`SKILL shop ${shop.shopId} references disabled skill: ${sk.skillId}`, 'facilities');
      }
    } else if (type === 'REPAIR') {
      const wid = str(shop.weaponId);
      if (wid && !weaponIds.has(wid)) {
        err(`REPAIR shop ${shop.shopId} references missing weaponId: ${wid}`, 'facilities');
      }
    }
  });

  // --- 7. PowerSwitches (ported) ---
  arr(s.powerSwitches).forEach(sw => {
    const aid = str(sw.areaId);
    if (aid && !areaIds.has(aid)) err(`Power switch ${sw.switchId || ''} references missing areaId: ${aid}`, 'facilities');
    if (!str(sw.location && sw.location.world) && !str(s.world)) {
      err(`Power switch ${sw.switchId || ''} must have location.world or map.world.`, 'facilities');
    }
  });

  // --- 8. TeamMachines (ported + new) ---
  arr(s.teamMachines).forEach(machine => {
    const aid = str(machine.areaId);
    if (aid && !areaIds.has(aid)) err(`Team machine ${machine.machineId || ''} references missing areaId: ${aid}`, 'facilities');
    if (!str(machine.location && machine.location.world) && !str(s.world)) {
      err(`Team machine ${machine.machineId || ''} must have location.world or map.world.`, 'facilities');
    }
    const rows = Math.max(1, Math.min(6, machine.guiRows ?? 3));
    const maxSlots = rows * 9;
    const seenOptIds = new Set();
    const seenSlots = new Set();
    arr(machine.options).forEach(opt => {
      const oid = str(opt.optionId);
      if (oid) {
        if (seenOptIds.has(oid)) err(`Team machine ${machine.machineId} has duplicate optionId: ${oid}`, 'facilities');
        seenOptIds.add(oid);
      }
      if (typeof opt.slot === 'number') {
        if (seenSlots.has(opt.slot)) err(`Team machine ${machine.machineId} has duplicate GUI slot: ${opt.slot}`, 'facilities');
        seenSlots.add(opt.slot);
        if (opt.slot < 0 || opt.slot >= maxSlots) {
          err(`Team machine ${machine.machineId} option ${opt.optionId} slot is outside its GUI.`, 'facilities');
        }
      }
      const oType = upper(opt.type);
      if (!oType && arr(opt.effects).length === 0 && arr(opt.presetIds).length === 0) {
        err(`Team machine ${machine.machineId} option ${opt.optionId} has invalid type: ${opt.type || ''}`, 'facilities');
      }
      if (oType === 'DRAGON_WRATH' && (opt.range || 0) <= 0) {
        err(`Team machine ${machine.machineId} option ${opt.optionId} range must be greater than 0.`, 'facilities');
      }
      const optLabel = `Team machine ${machine.machineId} option ${opt.optionId}`;
      arr(opt.presetIds).forEach(pid => {
        const id = str(pid);
        if (id && !presetIds.has(id)) err(`${optLabel} references missing effectPreset: ${id}`, 'facilities');
      });
      arr(opt.effects).forEach((eff, idx) => {
        const effLabel = `${optLabel} effects[${idx}]`;
        if (upper(eff.type) === 'POTION_EFFECT' && !str(eff.potionType)) {
          err(`${effLabel} POTION_EFFECT requires potionType.`, 'facilities');
        }
        checkTargetIds(effLabel, eff.targetWeaponIds, eff.targetMobIds, 'facilities');
        checkCondition(`${effLabel}.condition`, eff.condition, 'facilities', 0);
      });
    });
  });

  // --- 9. UltimateMachines (ported + requiresPower) ---
  arr(s.ultimateMachines).forEach(machine => {
    const aid = str(machine.areaId);
    if (aid && !areaIds.has(aid)) err(`Ultimate machine ${machine.machineId || ''} references missing areaId: ${aid}`, 'facilities');
    if (!str(machine.location && machine.location.world) && !str(s.world)) {
      err(`Ultimate machine ${machine.machineId || ''} must have location.world or map.world.`, 'facilities');
    }
  });
  if (arr(s.powerSwitches).length === 0 && arr(s.ultimateMachines).some(m => m.requiresPower)) {
    err('Map has ultimateMachines with requiresPower=true but no powerSwitches are configured.', 'facilities');
  }

  // --- 10. PowerUps & PowerUpRoundPatterns (ported + new) ---
  arr(c.powerUps).forEach(pu => {
    const label = `Power-up ${pu.powerUpId || ''}`;
    const pType = upper(pu.type);
    if (!pType && arr(pu.effects).length === 0 && arr(pu.presetIds).length === 0) {
      err(`${label} has invalid type: ${pu.type || ''}`, 'progression');
    }
    if ((pType === 'INSTA_KILL' || pType === 'DOUBLE_GOLD') && (pu.durationTicks || 0) === 0) {
      warn(`${label} has durationTicks=0; timed effect will not be applied.`, 'progression');
    }
    arr(pu.presetIds).forEach(pid => {
      const id = str(pid);
      if (id && !presetIds.has(id)) err(`${label} references missing effectPreset: ${id}`, 'progression');
    });
    arr(pu.effects).forEach((eff, idx) => {
      const effLabel = `${label} effects[${idx}]`;
      if (upper(eff.type) === 'POTION_EFFECT' && !str(eff.potionType)) {
        err(`${label} POTION_EFFECT has invalid potionType: ${eff.potionType || ''}`, 'progression');
      }
      checkTargetIds(effLabel, eff.targetWeaponIds, eff.targetMobIds, 'progression');
      checkCondition(`${effLabel}.condition`, eff.condition, 'progression', 0);
    });
  });

  (function checkPowerUpRoundPatterns() {
    const globalDefs = arr(shared.powerUpRoundPatternDefinitions);
    const seenGlobal = new Set();
    const globalPatternIds = new Set();
    globalDefs.forEach(def => {
      const pid = str(def.patternId);
      if (!pid) return;
      if (seenGlobal.has(pid)) err(`Duplicate global power-up round patternId: ${pid}`, 'progression');
      seenGlobal.add(pid);
      globalPatternIds.add(pid);
    });
    const seenSel = new Set();
    arr(c.powerUpRoundPatterns).forEach(sel => {
      const pid = str(sel.powerUpId);
      const label = `Power-up round patterns ${pid}`;
      if (pid) {
        if (seenSel.has(pid)) err(`Duplicate powerUpRoundPatterns powerUpId: ${pid}`, 'progression');
        seenSel.add(pid);
        if (!powerUpIds.has(pid)) err(`${label} references missing power-up: ${pid}`, 'progression');
      }
      const checkedPatterns = new Set();
      arr(sel.patternIds).forEach(patId => {
        const p = str(patId);
        if (!p || checkedPatterns.has(p)) return;
        checkedPatterns.add(p);
        if (!globalPatternIds.has(p)) err(`${label} references missing global patternId: ${p}`, 'progression');
      });
    });
  })();

  // --- 11. LuckyChests (ported + new) ---
  arr(s.luckyChests).forEach(chest => {
    const aid = str(chest.areaId);
    if (aid && !areaIds.has(aid)) err(`Lucky chest ${chest.chestId || ''} references missing areaId: ${aid}`, 'facilities');
    if (!str(chest.location && chest.location.world) && !str(s.world)) {
      err(`Lucky chest ${chest.chestId || ''} must have location.world or map.world.`, 'facilities');
    }
    const seenWeapons = new Set();
    arr(chest.weaponPool).forEach(entry => {
      const wid = str(entry.weaponId);
      if (!wid) return;
      if (!weaponIds.has(wid)) err(`Lucky chest ${chest.chestId} references missing weaponId: ${wid}`, 'facilities');
      if (seenWeapons.has(wid)) warn(`Lucky chest ${chest.chestId} weaponPool contains duplicate weaponId: ${wid}`, 'facilities');
      seenWeapons.add(wid);
    });
  });
};

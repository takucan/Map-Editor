(function (root) {
  'use strict';

  root.ZombiesChecks = root.ZombiesChecks || {};

  function norm(s) {
    return String(s || '').trim().toUpperCase();
  }

  function normLower(s) {
    return String(s || '').trim().toLowerCase();
  }

  function isBlank(s) {
    return s == null || String(s).trim() === '';
  }

  function checkEffectCueList(label, cues, err) {
    (cues || []).forEach(function (cue, idx) {
      if (!cue) return;
      var duration = Number(cue.durationTicks || 0);
      var interval = Number(cue.intervalTicks == null ? 2 : cue.intervalTicks);
      if (duration > 0 && interval <= 0) {
        err(label + ' effectCues[' + idx + '] intervalTicks must be greater than 0 when durationTicks is set.', 'weapons');
      }
    });
  }

  function checkRepairShopIds(label, repairShopIds, shopsByLowerId, err) {
    (repairShopIds || []).forEach(function (rawId) {
      var trimmed = String(rawId == null ? '' : rawId).trim();
      if (!trimmed) {
        err(label + ' has blank entry in repairShopIds.', 'weapons');
        return;
      }
      var shop = shopsByLowerId[trimmed.toLowerCase()];
      if (!shop) {
        err(label + ' repairShopIds references missing shopId: ' + rawId, 'weapons');
      } else if (norm(shop.type) !== 'REPAIR') {
        err(label + ' repairShopIds references non-REPAIR shop ' + shop.shopId + ' (type=' + shop.type + ').', 'weapons');
      }
    });
  }

  root.ZombiesChecks.weapons = function (ctx) {
    var c = ctx.c || {};
    var s = ctx.s || {};
    var shared = ctx.shared || {};
    var err = ctx.err;
    var warn = ctx.warn;

    var weaponIds = new Set();
    (c.weapons || []).concat(shared.weapons || []).forEach(function (w) {
      if (w && !isBlank(w.weaponId)) weaponIds.add(String(w.weaponId));
    });

    var mobIds = new Set();
    (c.mobs || []).concat(shared.mobs || []).forEach(function (m) {
      if (m && !isBlank(m.mobId)) mobIds.add(String(m.mobId));
    });

    var exclusionIds = new Set();
    weaponIds.forEach(function (id) { exclusionIds.add(normLower(id)); });
    (c.perks || []).concat(shared.perks || []).forEach(function (p) {
      if (p && !isBlank(p.perkId)) exclusionIds.add(normLower(p.perkId));
    });
    (c.skills || []).concat(shared.skills || []).forEach(function (sk) {
      if (sk && !isBlank(sk.skillId)) exclusionIds.add(normLower(sk.skillId));
    });

    var shopsByLowerId = {};
    (s.shops || []).forEach(function (sh) {
      if (sh && !isBlank(sh.shopId)) {
        shopsByLowerId[normLower(sh.shopId)] = sh;
      }
    });

    // --- Weapons ---
    (c.weapons || []).forEach(function (weapon) {
      if (!weapon) return;
      var wid = weapon.weaponId || '';
      var label = 'Weapon ' + wid;

      // Ported from ConfigValidator.kt
      if (isBlank(weapon.displayName)) {
        warn(label + ' displayName is empty.', 'weapons');
      }
      if (isBlank(weapon.fireMode) && isBlank(weapon.deliveryMode)) {
        err(label + ' must have fireMode or deliveryMode.', 'weapons');
      }
      var mode = norm(weapon.fireMode);
      if (mode === 'SPECIAL') {
        if (!(Number(weapon.specialRadius) > 0)) {
          err(label + ' SPECIAL requires specialRadius greater than 0.', 'weapons');
        }
        if (!(Number(weapon.specialMaxTargets) > 0)) {
          err(label + ' SPECIAL requires specialMaxTargets greater than 0.', 'weapons');
        }
      }
      if (Number(weapon.soundVolume) > 4.0) {
        warn(label + ' sound volume is very high: ' + weapon.soundVolume, 'weapons');
      }
      if (Number(weapon.emptySoundVolume) > 4.0) {
        warn(label + ' emptySound volume is very high: ' + weapon.emptySoundVolume, 'weapons');
      }
      (weapon.targetMobIds || []).forEach(function (mid) {
        if (!isBlank(mid) && !mobIds.has(String(mid))) {
          err(label + ' references missing targetMobId: ' + mid, 'weapons');
        }
      });
      checkEffectCueList(label + ' effectCues', weapon.effectCues, err);
      checkEffectCueList(label + ' hitEffectCues', weapon.hitEffectCues, err);
      checkEffectCueList(label + ' criticalHitEffectCues', weapon.criticalHitEffectCues, err);

      // New checks (matching WeaponChecks.kt)
      checkRepairShopIds(label, weapon.repairShopIds, shopsByLowerId, err);
      if (Number(weapon.maxDurability || 0) > 0 && Number(weapon.durabilityCostPerShot == null ? 1 : weapon.durabilityCostPerShot) <= 0) {
        warn(label + ' has maxDurability=' + weapon.maxDurability + ' but durabilityCostPerShot is ' + weapon.durabilityCostPerShot + '.', 'weapons');
      }
      var selfLower = normLower(wid);
      (weapon.incompatibleIds || []).forEach(function (rawId) {
        var lower = normLower(rawId);
        if (!lower) return;
        if (lower === selfLower) {
          warn(label + ' lists itself in incompatibleIds.', 'weapons');
        } else if (!exclusionIds.has(lower)) {
          warn(label + ' incompatibleIds references unknown id: ' + rawId, 'weapons');
        }
      });

      if (mode === 'SHOTGUN' && Number(weapon.pelletCount == null ? 1 : weapon.pelletCount) <= 1) {
        warn(label + ' uses fireMode=SHOTGUN with pelletCount=' + weapon.pelletCount + '.', 'weapons');
      }
      if (mode === 'BURST' && Number(weapon.burstCount == null ? 1 : weapon.burstCount) <= 1) {
        warn(label + ' uses fireMode=BURST with burstCount=' + weapon.burstCount + '.', 'weapons');
      }
      var chainTargets = Number(weapon.chainTargets || 0);
      var chainRadius = Number(weapon.chainRadius || 0);
      if (mode === 'CHAIN' && (chainTargets <= 0 || chainRadius <= 0)) {
        warn(label + ' uses fireMode=CHAIN without positive chainTargets and chainRadius.', 'weapons');
      } else if ((chainTargets > 0) !== (chainRadius > 0)) {
        warn(label + ' sets only one of chainTargets/chainRadius; chaining requires both > 0.', 'weapons');
      }
      if (mode === 'PROJECTILE_EXPLOSIVE' && !(Number(weapon.explosionRadius || 0) > 0)) {
        warn(label + ' uses fireMode=PROJECTILE_EXPLOSIVE with explosionRadius <= 0.', 'weapons');
      }
      if (mode === 'TYPE_EFFECTIVE' && !(weapon.targetMobIds || []).length) {
        warn(label + ' uses fireMode=TYPE_EFFECTIVE with empty targetMobIds.', 'weapons');
      }
    });

    // --- Ultimates ---
    var ultimates = c.ultimates || [];
    var stageKeys = new Set();
    var levelsByWeapon = {};
    ultimates.forEach(function (u) {
      if (!u) return;
      var wid = String(u.weaponId || '');
      var lvl = Number(u.level || 0);
      if (!isBlank(wid) && lvl > 0) {
        var key = wid + '\0' + lvl;
        if (stageKeys.has(key)) {
          err('Duplicate ultimate stage for weapon ' + wid + ' level ' + lvl + '.', 'weapons');
        }
        stageKeys.add(key);
        if (!levelsByWeapon[wid]) levelsByWeapon[wid] = [];
        levelsByWeapon[wid].push(lvl);
      }
    });
    Object.keys(levelsByWeapon).forEach(function (wid) {
      var distinct = Array.from(new Set(levelsByWeapon[wid])).sort(function (a, b) { return a - b; });
      var contiguous = distinct.every(function (v, idx) { return v === idx + 1; });
      if (distinct.length > 0 && !contiguous) {
        warn('Ultimate stages for weapon ' + wid + ' are not contiguous from 1; configured levels=' + distinct.join(',') + '.', 'weapons');
      }
    });
    ultimates.forEach(function (u) {
      if (!u) return;
      var wid = String(u.weaponId || '');
      if (!isBlank(wid) && !weaponIds.has(wid)) {
        err('Ultimate references missing weaponId: ' + wid, 'weapons');
      }
      if (Number(u.soundVolume) > 4.0) {
        warn('Ultimate ' + wid + ' sound volume is very high: ' + u.soundVolume, 'weapons');
      }
      checkEffectCueList('Ultimate ' + wid + ' effectCues', u.effectCues, err);
      checkEffectCueList('Ultimate ' + wid + ' hitEffectCues', u.hitEffectCues, err);
      checkEffectCueList('Ultimate ' + wid + ' criticalHitEffectCues', u.criticalHitEffectCues, err);

      // New check (matching WeaponChecks.kt)
      (u.targetMobIds || []).forEach(function (mid) {
        if (!isBlank(mid) && !mobIds.has(String(mid))) {
          err('Ultimate ' + wid + ' (level ' + u.level + ') references missing targetMobId: ' + mid, 'weapons');
        }
      });
    });

    // --- Melee Weapon ---
    if (c.meleeWeapon) {
      var melee = c.meleeWeapon;
      var mSlot = melee.slot;
      var initialGunSlots = c.initialGunSlots || [1, 2];
      if (melee.enabled !== false && mSlot != null && Number(mSlot) >= 0 && initialGunSlots.indexOf(Number(mSlot) + 1) >= 0) {
        warn('meleeWeapon.slot overlaps initialGunSlots: ' + (Number(mSlot) + 1), 'weapons');
      }
      checkEffectCueList('meleeWeapon', melee.effectCues, err);

      // New checks (matching WeaponChecks.kt)
      checkRepairShopIds('meleeWeapon', melee.repairShopIds, shopsByLowerId, err);
      if (Number(melee.maxDurability || 0) > 0 && Number(melee.durabilityCostPerHit == null ? 1 : melee.durabilityCostPerHit) <= 0 && Number(melee.durabilityCostPerRightClick || 0) <= 0) {
        warn('meleeWeapon has maxDurability=' + melee.maxDurability + ' but both durabilityCostPerHit and durabilityCostPerRightClick are 0.', 'weapons');
      }
      (melee.targetMobIds || []).forEach(function (mid) {
        if (!isBlank(mid) && !mobIds.has(String(mid))) {
          err('meleeWeapon references missing targetMobId: ' + mid, 'weapons');
        }
      });
      var action = norm(melee.rightClickAction);
      if (action === 'WEAPON_FIRE') {
        if (isBlank(melee.rightClickWeaponId)) {
          err('meleeWeapon rightClickAction=WEAPON_FIRE requires rightClickWeaponId.', 'weapons');
        } else if (!weaponIds.has(String(melee.rightClickWeaponId))) {
          err('meleeWeapon rightClickWeaponId references missing weaponId: ' + melee.rightClickWeaponId, 'weapons');
        }
      } else if (action === 'SKILL_EFFECTS' || action === 'CUSTOM') {
        if (!(melee.rightClickEffects || []).length && !(melee.rightClickPresetIds || []).length) {
          warn('meleeWeapon rightClickAction=' + action + ' has no rightClickEffects configured.', 'weapons');
        }
      } else if (action === 'SWEEP' || action === 'SPECIAL') {
        if (!(Number(melee.rightClickRadius || 0) > 0)) {
          warn('meleeWeapon rightClickAction=' + action + ' has rightClickRadius <= 0; runtime clamps to 0.5.', 'weapons');
        }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

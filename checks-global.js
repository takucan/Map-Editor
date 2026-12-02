(function (root) {
  'use strict';

  const SAFE_ID = /^[A-Za-z0-9_-]+$/;

  function checkUniqueIds(list, idField, label, view, err) {
    const seen = new Set();
    (list || []).forEach((item, index) => {
      const id = item && typeof item[idField] === 'string' ? item[idField] : '';
      if (id.trim() === '') {
        err(`${label}[${index}].${idField} is required.`, view);
      } else {
        if (!SAFE_ID.test(id)) {
          err(`${label}[${index}].${idField} '${id}' may contain only ASCII letters, digits, underscores, and hyphens.`, view);
        }
        if (seen.has(id)) {
          err(`Duplicate ${label}.${idField}: '${id}'.`, view);
        } else {
          seen.add(id);
        }
      }
    });
    return seen;
  }

  root.ZombiesChecks = root.ZombiesChecks || {};
  root.ZombiesChecks.global = function (ctx) {
    const shared = (ctx && ctx.shared) || {};
    const err = ctx.err;
    const warn = ctx.warn;

    const weaponIds = checkUniqueIds(shared.weapons, 'weaponId', 'global.weapons', 'weapons', err);
    const mobIds = checkUniqueIds(shared.mobs, 'mobId', 'global.mobs', 'mobs', err);
    checkUniqueIds(shared.perks, 'perkId', 'global.perks', 'progression', err);
    checkUniqueIds(shared.skills, 'skillId', 'global.skills', 'progression', err);
    checkUniqueIds(shared.luckyChests, 'chestId', 'global.luckyChests', 'facilities', err);
    const powerUpIds = checkUniqueIds(shared.powerUps, 'powerUpId', 'global.powerUps', 'progression', err);
    checkUniqueIds(shared.powerUpRoundPatternDefinitions, 'patternId', 'global.powerUpRoundPatternDefinitions', 'rounds', err);
    checkUniqueIds(shared.roundSets, 'roundSetId', 'global.roundSets', 'rounds', err);
    checkUniqueIds(shared.effectPresets, 'presetId', 'global.effectPresets', 'progression', err);

    const seenTiers = new Set();
    (shared.armorTiers || []).forEach((tierObj, index) => {
      const tier = tierObj && tierObj.tier;
      if (typeof tier === 'number') {
        if (tier < 1) err(`global.armorTiers[${index}].tier must be >= 1 (was ${tier}).`, 'progression');
        if (seenTiers.has(tier)) err(`Duplicate global armorTier: ${tier}.`, 'progression');
        seenTiers.add(tier);
      }
    });

    (shared.weapons || []).forEach(weapon => {
      (weapon.targetMobIds || []).forEach(mobId => {
        if (mobId && String(mobId).trim() !== '' && !mobIds.has(mobId)) {
          warn(`Global weapon '${weapon.weaponId}' targetMobIds references mobId not in global mobs: '${mobId}'.`, 'weapons');
        }
      });
    });

    const ultByWeapon = new Map();
    const ultStageKeys = new Set();
    (shared.ultimates || []).forEach((ult, index) => {
      const wid = ult && typeof ult.weaponId === 'string' ? ult.weaponId : '';
      const lvl = ult && typeof ult.level === 'number' ? ult.level : 0;
      if (wid.trim() === '') {
        err(`global.ultimates[${index}].weaponId is required.`, 'weapons');
      } else {
        if (!SAFE_ID.test(wid)) {
          err(`global.ultimates[${index}].weaponId '${wid}' may contain only ASCII letters, digits, underscores, and hyphens.`, 'weapons');
        }
        if (!weaponIds.has(wid)) {
          err(`Global ultimate references missing global weaponId: '${wid}'.`, 'weapons');
        }
        if (lvl > 0) {
          const key = `${wid}\0${lvl}`;
          if (ultStageKeys.has(key)) {
            err(`Duplicate global ultimate stage for weaponId '${wid}' level ${lvl}.`, 'weapons');
          }
          ultStageKeys.add(key);
        }
        if (!ultByWeapon.has(wid)) ultByWeapon.set(wid, []);
        if (lvl > 0) ultByWeapon.get(wid).push(lvl);
      }
      ((ult && ult.targetMobIds) || []).forEach(mobId => {
        if (mobId && String(mobId).trim() !== '' && !mobIds.has(mobId)) {
          warn(`Global ultimate '${wid}' targetMobIds references mobId not in global mobs: '${mobId}'.`, 'weapons');
        }
      });
    });
    for (const [wid, lvls] of ultByWeapon.entries()) {
      const distinct = Array.from(new Set(lvls)).sort((a, b) => a - b);
      const contiguous = distinct.every((v, i) => v === i + 1);
      if (distinct.length > 0 && !contiguous) {
        warn(`Global ultimate stages for '${wid}' are not contiguous from 1 (levels=${distinct.join(',')}).`, 'weapons');
      }
    }

    (shared.luckyChests || []).forEach(chest => {
      (chest.weaponPool || []).forEach(entry => {
        if (entry && entry.weaponId && String(entry.weaponId).trim() !== '' && !weaponIds.has(entry.weaponId)) {
          warn(`Global luckyChest '${chest.chestId}' references weaponId not in global weapons: '${entry.weaponId}'.`, 'facilities');
        }
      });
    });

    (shared.mobs || []).forEach(mob => {
      if (mob.gunAttack && mob.gunAttack.weaponId && String(mob.gunAttack.weaponId).trim() !== '' && !weaponIds.has(mob.gunAttack.weaponId)) {
        warn(`Global mob '${mob.mobId}' gunAttack references weaponId not in global weapons: '${mob.gunAttack.weaponId}'.`, 'mobs');
      }
      if (mob.deathSummon && mob.deathSummon.mobId && String(mob.deathSummon.mobId).trim() !== '' && !mobIds.has(mob.deathSummon.mobId)) {
        warn(`Global mob '${mob.mobId}' deathSummon references mobId not in global mobs: '${mob.deathSummon.mobId}'.`, 'mobs');
      }
      (mob.abilityConfigs || []).forEach(ab => {
        if (ab && ab.mobId && String(ab.mobId).trim() !== '' && !mobIds.has(ab.mobId)) {
          warn(`Global mob '${mob.mobId}' ability '${ab.type || ''}' references mobId not in global mobs: '${ab.mobId}'.`, 'mobs');
        }
        if (ab && ab.weaponId && String(ab.weaponId).trim() !== '' && !weaponIds.has(ab.weaponId)) {
          warn(`Global mob '${mob.mobId}' ability '${ab.type || ''}' references weaponId not in global weapons: '${ab.weaponId}'.`, 'mobs');
        }
      });
      if (mob.powerUpDrop && Array.isArray(mob.powerUpDrop.powerUpIds)) {
        mob.powerUpDrop.powerUpIds.forEach(pid => {
          if (pid && String(pid).trim() !== '' && !powerUpIds.has(pid)) {
            warn(`Global mob '${mob.mobId}' powerUpDrop references powerUpId not in global powerUps: '${pid}'.`, 'mobs');
          }
        });
      }
    });

    (shared.roundSets || []).forEach(rs => {
      const seenRounds = new Set();
      (rs.rounds || []).forEach(rd => {
        if (seenRounds.has(rd.roundNumber)) {
          err(`Global roundSet '${rs.roundSetId}' has duplicate roundNumber: ${rd.roundNumber}.`, 'rounds');
        }
        seenRounds.add(rd.roundNumber);
        (rd.waves || []).forEach(wv => {
          (wv.entries || []).forEach(en => {
            if (en && en.mobId && String(en.mobId).trim() !== '' && !mobIds.has(en.mobId)) {
              warn(`Global roundSet '${rs.roundSetId}' round ${rd.roundNumber} references mobId not in global mobs: '${en.mobId}'.`, 'rounds');
            }
          });
        });
      });
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

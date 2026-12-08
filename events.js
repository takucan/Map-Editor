'use strict';

function bindDynamic() {
  document.querySelectorAll('[data-path]').forEach(el => {
    el.addEventListener('change', () => {
      if (!state.project) return;
      const path = el.dataset.path;
      let val;
      if (el.type === 'checkbox') val = el.checked;
      else if (el.dataset.tribool === 'true') val = el.value === 'true' ? true : el.value === 'false' ? false : null;
      else if (el.dataset.lines === 'true') val = el.value.split('\n').map(s => s.trimEnd()).filter(Boolean);
      else if (el.dataset.array === 'true') {
        const parts = el.value.split(',').map(s => s.trim()).filter(Boolean);
        val = el.dataset.arrayNum === 'true' ? parts.map(Number).filter(n => !Number.isNaN(n)) : parts;
      } else if (el.type === 'number' || el.dataset.num === 'true') {
        if (el.value === '' && el.dataset.nullable === 'true') val = null;
        else val = el.value === '' ? 0 : Number(el.value);
      } else {
        val = el.value;
      }
      mutate(() => {
        pathSet(state.project, path, val);
        if (path === 'content.victoryCondition.type') {
          state.project.content.victoryCondition = buildDefaultVictoryCondition(val, state.project);
        } else if (path === 'content.defeatCondition.type') {
          state.project.content.defeatCondition = buildDefaultDefeatCondition(val, state.project);
        } else if (path === 'content.progression.perkSlots') {
          state.project.content.progression.maxPerks = Array.isArray(val) ? val.length : 0;
        } else if (path === 'content.progression.skillSlots') {
          const arr = Array.isArray(val) ? val : [];
          state.project.content.progression.maxSkills = arr.length;
          if (arr.length > 0) state.project.content.progression.skillSlot = arr[0];
        } else if (path === 'content.meleeWeapon.slot') {
          state.project.content.meleeWeapon.enabled = Number(val) >= 0;
        }
      });
    });
  });

  document.querySelectorAll('[data-expr-num-path]').forEach(el => {
    el.addEventListener('change', () => {
      if (!state.project) return;
      const numPath = el.dataset.exprNumPath;
      const exprPath = el.dataset.exprPath;
      const raw = el.value.trim();
      const isPlainNum = raw !== '' && /^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(raw);
      mutate(() => {
        if (raw === '') {
          pathSet(state.project, numPath, 0);
          if (exprPath) pathSet(state.project, exprPath, '');
        } else if (isPlainNum) {
          pathSet(state.project, numPath, Number(raw));
          if (exprPath) pathSet(state.project, exprPath, '');
        } else {
          if (exprPath) pathSet(state.project, exprPath, raw);
        }
      });
    });
  });

  document.querySelectorAll('[data-color-picker]').forEach(el => {
    el.addEventListener('change', () => {
      if (!state.project) return;
      const path = el.dataset.colorPicker;
      mutate(() => pathSet(state.project, path, el.value.toUpperCase()));
    });
  });

  document.querySelectorAll('[data-melee-slot-1based]').forEach(el => {
    el.addEventListener('change', () => {
      if (!state.project?.content?.meleeWeapon) return;
      const raw = el.value.trim();
      mutate(() => {
        if (!raw) {
          state.project.content.meleeWeapon.slot = null;
          state.project.content.meleeWeapon.enabled = false;
        } else {
          const n = Math.max(1, Math.min(36, Math.round(Number(raw) || 1)));
          state.project.content.meleeWeapon.slot = n - 1;
          state.project.content.meleeWeapon.enabled = true;
        }
      });
    });
  });

  document.querySelectorAll('[data-init-weapon-idx]').forEach(sel => sel.addEventListener('change', () => {
    const idx = Number(sel.dataset.initWeaponIdx);
    mutate(p => {
      if (!p.content.initialWeaponIds || !p.content.initialWeaponIds.length) {
        p.content.initialWeaponIds = p.content.initialWeaponId ? [p.content.initialWeaponId] : [];
      }
      p.content.initialWeaponIds[idx] = sel.value;
      p.content.initialWeaponId = p.content.initialWeaponIds[0] || '';
    });
  }));

  document.querySelectorAll('[data-mob-mainhand-mode]').forEach(sel => sel.addEventListener('change', () => {
    const mi = Number(sel.dataset.mobMainhandMode);
    const mode = sel.value;
    mutate(p => {
      const mob = p.content.mobs[mi];
      if (!mob) return;
      if (mode === 'GUN') {
        if (!mob.gunAttack) mob.gunAttack = defaultMobGunAttack();
        if (mob.equipmentItems && mob.equipmentItems.mainhand) {
          delete mob.equipmentItems.mainhand;
        }
      } else {
        mob.gunAttack = null;
        mob.equipmentItems = mob.equipmentItems || {};
        if (!mob.equipmentItems.mainhand) {
          mob.equipmentItems.mainhand = { material: 'IRON_SWORD', displayName: '', leatherColor: '', customModelData: null, unbreakable: true, glint: false, enchantments: {}, headTexture: '' };
        }
      }
    });
  }));

  document.querySelectorAll('[data-init-perk-idx]').forEach(sel => sel.addEventListener('change', () => {
    const idx = Number(sel.dataset.initPerkIdx);
    mutate(p => {
      p.content.initialPerkIds ??= [];
      p.content.initialPerkIds[idx] = sel.value;
    });
  }));

  document.querySelectorAll('[data-toggle-initial-area]').forEach(cb => cb.addEventListener('change', () => {
    const id = cb.dataset.toggleInitialArea;
    mutate(p => {
      const set = new Set(p.content.initialAreas || []);
      if (cb.checked) set.add(id); else set.delete(id);
      p.content.initialAreas = [...set];
    });
  }));

  document.querySelectorAll('[data-toggle-role-disabled-weapon]').forEach(cb => cb.addEventListener('change', () => {
    const weaponId = cb.dataset.toggleRoleDisabledWeapon;
    const ri = Number(cb.dataset.roleIndex);
    mutate(p => {
      const role = p.content.roleProfiles?.[ri];
      if (!role) return;
      const list = Array.isArray(role.disabledWeaponIds) ? [...role.disabledWeaponIds] : [];
      const key = String(weaponId || '').trim().toLowerCase();
      const filtered = list.filter(x => String(x || '').trim().toLowerCase() !== key);
      if (cb.checked) filtered.push(weaponId);
      role.disabledWeaponIds = filtered;
    });
  }));

  document.querySelectorAll('[data-toggle-role-attackable-role]').forEach(cb => cb.addEventListener('change', () => {
    const targetRoleId = cb.dataset.toggleRoleAttackableRole;
    const ri = Number(cb.dataset.roleIndex);
    mutate(p => {
      const role = p.content.roleProfiles?.[ri];
      if (!role) return;
      const list = Array.isArray(role.attackableRoleIds) ? [...role.attackableRoleIds] : [];
      const key = String(targetRoleId || '').trim().toLowerCase();
      const filtered = list.filter(x => String(x || '').trim().toLowerCase() !== key);
      if (cb.checked) filtered.push(targetRoleId);
      role.attackableRoleIds = filtered;
    });
  }));

  document.querySelectorAll('[data-role-quick-ov]').forEach(el => el.addEventListener('change', () => {
    const key = el.dataset.roleQuickOv;
    const ri = Number(el.dataset.roleIndex);
    const raw = el.value;
    mutate(p => {
      const role = p.content.roleProfiles?.[ri];
      if (!role) return;
      role.overrides = role.overrides ? { ...role.overrides } : {};
      if (key === 'initialWeaponId') {
        if (raw === '__BASE__') {
          delete role.overrides.initialWeaponId;
          delete role.overrides.initialWeaponIds;
        } else {
          role.overrides.initialWeaponId = raw;
          role.overrides.initialWeaponIds = raw ? [raw] : [];
          role.advanced = true;
        }
      } else if (key === 'initialArmorTier') {
        if (raw === '__BASE__') {
          delete role.overrides.initialArmorTier;
        } else {
          role.overrides.initialArmorTier = Number(raw) || 0;
          role.advanced = true;
        }
      } else if (key === 'initialSkillId') {
        if (raw === '__BASE__') {
          delete role.overrides.initialSkillId;
        } else {
          role.overrides.initialSkillId = raw;
          role.advanced = true;
        }
      } else if (key === 'initialGunSlots') {
        const trimmed = raw.trim();
        if (!trimmed) {
          delete role.overrides.initialGunSlots;
        } else {
          const parts = trimmed.split(',').map(s => Number(s.trim())).filter(n => Number.isInteger(n) && n >= 1 && n <= 36);
          role.overrides.initialGunSlots = parts;
          role.advanced = true;
        }
      }
      if (!Object.keys(role.overrides).length) {
        role.overrides = null;
      }
    });
    if (state.activeRoleId) {
      rebuildActiveProjectView();
      render();
    }
  }));

  document.querySelectorAll('[data-toggle-gun-slot]').forEach(cb => cb.addEventListener('change', () => {
    const slot = Number(cb.dataset.toggleGunSlot);
    mutate(p => {
      const set = new Set(p.content.initialGunSlots || []);
      if (cb.checked) set.add(slot); else set.delete(slot);
      p.content.initialGunSlots = [...set].sort((a, b) => a - b);
    });
  }));

  document.querySelectorAll('[data-mob-hook]').forEach(cb => cb.addEventListener('change', () => {
    const [mi, hook] = cb.dataset.mobHook.split(':');
    mutate(p => {
      const m = p.content.mobs[Number(mi)];
      const set = new Set(m.abilities || []);
      if (cb.checked) set.add(hook); else set.delete(hook);
      m.abilities = [...set];
    });
  }));

  document.querySelectorAll('[data-ai-tag]').forEach(cb => cb.addEventListener('change', () => {
    const [ni, tag] = cb.dataset.aiTag.split(':');
    mutate(p => {
      const n = p.spatial.aiGraph.nodes[Number(ni)];
      const set = new Set(n.tags || []);
      if (cb.checked) set.add(tag); else set.delete(tag);
      n.tags = [...set];
    });
  }));

  document.querySelectorAll('[data-powerup-pat]').forEach(cb => cb.addEventListener('change', () => {
    const [si, patId] = cb.dataset.powerupPat.split(':');
    mutate(p => {
      const sel = p.content.powerUpRoundPatterns[Number(si)];
      const set = new Set(sel.patternIds || []);
      if (cb.checked) set.add(patId); else set.delete(patId);
      sel.patternIds = [...set];
    });
  }));

  document.querySelectorAll('[data-custom-pat]').forEach(inp => inp.addEventListener('change', () => {
    const [si, ci] = inp.dataset.customPat.split(':').map(Number);
    mutate(p => {
      p.content.powerUpRoundPatterns[si].customPatterns[ci] = inp.value.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !Number.isNaN(n) && n > 0);
    });
  }));

  document.querySelectorAll('[data-ench-key]').forEach(inp => inp.addEventListener('change', () => {
    const path = inp.dataset.enchKey;
    const oldKey = inp.dataset.oldKey;
    const newKey = inp.value.trim().toUpperCase();
    if (!newKey) return;
    mutate(() => {
      const item = pathGet(state.project, path);
      const val = item.enchantments[oldKey] ?? 1;
      delete item.enchantments[oldKey];
      item.enchantments[newKey] = val;
    });
  }));

  document.querySelectorAll('[data-ench-val]').forEach(inp => inp.addEventListener('change', () => {
    const full = inp.dataset.enchVal;
    const idx = full.lastIndexOf('.');
    const itemPath = full.slice(0, idx);
    const key = full.slice(idx + 1);
    mutate(() => {
      const item = pathGet(state.project, itemPath);
      item.enchantments[key] = Math.max(1, Number(inp.value || 1));
    });
  }));

  const search = document.querySelector('[data-role="search"]');
  if (search) search.addEventListener('input', () => { state.query = search.value; render(); });
  const sort = document.querySelector('[data-role="sort"]');
  if (sort) sort.addEventListener('change', () => { state.sort = sort.value; render(); });
  const tierSel = document.querySelector('[data-role="ultimate-tier-select"]');
  if (tierSel) tierSel.addEventListener('change', () => {
    state.selected['content.ultimates.idx'] = tierSel.value;
    render();
  });
  const hsPrevSel = document.querySelector('[data-role="hs-preview-entity"]');
  if (hsPrevSel) hsPrevSel.addEventListener('change', () => {
    state.selected['hs.previewEntity'] = hsPrevSel.value;
    render();
  });

  const ensureMobDrop = (mob) => {
    mob.powerUpDrop ??= { chance: 0, powerUpIds: [], allowedWaves: [], minRound: 1, maxRound: 999 };
    return mob.powerUpDrop;
  };
  document.querySelectorAll('[data-mob-drop-chance]').forEach(inp => inp.addEventListener('change', () => {
    const mi = Number(inp.dataset.mobDropChance);
    mutate(p => {
      const m = p.content.mobs[mi];
      if (!m) return;
      if (inp.value === '' || Number(inp.value) <= 0) {
        if (m.powerUpDrop) m.powerUpDrop.chance = 0;
      } else {
        ensureMobDrop(m).chance = Math.max(0, Math.min(1, Number(inp.value)));
      }
    });
  }));
  document.querySelectorAll('[data-mob-drop-ids]').forEach(inp => inp.addEventListener('change', () => {
    const mi = Number(inp.dataset.mobDropIds);
    mutate(p => {
      const m = p.content.mobs[mi];
      if (!m) return;
      ensureMobDrop(m).powerUpIds = inp.value.split(',').map(s => s.trim()).filter(Boolean);
    });
  }));
  document.querySelectorAll('[data-mob-drop-waves]').forEach(inp => inp.addEventListener('change', () => {
    const mi = Number(inp.dataset.mobDropWaves);
    mutate(p => {
      const m = p.content.mobs[mi];
      if (!m) return;
      ensureMobDrop(m).allowedWaves = inp.value.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !Number.isNaN(n) && n > 0);
    });
  }));

  document.querySelectorAll('details[data-acc-key]').forEach(el => {
    el.addEventListener('toggle', () => {
      state.accordionState[el.dataset.accKey] = el.open;
    });
    const summary = el.querySelector(':scope > summary.acc-summary');
    if (summary) {
      summary.addEventListener('click', e => {
        if (e.target.closest('.acc-actions')) {
          e.preventDefault();
        }
      });
    }
  });
}

let hsDragState = null;
function redrawHsBox(box) {
  const hs = pathGet(state.project, box.dataset.hsPrefix);
  const spec = resolveHeadshotSpecForPreview(hs, box.dataset.hsOverride === '1');
  const shape = getMobPreviewShape(box.dataset.hsEntity);
  const yaw = state.selected['hs.yaw'] ?? -35;
  const pitch = state.selected['hs.pitch'] ?? 22;
  const panX = state.selected['hs.panX'] ?? 0;
  const panY = state.selected['hs.panY'] ?? 0;
  const zoom = state.selected['hs.zoom'] ?? 1;
  box.innerHTML = buildHeadshot3DSvg(spec, shape, yaw, pitch, panX, panY, zoom);
}
document.addEventListener('contextmenu', e => {
  if (e.target.closest('[data-hs-box="true"]')) e.preventDefault();
});
document.addEventListener('pointerdown', e => {
  const box = e.target.closest('[data-hs-box="true"]');
  if (!box) return;
  const isPan = e.button === 2 || e.button === 1 || e.shiftKey;
  hsDragState = {
    box,
    mode: isPan ? 'pan' : 'rotate',
    startX: e.clientX,
    startY: e.clientY,
    startYaw: state.selected['hs.yaw'] ?? -35,
    startPitch: state.selected['hs.pitch'] ?? 22,
    startPanX: state.selected['hs.panX'] ?? 0,
    startPanY: state.selected['hs.panY'] ?? 0
  };
  box.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove', e => {
  if (!hsDragState) return;
  const dx = e.clientX - hsDragState.startX;
  const dy = e.clientY - hsDragState.startY;
  if (hsDragState.mode === 'pan') {
    state.selected['hs.panX'] = Math.max(-220, Math.min(220, hsDragState.startPanX + dx));
    state.selected['hs.panY'] = Math.max(-180, Math.min(180, hsDragState.startPanY + dy));
  } else {
    state.selected['hs.yaw'] = hsDragState.startYaw - dx * 0.6;
    state.selected['hs.pitch'] = Math.max(-75, Math.min(85, hsDragState.startPitch + dy * 0.45));
  }
  redrawHsBox(hsDragState.box);
});
document.addEventListener('pointerup', () => { hsDragState = null; });
document.addEventListener('pointercancel', () => { hsDragState = null; });
document.addEventListener('wheel', e => {
  const box = e.target.closest('[data-hs-box="true"]');
  if (!box) return;
  e.preventDefault();
  const cur = state.selected['hs.zoom'] ?? 1;
  const next = Math.max(0.4, Math.min(3.0, cur * (e.deltaY < 0 ? 1.12 : 0.89)));
  state.selected['hs.zoom'] = next;
  redrawHsBox(box);
}, { passive: false });
document.addEventListener('click', e => {
  if (!e.target.closest('[data-action="reset-hs-rot"]')) return;
  state.selected['hs.yaw'] = -35;
  state.selected['hs.pitch'] = 22;
  state.selected['hs.panX'] = 0;
  state.selected['hs.panY'] = 0;
  state.selected['hs.zoom'] = 1;
  render();
});

document.addEventListener('dragenter', e => {
  e.preventDefault();
  document.querySelector('#dropZone')?.classList.add('dragging');
});
document.addEventListener('dragover', e => {
  e.preventDefault();
  document.querySelector('#dropZone')?.classList.add('dragging');
});
document.addEventListener('dragleave', e => {
  if (e.target === document.documentElement || e.target === document.body) {
    document.querySelector('#dropZone')?.classList.remove('dragging');
  }
});
document.addEventListener('drop', e => {
  e.preventDefault();
  document.querySelector('#dropZone')?.classList.remove('dragging');
  const f = e.dataTransfer?.files?.[0];
  if (f) readMapFile(f);
});

document.addEventListener('mousedown', e => {
  const restoreBtn = e.target.closest('[data-action="restore-field"], [data-action="restore-fields"], [data-action="restore-base-field"]');
  if (restoreBtn) e.preventDefault();
});


// ---------------------------------------------------------------------------
// File Open / Export / Keyboard Shortcuts / Bridge Auto-Load
// ---------------------------------------------------------------------------
document.querySelector('#mapFileInput').addEventListener('change', e => {
  if (e.target.files[0]) readMapFile(e.target.files[0]);
  e.target.value = '';
});

document.querySelector('#sharedFileInput').addEventListener('change', e => {
  Array.from(e.target.files || []).forEach(readSharedFile);
  e.target.value = '';
});

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); downloadProject(false); }
  if (e.key === 'Escape') modalRoot.innerHTML = '';
});

window.addEventListener('beforeunload', e => {
  if (isDirty()) { e.preventDefault(); e.returnValue = ''; }
});


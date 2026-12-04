'use strict';

// 7. Rules, Window Commons, UI
// ---------------------------------------------------------------------------
function conditionDoorChoices(currentDoorId) {
  const doors = state.project?.spatial?.doors || [];
  const list = doors.map(d => [d.doorId, d.doorId]);
  if (currentDoorId && !doors.some(d => d.doorId === currentDoorId)) {
    list.unshift([currentDoorId, `${currentDoorId} (未定義)`]);
  }
  return list.length ? list : [['', '(ドア未設定)']];
}

function conditionShopChoices(currentShopId) {
  const shops = state.project?.spatial?.shops || [];
  const list = shops.map(sh => [sh.shopId, `${sh.shopId} (${sh.type || 'SHOP'})`]);
  if (currentShopId && !shops.some(sh => sh.shopId === currentShopId)) {
    list.unshift([currentShopId, `${currentShopId} (未定義)`]);
  }
  return list.length ? list : [['', '(ショップ未設定)']];
}

function renderVictoryConditionFields(p) {
  const vc = p.content?.victoryCondition || { type: 'final_round' };
  const t = vc.type || 'final_round';
  if (t === 'total_gold' || t === 'player_gold') {
    return `
      ${numberInput('content.victoryCondition.amount', '目標ゴールド', { min: 1, tip: t === 'total_gold' ? 'チーム全員の合計ゴールドがこの値以上に達すると勝利します。' : '誰か1人でもゴールドがこの値以上に達すると勝利します。' })}
      ${selectInput('content.victoryCondition.goldMode', 'ゴールド集計方式', ENUMS.goldConditionMode, { tip: 'current: 現在の所持ゴールド / earned: 累計獲得ゴールド（消費しても減らない）。' })}
    `;
  }
  if (t === 'door_opened') {
    return `${selectInput('content.victoryCondition.doorId', '対象ドアID', conditionDoorChoices(vc.doorId), { tip: 'このドアが開かれた瞬間に勝利します。' })}`;
  }
  if (t === 'shop_purchased') {
    return `
      ${selectInput('content.victoryCondition.shopId', '対象ショップID', conditionShopChoices(vc.shopId), { tip: 'このショップで購入された回数をカウントします。' })}
      ${numberInput('content.victoryCondition.requiredCount', '必要購入人数', { min: 1, tip: '異なるプレイヤーが何人購入したら勝利するか（同じ人が複数回購入しても1人としてカウント）。' })}
    `;
  }
  if (t === 'total_kills' || t === 'player_kills') {
    return `${numberInput('content.victoryCondition.amount', '目標キル数', { min: 1, tip: t === 'total_kills' ? 'チーム合計の撃破数がこの値以上に達すると勝利します。' : '誰か1人でも撃破数がこの値以上に達すると勝利します。' })}`;
  }
  if (t === 'survive_time' || t === 'final_round_survive') {
    const label = t === 'final_round_survive' ? '最終ラウンド耐久時間 (秒)' : '生存時間 (秒)';
    const tip = t === 'final_round_survive'
      ? '最終ラウンドに突入してからこの秒数だけ生き残ると勝利します（途中で敵を倒し切っても時間まで最終ラウンドが続きます）。'
      : 'ゲーム開始からこの秒数だけ生き残ると勝利します。';
    return `
      ${numberInput('content.victoryCondition.seconds', label, { min: 1, hint: vc.seconds ? `${Math.floor(vc.seconds / 60)}分${vc.seconds % 60}秒` : '', tip })}
      ${textInput('content.victoryCondition.timerMessage', '残り時間メッセージ (空で既定)', { placeholder: '&e[耐久] 残り{seconds}秒', tip: '残り時間の通知メッセージ（{seconds} が残り秒数に置換）。空欄時は「[耐久] 残り〇秒」になります。' })}
    `;
  }
  if (t === 'variable') {
    return `
      ${textInput('content.victoryCondition.variableKey', '対象変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'points / clear_flag' })}
      ${selectInput('content.victoryCondition.op', '比較条件', [['>=', '以上 (>=)'], ['>', 'より大きい (>)'], ['==', '一致 (==)'], ['!=', '不一致 (!=)'], ['<=', '以下 (<=)'], ['<', '未満 (<)']])}
      ${textInput('content.victoryCondition.value', '達成値 (数値 / true / 文字列)', { mono: true, placeholder: '100 / true / true_end' })}
    `;
  }
  return '';
}

function renderDefeatConditionFields(p) {
  const dc = p.content?.defeatCondition || { type: 'all_players_down_or_dead' };
  const t = dc.type || 'all_players_down_or_dead';
  if (t === 'time_limit' || t === 'final_round_time_limit') {
    const label = t === 'final_round_time_limit' ? '最終ラウンド制限時間 (秒)' : '制限時間 (秒)';
    const tip = t === 'final_round_time_limit'
      ? '最終ラウンドに突入してからこの秒数以内に勝利できないと敗北（タイムアップ）になります。'
      : 'ゲーム開始からこの秒数が経過すると敗北（タイムアップ）になります。';
    return `
      ${numberInput('content.defeatCondition.seconds', label, { min: 1, hint: dc.seconds ? `${Math.floor(dc.seconds / 60)}分${dc.seconds % 60}秒` : '', tip })}
      ${textInput('content.defeatCondition.timerMessage', '残り時間メッセージ (空で既定)', { placeholder: '&c[制限時間] 残り{seconds}秒', tip: '残り時間の通知メッセージ（{seconds} が残り秒数に置換）。空欄時は「[制限時間] 残り〇秒」になります。' })}
    `;
  }
  if (t === 'total_gold' || t === 'player_gold') {
    return `
      ${numberInput('content.defeatCondition.amount', '敗北ゴールド上限', { min: 1, tip: t === 'total_gold' ? 'チーム合計ゴールドがこの値以上に達すると敗北します。' : '誰か1人でもゴールドがこの値以上に達すると敗北します。' })}
      ${selectInput('content.defeatCondition.goldMode', 'ゴールド集計方式', ENUMS.goldConditionMode, { tip: 'current: 現在の所持ゴールド / earned: 累計獲得ゴールド。' })}
    `;
  }
  if (t === 'door_opened') {
    return `${selectInput('content.defeatCondition.doorId', '対象ドアID', conditionDoorChoices(dc.doorId), { tip: 'このドアが開かれた瞬間に敗北します。' })}`;
  }
  if (t === 'mob_breach') {
    const zoneChoices = [['', '-- 全ゾーン合計 --'], ...spatialArr('breachZones').filter(z => z.zoneId).map(z => [z.zoneId, `${z.displayName || z.zoneId} (${z.zoneId})`])];
    return `
      ${selectInput('content.defeatCondition.zoneId', '対象侵入ゾーン (空で全ゾーン合計)', zoneChoices, { tip: '特定ゾーンを指定するか、空欄で全ゾーンの合計侵入数を判定します。' })}
      ${numberInput('content.defeatCondition.amount', '敗北侵入数 (0でゾーン設定値)', { min: 0, tip: 'この体数以上侵入されると敗北します（空ゾーン時は1以上必須）。' })}
    `;
  }
  if (t === 'objective_destroyed') {
    const objChoices = [['', '-- 全目標地点（または指定個数） --'], ...spatialArr('zombieObjectives').filter(o => o.objectiveId).map(o => [o.objectiveId, `${o.displayName || o.objectiveId} (${o.objectiveId})`])];
    return `
      ${selectInput('content.defeatCondition.objectiveId', '対象目標地点 (空で全体判定)', objChoices, { tip: '特定の目標地点が破壊されたら敗北、空欄時は破壊個数/全破壊で敗北します。' })}
      ${!dc.objectiveId ? numberInput('content.defeatCondition.amount', '破壊個数上限 (0で全破壊)', { min: 0, tip: '0で全目標地点破壊、1以上で指定数破壊で敗北。' }) : ''}
    `;
  }
  if (t === 'variable') {
    return `
      ${textInput('content.defeatCondition.variableKey', '対象変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'corruption / fail_flag' })}
      ${selectInput('content.defeatCondition.op', '比較条件', [['>=', '以上 (>=)'], ['>', 'より大きい (>)'], ['==', '一致 (==)'], ['!=', '不一致 (!=)'], ['<=', '以下 (<=)'], ['<', '未満 (<)']])}
      ${textInput('content.defeatCondition.value', '敗北値 (数値 / true / 文字列)', { mono: true, placeholder: '10 / true / bad_end' })}
    `;
  }
  return '';
}

function resolveHeadshotSpecForPreview(hs, isOverride) {
  const mapHs = state.project?.content?.headshot || {};
  const src = hs || {};
  const pick = (k, def) => (isOverride && (src[k] === null || src[k] === undefined || src[k] === ''))
    ? (mapHs[k] ?? def)
    : (src[k] ?? def);
  return {
    enabled: pick('enabled', true) !== false,
    mode: String(pick('mode', 'RELATIVE_Y') || 'RELATIVE_Y').toUpperCase(),
    upwardAimAlwaysHeadshot: pick('upwardAimAlwaysHeadshot', true) !== false,
    upwardAimMinDirectionY: Number(pick('upwardAimMinDirectionY', 0) ?? 0),
    minRelativeY: Number(pick('minRelativeY', 0.84) ?? 0.84),
    eyeHeightTolerance: Math.max(0, Number(pick('eyeHeightTolerance', 0.35) ?? 0.35)),
    anchor: String(pick('anchor', 'EYE') || 'EYE').toUpperCase(),
    offsetForward: Number(pick('offsetForward', 0) ?? 0),
    offsetUp: Number(pick('offsetUp', 0) ?? 0),
    offsetRight: Number(pick('offsetRight', 0) ?? 0),
    radius: Math.max(0, Number(pick('radius', 0.45) ?? 0.45)),
    maxFacingAngleDegrees: Number(pick('maxFacingAngleDegrees', -1) ?? -1),
    facingAngleOffsetDegrees: Number(pick('facingAngleOffsetDegrees', 0) ?? 0)
  };
}

function getMobPreviewShape(entityType) {
  const t = String(entityType || 'ZOMBIE').toUpperCase();
  if (t === 'WOLF') {
    return { kind: 'WOLF', label: 'オオカミ (WOLF)', width: 0.6, height: 0.85, eyeHeight: 0.68 };
  }
  if (t === 'SPIDER' || t === 'CAVE_SPIDER') {
    const cave = t === 'CAVE_SPIDER';
    return { kind: 'SPIDER', label: cave ? '洞窟グモ' : 'クモ (SPIDER)', width: cave ? 0.7 : 1.4, height: cave ? 0.5 : 0.9, eyeHeight: cave ? 0.32 : 0.65 };
  }
  if (t === 'IRON_GOLEM') {
    return { kind: 'GOLEM', label: 'アイアンゴーレム', width: 1.4, height: 2.7, eyeHeight: 2.35 };
  }
  if (t === 'WITHER') {
    return { kind: 'WITHER', label: 'ウィザー', width: 0.9, height: 3.5, eyeHeight: 2.95 };
  }
  if (t === 'SLIME' || t === 'MAGMA_CUBE') {
    return { kind: 'SLIME', label: 'スライム', width: 1.0, height: 1.0, eyeHeight: 0.62 };
  }
  return { kind: 'HUMANOID', label: `${t} (人型基準)`, width: 0.6, height: 1.95, eyeHeight: 1.62 };
}

function buildHeadshot3DSvg(spec, shape, yawDeg = -35, pitchDeg = 22, panX = 0, panY = 0, zoom = 1) {
  const W = 420, H = 260;
  const cx = W * 0.5 + panX;
  const cy = H * 0.64 + panY;
  const maxDim = Math.max(shape.height, shape.width, 2.0);
  const scale = Math.min(130, 175 / maxDim) * zoom;
  const yawRad = (yawDeg * Math.PI) / 180;
  const pitchRad = (pitchDeg * Math.PI) / 180;
  const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
  const cosP = Math.cos(pitchRad), sinP = Math.sin(pitchRad);

  // World coords: x = +Right, y = +Up (feet=0), z = +Forward
  const project = (x, y, z) => {
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    return { sx: cx + x1 * scale, sy: cy - y2 * scale, depth: z2 };
  };

  const faces = [];
  const pushBox = (x0, y0, z0, x1, y1, z1, fill, stroke, strokeDash = '', strokeWidth = 1) => {
    const pts = [
      project(x0, y0, z0), project(x1, y0, z0), project(x1, y1, z0), project(x0, y1, z0),
      project(x0, y0, z1), project(x1, y0, z1), project(x1, y1, z1), project(x0, y1, z1)
    ];
    const quads = [
      [0, 1, 2, 3], [4, 5, 6, 7],
      [0, 1, 5, 4], [2, 3, 7, 6],
      [1, 2, 6, 5], [0, 3, 7, 4]
    ];
    quads.forEach(idx => {
      const avgDepth = idx.reduce((s, k) => s + pts[k].depth, 0) / 4;
      const d = `M ${idx.map(k => `${pts[k].sx.toFixed(1)} ${pts[k].sy.toFixed(1)}`).join(' L ')} Z`;
      faces.push({ depth: avgDepth, svg: `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" ${strokeDash ? `stroke-dasharray="${strokeDash}"` : ''}/>` });
    });
  };

  // Ground grid (y = 0)
  const gridLines = [];
  for (let g = -1.0; g <= 1.01; g += 0.5) {
    const a = project(g, 0, -1.0), b = project(g, 0, 1.0);
    gridLines.push(`<line x1="${a.sx.toFixed(1)}" y1="${a.sy.toFixed(1)}" x2="${b.sx.toFixed(1)}" y2="${b.sy.toFixed(1)}" stroke="#1e293b" stroke-width="1"/>`);
    const c = project(-1.0, 0, g), d = project(1.0, 0, g);
    gridLines.push(`<line x1="${c.sx.toFixed(1)}" y1="${c.sy.toFixed(1)}" x2="${d.sx.toFixed(1)}" y2="${d.sy.toFixed(1)}" stroke="#1e293b" stroke-width="1"/>`);
  }

  // Forward arrow (+Z)
  const f0 = project(0, 0.01, 0), f1 = project(0, 0.01, 0.95);
  const fL = project(-0.08, 0.01, 0.78), fR = project(0.08, 0.01, 0.78);
  const fwdArrow = `<line x1="${f0.sx.toFixed(1)}" y1="${f0.sy.toFixed(1)}" x2="${f1.sx.toFixed(1)}" y2="${f1.sy.toFixed(1)}" stroke="#facc15" stroke-width="2"/>
    <polygon points="${f1.sx.toFixed(1)},${f1.sy.toFixed(1)} ${fL.sx.toFixed(1)},${fL.sy.toFixed(1)} ${fR.sx.toFixed(1)},${fR.sy.toFixed(1)}" fill="#facc15"/>
    <text x="${f1.sx.toFixed(1)}" y="${(f1.sy - 5).toFixed(1)}" fill="#facc15" font-size="9" text-anchor="middle">正面(+Fwd)</text>`;

  // Allowed facing angle sector at ground y=0.02
  let angleSvg = '';
  const anchorY = spec.anchor === 'EYE' ? shape.eyeHeight : 0;
  const cxW = spec.mode === 'SPHERE' ? spec.offsetRight : 0;
  const czW = spec.mode === 'SPHERE' ? spec.offsetForward : 0;
  if (spec.enabled && spec.maxFacingAngleDegrees > 0 && spec.maxFacingAngleDegrees < 180) {
    const segs = 20;
    const r = 0.9;
    const cOff = (spec.facingAngleOffsetDegrees * Math.PI) / 180;
    const half = (spec.maxFacingAngleDegrees * Math.PI) / 180;
    const pts = [project(cxW, 0.02, czW)];
    for (let s = 0; s <= segs; s++) {
      const ang = cOff - half + (2 * half * s) / segs;
      pts.push(project(cxW + Math.sin(ang) * r, 0.02, czW + Math.cos(ang) * r));
    }
    angleSvg = `<path d="M ${pts.map(p => `${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`).join(' L ')} Z" fill="rgba(34,197,94,0.20)" stroke="#22c55e" stroke-width="1.2" stroke-dasharray="3,2"/>`;
  } else if (spec.enabled) {
    const segs = 24;
    const r = 0.85;
    const pts = [];
    for (let s = 0; s < segs; s++) {
      const ang = (2 * Math.PI * s) / segs;
      pts.push(project(cxW + Math.sin(ang) * r, 0.02, czW + Math.cos(ang) * r));
    }
    angleSvg = `<path d="M ${pts.map(p => `${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`).join(' L ')} Z" fill="rgba(34,197,94,0.06)" stroke="#22c55e" stroke-width="0.9" stroke-dasharray="3,3"/>`;
  }

  // Mob 3D boxes
  const hw = shape.width / 2;
  if (shape.kind === 'WOLF') {
    // 4 legs, body, tail, protruding head + snout (+Z)
    pushBox(-0.18, 0, -0.26, -0.06, 0.34, -0.14, 'rgba(100,116,139,0.55)', '#94a3b8');
    pushBox(0.06, 0, -0.26, 0.18, 0.34, -0.14, 'rgba(100,116,139,0.55)', '#94a3b8');
    pushBox(-0.18, 0, 0.06, -0.06, 0.34, 0.18, 'rgba(100,116,139,0.55)', '#94a3b8');
    pushBox(0.06, 0, 0.06, 0.18, 0.34, 0.18, 'rgba(100,116,139,0.55)', '#94a3b8');
    pushBox(-0.20, 0.32, -0.30, 0.20, 0.58, 0.20, 'rgba(148,163,184,0.45)', '#cbd5e1');
    pushBox(-0.19, 0.44, 0.16, 0.19, 0.78, 0.48, 'rgba(203,213,225,0.52)', '#e2e8f0');
    pushBox(-0.10, 0.46, 0.48, 0.10, 0.60, 0.64, 'rgba(226,232,240,0.55)', '#f1f5f9');
  } else if (shape.kind === 'SPIDER') {
    pushBox(-0.28, 0.15, -0.45, 0.28, 0.55, 0.05, 'rgba(71,85,105,0.55)', '#94a3b8');
    pushBox(-0.24, 0.22, 0.05, 0.24, 0.68, 0.46, 'rgba(100,116,139,0.58)', '#cbd5e1');
  } else {
    const h = shape.height;
    const legH = h * 0.38;
    const torsoH = h * 0.38;
    const headS = Math.min(shape.width * 0.8, h * 0.24);
    const bw = shape.width * 0.34;
    pushBox(-bw, 0, -bw * 0.6, bw, legH, bw * 0.6, 'rgba(55,65,81,0.55)', '#6b7280');
    pushBox(-bw, legH, -bw * 0.6, bw, legH + torsoH, bw * 0.6, 'rgba(16,185,129,0.35)', '#34d399');
    pushBox(-headS / 2, legH + torsoH, -headS / 2, headS / 2, h, headS / 2, 'rgba(52,211,153,0.45)', '#6ee7b7');
  }

  // Hitbox wireframe
  pushBox(-hw, 0, -hw, hw, shape.height, hw, 'rgba(120,170,255,0.03)', '#4e6b99', '3,3', 0.9);

  // Headshot zone
  let sphereSvg = '';
  if (spec.enabled) {
    if (spec.mode === 'RELATIVE_Y') {
      const yCut = Math.max(0, Math.min(shape.height, spec.minRelativeY * shape.height));
      pushBox(-hw, yCut, -hw, hw, shape.height, hw, 'rgba(239,68,68,0.28)', '#ef4444', '', 1.4);
    } else if (spec.mode === 'EYE_DISTANCE') {
      const cyW = anchorY + spec.offsetUp;
      pushBox(-hw, cyW - spec.eyeHeightTolerance, -hw, hw, cyW + spec.eyeHeightTolerance, hw, 'rgba(239,68,68,0.28)', '#ef4444', '', 1.4);
    } else if (spec.mode === 'SPHERE') {
      const cyW = anchorY + spec.offsetUp;
      const cProj = project(spec.offsetRight, cyW, spec.offsetForward);
      const rPx = Math.max(2, spec.radius * scale);
      const ring = (ptsFn, dash = '') => {
        const pts = [];
        for (let k = 0; k <= 24; k++) {
          const a = (2 * Math.PI * k) / 24;
          const p = ptsFn(a);
          pts.push(`${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`);
        }
        return `<path d="M ${pts.join(' L ')}" fill="none" stroke="#ef4444" stroke-width="1.2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
      };
      const eq = ring(a => project(spec.offsetRight + Math.cos(a) * spec.radius, cyW, spec.offsetForward + Math.sin(a) * spec.radius));
      const mer1 = ring(a => project(spec.offsetRight + Math.cos(a) * spec.radius, cyW + Math.sin(a) * spec.radius, spec.offsetForward), '3,2');
      const mer2 = ring(a => project(spec.offsetRight, cyW + Math.sin(a) * spec.radius, spec.offsetForward + Math.cos(a) * spec.radius), '3,2');
      sphereSvg = `<circle cx="${cProj.sx.toFixed(1)}" cy="${cProj.sy.toFixed(1)}" r="${rPx.toFixed(1)}" fill="rgba(239,68,68,0.22)" stroke="#ef4444" stroke-width="1.5"/>
        ${eq}${mer1}${mer2}
        <circle cx="${cProj.sx.toFixed(1)}" cy="${cProj.sy.toFixed(1)}" r="2.8" fill="#fbbf24"/>`;
    }
  }

  faces.sort((a, b) => a.depth - b.depth);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    ${gridLines.join('')}
    ${angleSvg}
    ${fwdArrow}
    ${faces.map(f => f.svg).join('')}
    ${sphereSvg}
    ${!spec.enabled ? `<text x="${W / 2}" y="22" fill="#f87171" font-size="11" text-anchor="middle">ヘッドショット無効</text>` : ''}
    <text x="8" y="14" fill="#94a3b8" font-size="10">3Dプレビュー (左ドラッグ:回転 / 右・Shiftドラッグ:視点移動 / ホイール:拡大 · Yaw ${Math.round(yawDeg)}° Pitch ${Math.round(pitchDeg)}°)</text>
  </svg>`;
}

function renderHeadshotPreview(prefix, hs, isOverride, fixedEntityType) {
  const previewEntity = fixedEntityType || state.selected['hs.previewEntity'] || 'ZOMBIE';
  const shape = getMobPreviewShape(previewEntity);
  const spec = resolveHeadshotSpecForPreview(hs, isOverride);
  const yawDeg = state.selected['hs.yaw'] ?? -35;
  const pitchDeg = state.selected['hs.pitch'] ?? 22;
  const panX = state.selected['hs.panX'] ?? 0;
  const panY = state.selected['hs.panY'] ?? 0;
  const zoom = state.selected['hs.zoom'] ?? 1;
  const svgHtml = buildHeadshot3DSvg(spec, shape, yawDeg, pitchDeg, panX, panY, zoom);

  const selectorHtml = fixedEntityType
    ? `<span class="badge blue">対象形状: ${esc(shape.label)}</span>`
    : `<label style="display:inline-flex;align-items:center;gap:6px">プレビュー形状:
        <select class="control" data-role="hs-preview-entity" style="width:auto;padding:2px 6px;height:24px;font-size:11px">
          ${[['ZOMBIE', 'ゾンビ (人型 1.95m)'], ['WOLF', 'オオカミ (四足 0.85m)'], ['SPIDER', 'クモ (0.9m)'], ['IRON_GOLEM', 'アイアンゴーレム (2.7m)'], ['WITHER', 'ウィザー (3.5m)'], ['SLIME', 'スライム (1.0m)']].map(([v, l]) => `<option value="${v}" ${v === previewEntity ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>`;

  return `<div class="hs-preview-card">
    <div class="hs-preview-head">
      <strong>3D ヘッドショット判定プレビュー（${esc(spec.mode)}）</strong>
      <div class="inline-actions">
        ${selectorHtml}
        <button type="button" class="tiny-button" data-action="reset-hs-rot">↺ 視点リセット</button>
      </div>
    </div>
    <div class="hs-preview-box" data-hs-box="true" data-hs-prefix="${esc(prefix)}" data-hs-override="${isOverride ? '1' : '0'}" data-hs-entity="${esc(previewEntity)}">
      ${svgHtml}
    </div>
    <div class="hs-preview-legend">
      <span><span style="color:#ef4444">■</span> ヘッドショット判定ゾーン</span>
      <span><span style="color:#22c55e">■</span> 攻撃が有効な方向範囲 (${spec.maxFacingAngleDegrees > 0 ? `±${spec.maxFacingAngleDegrees}° / オフセット ${spec.facingAngleOffsetDegrees}°` : '360° 全方位'})</span>
      <span><span style="color:#facc15">▲</span> モブの正面 (+Forward)</span>
      ${spec.upwardAimAlwaysHeadshot ? '<span class="badge">※上向きエイム時は位置不問でHS</span>' : ''}
    </div>
  </div>`;
}

function renderHeadshotFields(prefix, hs, isOverride = false, fixedEntityType = null) {
  const modeChoices = isOverride
    ? [['', '-- マップ設定を継承 --'], ...ENUMS.headshotMode]
    : ENUMS.headshotMode;
  const anchorChoices = isOverride
    ? [['', '-- マップ設定を継承 --'], ...ENUMS.headshotAnchor]
    : ENUMS.headshotAnchor;
  const modeVal = hs?.mode || (isOverride ? '' : 'RELATIVE_Y');
  const numOpts = (placeholder, extra = {}) => isOverride ? { nullable: true, placeholder, ...extra } : extra;

  if (hs?.enabled === false) {
    return `<div class="field-grid three">
      ${isOverride
        ? triBoolInput(`${prefix}.enabled`, 'ヘッドショット有効', { tip: 'nullでマップ設定を継承。falseにするとこのモブはヘッドショット無効になります。' })
        : checkInput(`${prefix}.enabled`, 'ヘッドショット有効', { text: 'ヘッドショット判定を有効化', tip: 'OFFにするとヘッドショット判定が無効になります。' })}
    </div>
    <p class="muted-row" style="margin-top:6px">ヘッドショット判定が無効になっています。有効化（または継承）すると判定モード・角度・3Dプレビューが表示されます。</p>`;
  }

  const resolvedSpec = resolveHeadshotSpecForPreview(hs, isOverride);
  const effMode = resolvedSpec.mode;
  const showUpwardMinY = resolvedSpec.upwardAimAlwaysHeadshot;
  const showFacingOffset = resolvedSpec.maxFacingAngleDegrees > 0;

  return `<div class="field-grid three">
    ${isOverride
      ? triBoolInput(`${prefix}.enabled`, 'ヘッドショット有効', { tip: 'nullでマップ設定を継承。falseにするとこのモブはヘッドショット無効になります。' })
      : checkInput(`${prefix}.enabled`, 'ヘッドショット有効', { text: 'ヘッドショット判定を有効化', tip: 'OFFにするとヘッドショット判定が無効になります。' })}
    ${selectInput(`${prefix}.mode`, '判定モード', modeChoices, { tip: [
      'ヘッドショットの判定方法:',
      '• RELATIVE_Y: 足元(0.0)〜頭頂(1.0)の相対高さで判定（標準）',
      '• EYE_DISTANCE: 基準点（目/足元＋オフセット）からの上下幅で判定',
      '• SPHERE: 基準点（目/足元＋前後左右上下オフセット）からの半径球内で判定（動物・ボス・背中弱点などに最適）'
    ].join('\n') })}
    ${isOverride
      ? triBoolInput(`${prefix}.upwardAimAlwaysHeadshot`, '上向き即ヘッドショット', { tip: 'プレイヤーが少しでも上を向いて撃つと無条件でヘッドショットになるHypixel風の緩い判定。falseで位置厳密判定。' })
      : checkInput(`${prefix}.upwardAimAlwaysHeadshot`, '上向き即ヘッドショット', { text: '上向きエイムは無条件HS', tip: 'プレイヤーが上向き（direction.y > 最小角度）で撃つと無条件でヘッドショット扱いにします。' })}
    ${showUpwardMinY ? numberInput(`${prefix}.upwardAimMinDirectionY`, '上向き判定の最小Y方向', numOpts('継承', { step: 0.05, min: -1, max: 1, tip: 'プレイヤーの視点direction.yがこの値より大きいと上向き即HSになります（0.0=水平より上）。' })) : ''}
    ${effMode === 'RELATIVE_Y' ? numberInput(`${prefix}.minRelativeY`, '最小相対高さ (0.0〜1.0)', numOpts('継承 (0.84)', { step: 0.02, min: 0, max: 1.5, tip: 'RELATIVE_Yモード時、足元(0.0)〜頭頂(1.0)のどの高さ以上を頭とみなすか（標準 0.84）。' })) : ''}
    ${effMode === 'EYE_DISTANCE' ? numberInput(`${prefix}.eyeHeightTolerance`, '高さ許容誤差', numOpts('継承 (0.35)', { step: 0.05, min: 0, tip: 'EYE_DISTANCEモード時、基準点Yからの上下許容幅（±ブロック数）。' })) : ''}
    ${(effMode === 'EYE_DISTANCE' || effMode === 'SPHERE') ? selectInput(`${prefix}.anchor`, '基準点 (anchor)', anchorChoices, { tip: 'オフセット計算の基準点:\n• EYE: モブの目の高さ\n• FEET: モブの足元' }) : ''}
    ${(effMode === 'EYE_DISTANCE' || effMode === 'SPHERE') ? numberInput(`${prefix}.offsetUp`, '上下オフセット (Y)', numOpts('継承 (0)', { step: 0.05, tip: '基準点からの上下位置調整（＋で上、−で下）。' })) : ''}
    ${effMode === 'SPHERE' ? numberInput(`${prefix}.offsetForward`, '前方オフセット (向き基準)', numOpts('継承 (0)', { step: 0.05, tip: 'モブの向き（視線方向）を前として弱点球を前後にずらします（＋で前、−で後ろ）。四足歩行・ボス等に便利。' })) : ''}
    ${effMode === 'SPHERE' ? numberInput(`${prefix}.offsetRight`, '右オフセット (向き基準)', numOpts('継承 (0)', { step: 0.05, tip: 'モブの向きを基準に弱点球を左右にずらします（＋で右、−で左）。' })) : ''}
    ${effMode === 'SPHERE' ? numberInput(`${prefix}.radius`, '弱点球の半径', numOpts('継承 (0.45)', { step: 0.05, min: 0, tip: 'SPHEREモード時、弱点中心からこの半径以内にヒットするとヘッドショットになります。' })) : ''}
    ${numberInput(`${prefix}.maxFacingAngleDegrees`, '許容角度 (度, <=0で全方位)', numOpts('継承 (-1)', { step: 5, min: -1, max: 180, tip: 'モブの向き（＋相対角度オフセット）からこの角度以内の攻撃だけヘッドショットを許可します。0以下または-1で360度全方位有効。' }))}
    ${showFacingOffset ? numberInput(`${prefix}.facingAngleOffsetDegrees`, '許容角度オフセット', numOpts('継承 (0)', { step: 15, min: -180, max: 180, tip: 'モブの正面(0度)からの相対角度。例: 180にすると「背後からの攻撃のみヘッドショット」、90で右側面。' })) : ''}
  </div>
  ${renderHeadshotPreview(prefix, hs, isOverride, fixedEntityType)}`;
}

function renderRulesView() {
  const c = state.project.content;
  const isPartialRefill = String(c.deathPolicy?.ammoPolicy || '').toUpperCase() === 'PARTIAL_REFILL';
  const roundSndOn = isSoundNotNone(c.ui?.roundSound);
  const victorySndOn = isSoundNotNone(c.ui?.victorySound);
  const hitGoldSndOn = isSoundSet(c.ui?.hitGoldSound);
  const critGoldSndOn = isSoundSet(c.ui?.criticalHitGoldSound);
  const hsEnabled = c.headshot?.enabled !== false;

  const uiBody = `
    ${segment('スコアボード', `
      <div class="field-grid">
        ${textInput('content.ui.scoreboardTitle', 'スコアボードタイトル', { tip: '空欄時はグローバル設定を使用します。' })}
      </div>
      <div style="margin-top:8px">
        ${textareaLinesInput('content.ui.scoreboardLines', 'スコアボードテンプレート行 (最大15行・1行ずつ)', { rows: 5, tip: 'スコアボード右側に表示する行を1行ずつ指定します（最大15行）。\n使用できる変数:\n・{date} 日付 / {time} 経過時間 / {map} マップ名\n・{round} ラウンド / {wave} ウェーブ / {zombies} 残り敵数\n・{player} 自分名 / {gold} 所持Gold / {kills} キル数\n・{power} 電源(ON/OFF) / {players} 参加人数\n・{team} チーム全員のステータス行\n・{var:変数キー} マップ変数の現在値（例: {var:trust}）' })}
      </div>
    `)}
    ${segment('ラウンド・勝利演出', `
      <div class="field-grid three">
        ${textInput('content.ui.roundTitle', 'ラウンド開始タイトル', { tip: 'ラウンド開始時に画面中央へ大きく表示されるタイトル文字です。文中の {round} が実際のラウンド番号に置き換わります（&色コード可）。' })}
        ${textInput('content.ui.roundSubtitle', 'ラウンドサブタイトル')}
        ${textInput('content.ui.roundSound', 'ラウンド開始サウンド', { mono: true, datalist: 'dl-sounds' })}
        ${roundSndOn ? numberInput('content.ui.roundSoundVolume', 'ラウンド音量', { min: 0, step: 0.1 }) : ''}
        ${roundSndOn ? numberInput('content.ui.roundSoundPitch', 'ラウンドピッチ (0-2)', { min: 0, max: 2, step: 0.1 }) : ''}
        ${textInput('content.ui.victoryTitle', '勝利タイトル')}
        ${textInput('content.ui.victorySubtitle', '勝利サブタイトル')}
        ${textInput('content.ui.victorySound', '勝利サウンド', { mono: true, datalist: 'dl-sounds' })}
        ${victorySndOn ? numberInput('content.ui.victorySoundVolume', '勝利音量', { min: 0, step: 0.1 }) : ''}
        ${victorySndOn ? numberInput('content.ui.victorySoundPitch', '勝利ピッチ (0-2)', { min: 0, max: 2, step: 0.1 }) : ''}
      </div>
    `)}
    ${segment('ヒットGold音・メッセージ', `
      <div class="field-grid three">
        ${textInput('content.ui.hitGoldSound', '通常ヒット音 (Gold)', { mono: true, datalist: 'dl-sounds', placeholder: '空欄 / NONE で無音', tip: '銃が当たってGoldを獲得したときの効果音。空欄または NONE にすると音を消せます。' })}
        ${hitGoldSndOn ? numberInput('content.ui.hitGoldSoundVolume', '通常ヒット音量', { min: 0, step: 0.05 }) : ''}
        ${hitGoldSndOn ? numberInput('content.ui.hitGoldSoundPitch', '通常ヒットピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05 }) : ''}
        ${textInput('content.ui.criticalHitGoldSound', 'クリティカルヒット音 (Gold)', { mono: true, datalist: 'dl-sounds', placeholder: '空欄 / NONE で無音', tip: 'ヘッドショット時にGoldを獲得したときの効果音。空欄または NONE にすると音を消せます。' })}
        ${critGoldSndOn ? numberInput('content.ui.criticalHitGoldSoundVolume', 'クリティカル音量', { min: 0, step: 0.05 }) : ''}
        ${critGoldSndOn ? numberInput('content.ui.criticalHitGoldSoundPitch', 'クリティカルピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05 }) : ''}
      </div>
      <div class="field-grid two" style="margin-top:8px">
        ${textInput('content.ui.goldHitMessage', '通常Gold獲得メッセージ', { placeholder: '空欄 / NONE で非表示', tip: '{gold} が獲得金額に置換されます（&色コード可）。空欄または NONE にするとチャット表示を消せます。' })}
        ${textInput('content.ui.goldCriticalHitMessage', 'クリティカルGoldメッセージ', { placeholder: '空欄 / NONE で非表示', tip: 'クリティカル命中時の獲得メッセージ。{gold} が獲得金額に置換されます（&色コード可）。空欄または NONE にするとチャット表示を消せます。' })}
      </div>
    `)}`;

  return pageHeader('GAME DESIGN', 'ルール・UI・窓設定', 'アリーナルール・死亡時ポリシー・窓の共通挙動・スコアボードと演出を設定します。') + `
  <div class="overview-grid">
    ${card('窓の共通挙動', 'マップ内の全窓に適用される破壊・修復・脱出設定', `
      <div class="field-grid three">
        ${numberInput('content.barricadeTickIntervalTicks', 'バリケード処理間隔', { min: 1, hint: ticks(c.barricadeTickIntervalTicks), tip: 'ゾンビがバリケードを破壊する判定を行う間隔tick（20tick=1秒）。' })}
        ${numberInput('content.windowBreakPower', '1回の破壊ブロック数', { min: 1, tip: '1回の破壊行動で壊れるバリケードブロック数。' })}
        ${numberInput('content.windowBreakRange', '破壊可能距離', { min: 0.5, step: 0.1, default: 2.0, tip: 'モブがこの距離（ブロック）以内のバリケードブロックを破壊できます（既定: 2.0）。' })}
        ${numberInput('content.windowEscapeTicks', '窓脱出待機時間', { min: 0, hint: ticks(c.windowEscapeTicks), tip: 'バリケードを壊し切ったゾンビが着地点へ移動するまでの時間。' })}
        ${numberInput('content.repairIntervalTicks', '修復間隔', { min: 1, hint: ticks(c.repairIntervalTicks), tip: 'プレイヤーがスニークで修復する間隔tick。' })}
        ${numberInput('content.repairGold', '修復Gold報酬', { min: 0, tip: '1ブロック修復するごとに付与されるGold。' })}
        ${textInput('content.barricadeMaterial', 'バリケード素材', { mono: true, datalist: 'dl-materials', tip: '修復時に設置されるブロック素材（例: OAK_SLAB）。' })}
        ${checkInput('content.interruptRepairWhenMobNearBarricade', 'ゾンビ接近時に修復中断', { text: 'モブが近い時は修復中断', tip: 'trueにすると窓の近くに生きているゾンビがいる間は修理できません。' })}
      </div>
    `)}

    ${card('勝敗条件 & メモ', '勝利・敗北条件とパラメータ設定（詳細は右上の「? ヘルプ」参照）', `
      <div class="field-grid">
        ${selectInput('content.victoryCondition.type', '勝利条件', ENUMS.victoryConditionType, { tip: '勝利（クリア）となる条件を選択します。final_round 以外を設定した場合、最終ラウンドクリア後も条件達成まで最終ラウンドが継続します。' })}
        ${renderVictoryConditionFields(state.project)}
        ${selectInput('content.defeatCondition.type', '敗北条件', ENUMS.defeatConditionType, { tip: '敗北（ゲームオーバー）となる条件を選択します。どの条件を選んでも、全員がDOWNまたはDEADになった場合は敗北します。' })}
        ${renderDefeatConditionFields(state.project)}
        ${textInput('content.mapRules.notes', 'マップメモ (notes)', { span: 2, tip: '開発者用のメモ（ゲーム挙動には影響しません）。' })}
      </div>
    `)}

    ${card('アリーナルール', '参加中の制限・境界動作・自然湧き抑制', `
      <div class="field-grid">
        ${selectInput('content.arenaRules.boundaryBehavior', '境界逸脱時の動作', ENUMS.boundaryBehavior, { tip: 'マップ境界（bounds）から外へ出たときの動作です。\n・CANCEL: 移動をキャンセルして引き戻す\n・TELEPORT_TO_SPAWN: スポーン地点へ戻す\n・ELIMINATE: 即脱落させる' })}
        ${checkInput('content.arenaRules.suppressNaturalMobSpawns', '自然スポーン抑止', { text: 'バニラの自然湧きを禁止する' })}
        ${checkInput('content.friendlyFire', 'フレンドリーファイア (FF)', { text: 'プレイヤー同士の攻撃・銃撃ダメージを有効にする', tip: 'OFF（既定）にすると味方への攻撃は無効になります。ON にすると殴りや銃撃が味方にも当たるようになります（概要・基本設定の項目と連動）。' })}
        ${checkInput('content.playerCollision', 'プレイヤー同士のぶつかり合い', { text: 'プレイヤー同士の押し出し (Collision) を有効にする', tip: 'OFF（既定）にすると味方同士ですり抜けます（概要・基本設定の項目と連動）。' })}
        ${arrayInput('content.arenaRules.allowedCommands', '許可コマンド', { mono: true, tip: 'アリーナでプレイしている最中でも実行を許可するコマンドの先頭名です（スラッシュ不要・カンマ区切り。例: msg, tell, me）。ここにないコマンドはプレイ中制限されます。' })}
        ${textInput('content.arenaRules.commandDeniedMessage', 'コマンド拒否メッセージ')}
        ${textInput('content.arenaRules.boundaryMessage', '境界警告メッセージ', { span: 2 })}
        ${arrayInput('content.passthroughTriggerBlocks', 'WALLSHOT 対象ブロック (空でグローバル設定)', { span: 2, mono: true, placeholder: '空欄で config.yml の設定を使用（例: GLASS_PANE, SLAB, STAIRS, FENCE, WALL）', tip: '銃弾が命中すると無限貫通（WALLSHOT）になるブロック素材名または BlockData 形状タイプ（SLAB, STAIRS, FENCE, WALL, GLASS_PANE, TRAP_DOOR 等）をカンマ区切りで指定します。空欄時は config.yml のグローバル設定を使用します。' })}
      </div>
    `)}

    ${card('死亡時ポリシー (deathPolicy)', '死亡して次ラウンドへ復帰した際の保持・リセット規則', `
      <div class="field-grid three">
        ${checkInput('content.deathPolicy.losePerks', 'パーク喪失', { text: '死亡時にパークを失う' })}
        ${checkInput('content.deathPolicy.loseSkills', 'スキル喪失', { text: '死亡時にスキルを失う' })}
        ${checkInput('content.deathPolicy.loseArmor', '防具喪失', { text: '死亡時に防具を失う' })}
        ${checkInput('content.deathPolicy.keepExtraWeaponSlot', '追加銃スロット維持', { text: 'スロット4を維持する' })}
        ${selectInput('content.deathPolicy.ammoPolicy', '弾薬ポリシー', ENUMS.ammoPolicy, { tip: '次ラウンド復帰時の弾薬状態:\n• KEEP: 死亡前の残弾数を維持\n• FULL_REFILL: 全武器の弾薬を全回復\n• PARTIAL_REFILL: 下の「部分補充率」の割合だけ補充' })}
        ${isPartialRefill ? numberInput('content.deathPolicy.ammoRefillFraction', '部分補充率 (0.0-1.0)', { min: 0, max: 1, step: 0.1 }) : ''}
        ${selectInput('content.deathPolicy.goldPolicy', 'Goldポリシー', ENUMS.goldPolicy, { tip: '次ラウンド復帰時の所持ゴールド:\n• KEEP: 所持ゴールドを維持\n• LOSE_ALL: 所持ゴールドをすべて失う（0になる）' })}
        ${selectInput('content.deathPolicy.weaponPolicy', '武器ポリシー', ENUMS.weaponPolicy, { tip: '次ラウンド復帰時の所持武器:\n• KEEP: 所持武器を維持\n• REMOVE_ALL: 購入・取得した武器をすべて失う' })}
      </div>
    `)}

    <div class="full">${accordion('sec:rules:headshot', 'ヘッドショット判定設定 (headshot)', renderHeadshotFields('content.headshot', c.headshot, false), {
      subtitle: 'マップ全体のデフォルト判定方式（モブ設定から個別上書きも可能です）',
      badge: hsEnabled ? (c.headshot?.mode || 'RELATIVE_Y') : '無効',
      badgeActive: hsEnabled,
      defaultOpen: hsEnabled
    })}</div>

    <div class="full">${accordion('sec:rules:ui', 'スコアボード・タイトル・サウンド (UI)', uiBody, {
      subtitle: 'ゲーム中に表示される各種UI文言と演出音',
      badge: 'UI設定',
      badgeActive: false,
      defaultOpen: false
    })}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// 8. Spatial (All In-Game Editor Items Editable Here Too!)
// ---------------------------------------------------------------------------
function renderSpatialView() {
  const tab = state.subtabs.spatial || 'basic';
  const tabs = [
    ['basic', '基本位置・範囲', (spatialArr('playerSpawns').length + (state.project.spatial.bounds ? 1 : 0))],
    ['areas', 'エリア', spatialArr('areas').length],
    ['doors', 'ドア', spatialArr('doors').length],
    ['windows', '窓', spatialArr('windows').length],
    ['mobSpawns', 'ゾンビスポーン', spatialArr('mobSpawns').length],
    ['aiGraph', 'AIグラフ', (state.project.spatial.aiGraph?.nodes?.length || 0)]
  ];
  const tabsHtml = `<div class="subtabs">${tabs.map(([k, l, c]) =>
    `<button class="subtab ${tab === k ? 'active' : ''}" data-action="subtab" data-group="spatial" data-tab="${k}">${l} <span class="chip">${c}</span></button>`
  ).join('')}</div>`;

  const previewCard = accordion('sec:spatial:preview', '2D配置マッププレビュー (X-Z平面)', renderSpatialSvg(), {
    subtitle: 'エリア・ドア・窓・施設・AIノードの位置関係を俯瞰確認',
    defaultOpen: true
  });

  if (tab === 'basic') {
    const sp = state.project.spatial;
    const spawnsHtml = (sp.playerSpawns || []).map((loc, idx) =>
      locationEditor(`spatial.playerSpawns.${idx}`, `プレイヤースポーン #${idx + 1}`, loc, {
        actions: `<button class="tiny-button danger" data-action="del-arr" data-root="spatial" data-key="playerSpawns" data-index="${idx}">×</button>`
      })
    ).join('');
    return pageHeader('WORLD & SPATIAL', 'エリア・ドア・窓・AI設定', 'ゲーム内エディタで設定する全ての座標・範囲・枠組みデータをWebでも編集できます。') + tabsHtml + previewCard + `
      <div class="overview-grid">
        ${card('基本位置 (ワールド / ロビー / 観戦)', '待機ロビー・観戦位置・アリーナ範囲', `
          <div class="field-grid">${textInput('spatial.world', '対象ワールド', { mono: true })}</div>
          <div style="margin-top:10px">
            <div class="subcard-head"><strong>ロビー位置</strong><button class="button small ${sp.lobbyLocation ? 'danger' : 'secondary'}" data-action="toggle-spatial-opt" data-key="lobbyLocation">${sp.lobbyLocation ? 'クリア' : '＋ 設定'}</button></div>
            ${sp.lobbyLocation ? locationEditor('spatial.lobbyLocation', 'ロビー座標', sp.lobbyLocation) : '<span class="muted-row">未設定</span>'}
          </div>
          <div style="margin-top:10px">
            <div class="subcard-head"><strong>観戦位置</strong><button class="button small ${sp.spectatorLocation ? 'danger' : 'secondary'}" data-action="toggle-spatial-opt" data-key="spectatorLocation">${sp.spectatorLocation ? 'クリア' : '＋ 設定'}</button></div>
            ${sp.spectatorLocation ? locationEditor('spatial.spectatorLocation', '観戦座標', sp.spectatorLocation) : '<span class="muted-row">未設定</span>'}
          </div>
          <div style="margin-top:10px">
            <div class="subcard-head"><strong>アリーナ全体境界 (bounds)</strong><button class="button small ${sp.bounds ? 'danger' : 'secondary'}" data-action="toggle-spatial-opt" data-key="bounds">${sp.bounds ? '解除' : '＋ 設定'}</button></div>
            ${sp.bounds ? `${locationEditor('spatial.bounds.min', '最小端点 (min)', sp.bounds.min, { hideRotation: true })}${locationEditor('spatial.bounds.max', '最大端点 (max)', sp.bounds.max, { hideRotation: true })}` : '<span class="muted-row">未設定（境界制限なし）</span>'}
          </div>
        `)}
        ${card('プレイヤースポーン地点', 'ゲーム開始時にプレイヤーが出現する座標リスト', spawnsHtml || '<div class="muted-row">プレイヤースポーンが未設定です。</div>',
          btn('add-arr', '＋ スポーン追加', 'secondary small', 'data-root="spatial" data-key="playerSpawns"'))}
      </div>`;
  }

  if (tab === 'areas') {
    return renderEntityCollection({
      root: 'spatial', key: 'areas', idKey: 'areaId', nameKey: 'displayName', icon: '▭',
      title: 'エリア・ドア・窓・AI設定', desc: 'エリアの追加・削除・表示名・空間範囲を設定します。',
      prefixHtml: tabsHtml + previewCard,
      renderForm: (a, i) => `<div class="field-grid">
        ${textInput(`spatial.areas.${i}.areaId`, 'エリアID', { mono: true })}
        ${textInput(`spatial.areas.${i}.displayName`, '表示名')}
      </div>
      <div class="section-title"><div><h2>エリア範囲直方体 (${(a.bounds || []).length})</h2></div>${btn('add-nested-arr', '＋ 範囲追加', 'secondary small', `data-path="spatial.areas.${i}.bounds" data-kind="bounds"`)}</div>
      ${(a.bounds || []).map((b, bi) => `<div class="subcard">
        <div class="subcard-head"><strong>範囲 #${bi + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="spatial.areas.${i}.bounds" data-index="${bi}">×</button></div>
        ${locationEditor(`spatial.areas.${i}.bounds.${bi}.min`, 'min', b.min, { hideRotation: true })}
        ${locationEditor(`spatial.areas.${i}.bounds.${bi}.max`, 'max', b.max, { hideRotation: true })}
      </div>`).join('') || '<div class="muted-row">範囲未設定。</div>'}`
    });
  }

  if (tab === 'doors') {
    return renderEntityCollection({
      root: 'spatial', key: 'doors', idKey: 'doorId', nameKey: 'displayName', icon: '🚪',
      title: 'エリア・ドア・窓・AI設定', desc: 'ドアの価格・接続エリア・ブロック範囲・両側ホログラム位置を設定します。',
      prefixHtml: tabsHtml + previewCard,
      renderForm: (d, i) => {
        const pfx = `spatial.doors.${i}`;
        const regRows = (d.regions || []).map((r, ri) => `<div class="subcard">
          <div class="subcard-head"><strong>ドア範囲 #${ri + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.regions" data-index="${ri}">×</button></div>
          <div class="field-grid four">
            ${textInput(`${pfx}.regions.${ri}.world`, 'ワールド', { mono: true })}
            ${numberInput(`${pfx}.regions.${ri}.minX`, 'minX')}
            ${numberInput(`${pfx}.regions.${ri}.minY`, 'minY')}
            ${numberInput(`${pfx}.regions.${ri}.minZ`, 'minZ')}
            ${numberInput(`${pfx}.regions.${ri}.maxX`, 'maxX')}
            ${numberInput(`${pfx}.regions.${ri}.maxY`, 'maxY')}
            ${numberInput(`${pfx}.regions.${ri}.maxZ`, 'maxZ')}
          </div>
        </div>`).join('');
        return `<div class="field-grid three">
          ${textInput(`${pfx}.doorId`, 'ドアID', { mono: true })}
          ${textInput(`${pfx}.displayName`, '表示名')}
          ${numberInput(`${pfx}.price`, '開放価格 (Gold)', { min: 0 })}
          ${selectInput(`${pfx}.fromAreaId`, '現在のエリア (from)', areaChoices(true))}
          ${selectInput(`${pfx}.toAreaId`, '行先のエリア (to)', areaChoices(true))}
          ${checkInput(`${pfx}.requiresPower`, '電源条件', { text: '電源ONが必要' })}
        </div>
        <div class="section-title"><div><h2>ドアブロック範囲 (${(d.regions || []).length})</h2></div>${btn('add-nested-arr', '＋ 範囲追加', 'secondary small', `data-path="${pfx}.regions" data-kind="doorRegion"`)}</div>
        ${regRows || '<div class="muted-row">少なくとも1つのドア範囲が必要です。</div>'}
        <div class="subcard"><div class="subcard-head"><strong>現在エリア側ホログラム位置</strong><button class="button small ${d.fromAreaHologramLocation ? 'danger' : 'secondary'}" data-action="toggle-door-holo" data-door="${i}" data-side="fromAreaHologramLocation">${d.fromAreaHologramLocation ? '解除' : '＋ 設定'}</button></div>
        ${d.fromAreaHologramLocation ? locationEditor(`${pfx}.fromAreaHologramLocation`, 'from側座標', d.fromAreaHologramLocation) : '<span class="muted-row">未設定</span>'}</div>
        <div class="subcard"><div class="subcard-head"><strong>行先エリア側ホログラム位置</strong><button class="button small ${d.toAreaHologramLocation ? 'danger' : 'secondary'}" data-action="toggle-door-holo" data-door="${i}" data-side="toAreaHologramLocation">${d.toAreaHologramLocation ? '解除' : '＋ 設定'}</button></div>
        ${d.toAreaHologramLocation ? locationEditor(`${pfx}.toAreaHologramLocation`, 'to側座標', d.toAreaHologramLocation) : '<span class="muted-row">未設定</span>'}</div>
        ${hologramFields(`${pfx}.hologram`)}
        ${accordion(`sec:door:cond:${i}`, '開放条件・開放時ストーリーアクション (変数連動)', `
          ${renderConditionEditor(`${pfx}.condition`, d.condition, 'ドア開放条件 (変数・役職等)', '条件一致時のみ購入・開放可能', false)}
          ${d.condition ? `<div class="field-grid one" style="margin-top:8px">${textInput(`${pfx}.conditionDeniedMessage`, '条件未達メッセージ (空で既定)', { placeholder: '&c鍵となる条件を満たしていません。' })}</div>` : ''}
          ${typeof renderStoryActionList === 'function' ? renderStoryActionList(`${pfx}.onOpenActions`, d.onOpenActions, 'ドア開放時の実行アクション') : ''}
        `, {
          compact: true,
          badge: (d.condition || (d.onOpenActions || []).length) ? '設定あり' : 'なし',
          badgeActive: Boolean(d.condition || (d.onOpenActions || []).length),
          defaultOpen: false
        })}`;
      }
    });
  }

  if (tab === 'windows') {
    return renderEntityCollection({
      root: 'spatial', key: 'windows', idKey: 'windowId', nameKey: 'windowId', icon: '⊞',
      title: 'エリア・ドア・窓・AI設定', desc: '窓のバリケード範囲・ゾンビ出現位置・通過後着地点を設定します。',
      prefixHtml: tabsHtml + previewCard,
      renderForm: (w, i) => {
        const pfx = `spatial.windows.${i}`;
        return `<div class="field-grid three">
          ${textInput(`${pfx}.windowId`, '窓ID', { mono: true })}
          ${selectInput(`${pfx}.areaId`, '所属エリア', areaChoices(true))}
          ${checkInput(`${pfx}.enabled`, '有効', { text: 'この窓を有効化する' })}
        </div>
        <div class="subcard" style="margin-top:10px">
          <div class="subcard-head"><strong>バリケード範囲 (ブロック座標)</strong></div>
          <div class="field-grid four">
            ${textInput(`${pfx}.barricadeRegion.world`, 'ワールド', { mono: true })}
            ${numberInput(`${pfx}.barricadeRegion.min.x`, 'minX')}
            ${numberInput(`${pfx}.barricadeRegion.min.y`, 'minY')}
            ${numberInput(`${pfx}.barricadeRegion.min.z`, 'minZ')}
            ${numberInput(`${pfx}.barricadeRegion.max.x`, 'maxX')}
            ${numberInput(`${pfx}.barricadeRegion.max.y`, 'maxY')}
            ${numberInput(`${pfx}.barricadeRegion.max.z`, 'maxZ')}
          </div>
        </div>
        ${locationEditor(`${pfx}.zombieSpawnLocation`, 'ゾンビ出現位置 (窓外)', w.zombieSpawnLocation)}
        ${locationEditor(`${pfx}.targetLocation`, '着地・目標地点 (窓内)', w.targetLocation)}`;
      }
    });
  }

  if (tab === 'mobSpawns') {
    return renderEntityCollection({
      root: 'spatial', key: 'mobSpawns', idKey: 'spawnId', nameKey: 'spawnId', icon: '⌖',
      title: 'エリア・ドア・窓・AI設定', desc: '窓を使わずにゾンビが直接出現する地点を設定します。',
      prefixHtml: tabsHtml + previewCard,
      renderForm: (sp, i) => `<div class="field-grid three">
        ${textInput(`spatial.mobSpawns.${i}.spawnId`, 'スポーンID', { mono: true })}
        ${selectInput(`spatial.mobSpawns.${i}.areaId`, '所属エリア', areaChoices(true))}
        ${checkInput(`spatial.mobSpawns.${i}.enabled`, '有効', { text: '有効化' })}
      </div>
      ${locationEditor(`spatial.mobSpawns.${i}.location`, '出現座標', sp.location)}`
    });
  }

  // AI Graph
  const g = state.project.spatial.aiGraph;
  const nodeIds = (g.nodes || []).map(n => [n.id, `${n.id} (${n.areaId || '-'})`]);
  const doorIds = [['', '-- なし --'], ...spatialArr('doors').map(d => [d.doorId, d.doorId])];
  const winIds = [['', '-- 選択 --'], ...spatialArr('windows').map(w => [w.windowId, w.windowId])];

  const nodesHtml = (g.nodes || []).map((n, ni) => {
    const tags = new Set(n.tags || []);
    return `<div class="subcard">
      <div class="subcard-head"><strong>ノード: ${esc(n.id)}</strong><button class="tiny-button danger" data-action="del-ai-node" data-index="${ni}">×</button></div>
      <div class="field-grid three">
        ${textInput(`spatial.aiGraph.nodes.${ni}.id`, 'ノードID', { mono: true })}
        ${selectInput(`spatial.aiGraph.nodes.${ni}.areaId`, '所属エリア', areaChoices(true))}
        <div class="field"><div class="field-label"><span>タグ</span></div><div class="check-pills">
          <label class="check-pill ${tags.has('NORMAL') ? 'checked' : ''}"><input type="checkbox" data-ai-tag="${ni}:NORMAL" ${tags.has('NORMAL') ? 'checked' : ''}>NORMAL</label>
          <label class="check-pill ${tags.has('WINDOW_EXIT') ? 'checked' : ''}"><input type="checkbox" data-ai-tag="${ni}:WINDOW_EXIT" ${tags.has('WINDOW_EXIT') ? 'checked' : ''}>WINDOW_EXIT</label>
        </div></div>
      </div>
      ${locationEditor(`spatial.aiGraph.nodes.${ni}.location`, 'ノード座標', n.location, { hideRotation: true })}
    </div>`;
  }).join('');

  const edgesHtml = (g.edges || []).map((e, ei) => `<div class="subcard">
    <div class="subcard-head"><strong>辺 #${ei + 1}: ${esc(e.from)} ${e.bidirectional ? '⇄' : '→'} ${esc(e.to)}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="spatial.aiGraph.edges" data-index="${ei}">×</button></div>
    <div class="field-grid three">
      ${selectInput(`spatial.aiGraph.edges.${ei}.from`, '元ノード (from)', [['', '--'], ...nodeIds])}
      ${selectInput(`spatial.aiGraph.edges.${ei}.to`, '先ノード (to)', [['', '--'], ...nodeIds])}
      ${checkInput(`spatial.aiGraph.edges.${ei}.bidirectional`, '通行方向', { text: '双方向 (OFFで一方向)' })}
      ${numberInput(`spatial.aiGraph.edges.${ei}.cost`, '移動コスト (空で距離自動)', { nullable: true, min: 0.1, step: 0.5 })}
      ${selectInput(`spatial.aiGraph.edges.${ei}.requiredOpenDoor`, '必要ドア (任意)', doorIds)}
      ${selectInput(`spatial.aiGraph.edges.${ei}.requiredOpenArea`, '必要エリア (任意)', areaChoices(true))}
    </div>
  </div>`).join('');

  const bindingsHtml = (g.windowExitBindings || []).map((b, bi) => `<div class="subcard">
    <div class="subcard-head"><strong>窓出口紐付け #${bi + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="spatial.aiGraph.windowExitBindings" data-index="${bi}">×</button></div>
    <div class="field-grid">
      ${selectInput(`spatial.aiGraph.windowExitBindings.${bi}.windowId`, '窓ID', winIds)}
      ${selectInput(`spatial.aiGraph.windowExitBindings.${bi}.nodeId`, '出口AIノードID', [['', '--'], ...nodeIds])}
    </div>
  </div>`).join('');

  return pageHeader('WORLD & SPATIAL', 'エリア・ドア・窓・AI設定', 'AIパスファインディンググラフのノード・辺・窓出口紐付け・設定を編集します。') + tabsHtml + previewCard + `
    ${card('AIグラフ全体設定', 'パス探索の距離・間隔設定', `
      <div class="field-grid four">
        ${checkInput('spatial.aiGraph.enabled', 'AIグラフ有効', { text: 'AIグラフを使用する' })}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.directChaseRange', '直接追跡距離', { min: 0, step: 0.5 }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.localPathChaseRange', 'ローカル経路距離', { min: 0, step: 0.5 }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.nodeReachDistance', 'ノード到達判定', { min: 0.1, step: 0.1 }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.repathIntervalTicks', '再経路探索間隔', { min: 1, hint: ticks(g.settings.repathIntervalTicks) }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.moveUpdateIntervalTicks', '移動更新間隔', { min: 1, hint: ticks(g.settings.moveUpdateIntervalTicks) }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.stuckCheckIntervalTicks', 'スタック判定間隔', { min: 1, hint: ticks(g.settings.stuckCheckIntervalTicks) }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.stuckDistanceThreshold', 'スタック判定距離', { min: 0.05, step: 0.05 }) : ''}
      </div>
    `)}
    ${card(`AIノード (${(g.nodes || []).length})`, 'ゾンビの中継ポイント', nodesHtml || '<div class="muted-row">ノードなし。</div>', btn('add-nested-arr', '＋ ノード追加', 'secondary small', 'data-path="spatial.aiGraph.nodes" data-kind="aiNode"'))}
    ${card(`AI辺・接続 (${(g.edges || []).length})`, 'ノード間の移動可能ルート（双方向・一方向）', edgesHtml || '<div class="muted-row">辺なし。</div>', btn('add-nested-arr', '＋ 辺追加', 'secondary small', 'data-path="spatial.aiGraph.edges" data-kind="aiEdge"'))}
    ${card(`窓出口紐付け (${(g.windowExitBindings || []).length})`, '窓脱出後に最初に目指すAIノード', bindingsHtml || '<div class="muted-row">紐付けなし。</div>', btn('add-nested-arr', '＋ 紐付け追加', 'secondary small', 'data-path="spatial.aiGraph.windowExitBindings" data-kind="windowBinding"'))}
  `;
}

function renderSpatialSvg() {
  const sp = state.project.spatial;
  const points = [];
  const collect = (loc, color, label) => {
    if (loc && typeof loc.x === 'number' && typeof loc.z === 'number') {
      points.push({ x: loc.x, z: loc.z, color, label });
    }
  };
  sp.playerSpawns.forEach((l, i) => collect(l, '#f4c95d', `Spawn#${i + 1}`));
  sp.mobSpawns.forEach(s => collect(s.location, '#68d391', s.spawnId));
  sp.shops.forEach(s => collect(s.location, '#66d7d1', s.shopId));
  sp.powerSwitches.forEach(s => collect(s.location, '#f28c55', s.switchId));
  sp.windows.forEach(w => { collect(w.zombieSpawnLocation, '#f37c87', w.windowId); collect(w.targetLocation, '#f28c55', w.windowId); });
  (sp.aiGraph?.nodes || []).forEach(n => collect(n.location, '#b39ddb', n.id));

  if (!points.length) {
    return `<div class="empty-state"><div><strong>表示できる座標がまだありません</strong><p>座標を追加すると2Dプレビューが表示されます。</p></div></div>`;
  }
  const xs = points.map(p => p.x);
  const zs = points.map(p => p.z);
  const minX = Math.min(...xs) - 5, maxX = Math.max(...xs) + 5;
  const minZ = Math.min(...zs) - 5, maxZ = Math.max(...zs) + 5;
  const spanX = Math.max(10, maxX - minX);
  const spanZ = Math.max(10, maxZ - minZ);
  const mapX = x => ((x - minX) / spanX) * 760 + 20;
  const mapY = z => ((z - minZ) / spanZ) * 240 + 20;

  const nodesMap = new Map((sp.aiGraph?.nodes || []).map(n => [n.id, n]));
  const edgesSvg = (sp.aiGraph?.edges || []).map(e => {
    const a = nodesMap.get(e.from)?.location;
    const b = nodesMap.get(e.to)?.location;
    if (!a || !b) return '';
    return `<line x1="${mapX(a.x)}" y1="${mapY(a.z)}" x2="${mapX(b.x)}" y2="${mapY(b.z)}" stroke="${e.bidirectional ? '#66d7d1' : '#f28c55'}" stroke-width="1.5" stroke-dasharray="${e.bidirectional ? '' : '4 3'}" opacity="0.7" />`;
  }).join('');

  const dotsSvg = points.map(p =>
    `<g><circle cx="${mapX(p.x)}" cy="${mapY(p.z)}" r="4.5" fill="${p.color}" stroke="#0d111b" stroke-width="1.5"><title>${esc(p.label)} (${p.x}, ${p.z})</title></circle></g>`
  ).join('');

  return `<div class="spatial-canvas-wrap"><svg class="spatial-svg" viewBox="0 0 800 280">${edgesSvg}${dotsSvg}</svg></div>
  <div class="spatial-legend">
    <span><i style="background:#f4c95d"></i>スポーン</span>
    <span><i style="background:#66d7d1"></i>ショップ</span>
    <span><i style="background:#f28c55"></i>窓/電源</span>
    <span><i style="background:#68d391"></i>モブ湧き</span>
    <span><i style="background:#b39ddb"></i>AIノード</span>
  </div>`;
}

// ---------------------------------------------------------------------------
// Generic Collection Shell (List + Editor + Shared Catalog Import)
// ---------------------------------------------------------------------------
function renderEntityCollection(opts) {
  const container = opts.root === 'content' ? state.project.content : state.project.spatial;
  const list = container[opts.key] || [];
  const selKey = `${opts.root}.${opts.key}`;
  let curId = state.selected[selKey];
  let curIdx = list.findIndex(item => String(item[opts.idKey]) === String(curId));
  if (curIdx < 0 && list.length) curIdx = 0;

  const filtered = list.map((item, idx) => ({ item, idx }))
    .filter(({ item }) => !state.query || JSON.stringify(item).toLowerCase().includes(state.query.toLowerCase()))
    .sort((a, b) => state.sort === 'name' ? String(a.item[opts.nameKey] || a.item[opts.idKey]).localeCompare(String(b.item[opts.nameKey] || b.item[opts.idKey])) : 0);

  const listRows = filtered.map(({ item, idx }) => {
    const title = opts.labelFn ? opts.labelFn(item) : (item[opts.nameKey] || item[opts.idKey] || '未設定');
    const sub = opts.subLabelFn ? opts.subLabelFn(item) : (item[opts.idKey] ?? '');
    return `<button class="item-row ${idx === curIdx ? 'active' : ''}" data-action="select-entity" data-selkey="${selKey}" data-val="${esc(item[opts.idKey])}">
      <span class="item-avatar">${opts.icon}</span>
      <span class="item-main"><strong>${esc(title)}</strong><span>${esc(sub)}</span></span>
      <span class="item-meta">
        <span class="tiny-button" data-action="move-arr" data-root="${opts.root}" data-key="${opts.key}" data-index="${idx}" data-dir="-1">↑</span>
        <span class="tiny-button" data-action="move-arr" data-root="${opts.root}" data-key="${opts.key}" data-index="${idx}" data-dir="1">↓</span>
      </span>
    </button>`;
  }).join('') || `<div class="empty-state"><div><div class="empty-icon">${opts.icon}</div><strong>項目がありません</strong><p>右上の「＋ 追加」から作成できます。</p></div></div>`;

  const currentItem = curIdx >= 0 ? list[curIdx] : null;
  const formHtml = currentItem
    ? card(
        esc(opts.labelFn ? opts.labelFn(currentItem) : (currentItem[opts.nameKey] || currentItem[opts.idKey] || '編集中')),
        `ID: ${esc(currentItem[opts.idKey] ?? '')}`,
        opts.renderForm(currentItem, curIdx) + `<div class="form-footer"><span class="muted-note">変更は自動で下書き保存されます</span>${btn('del-arr', '削除', 'danger small', `data-root="${opts.root}" data-key="${opts.key}" data-index="${curIdx}"`)}</div>`,
        btn('dup-arr', '複製', 'secondary small', `data-root="${opts.root}" data-key="${opts.key}" data-idkey="${opts.idKey}" data-index="${curIdx}"`)
      )
    : '<div class="card"><div class="empty-state"><div><strong>左から項目を選択するか追加してください</strong></div></div></div>';

  let sharedHtml = '';
  if (opts.sharedList && opts.sharedList.length) {
    const chips = opts.sharedList.slice(0, 40).map((sh, si) => {
      const shId = sh[opts.idKey];
      return `<button class="button secondary small" data-action="import-shared" data-key="${opts.key}" data-idkey="${opts.idKey}" data-index="${si}">＋ ${esc(sh.displayName || shId)} (${esc(shId)}) を取り込む</button>`;
    }).join('');
    sharedHtml = card(`${opts.sharedLabel || '共有定義'} (${opts.sharedList.length}件)`, 'マップに取り込んで独自にカスタマイズできます', `<div class="header-actions">${chips}</div>`);
  }

  return pageHeader('EDITOR', opts.title, opts.desc,
    btn('toggle-detail', state.detailMode ? '通常表示' : '詳細キー表示', 'secondary small') +
    btn('add-arr', '＋ 追加', 'primary', `data-root="${opts.root}" data-key="${opts.key}"`)
  ) + (opts.prefixHtml || '') + `
  <div class="toolbar">
    <div class="toolbar-left">
      <div class="search-box"><span>⌕</span><input class="control" data-role="search" value="${esc(state.query)}" placeholder="ID・表示名で検索"></div>
      <select class="control filter-select" data-role="sort">
        <option value="default" ${state.sort === 'default' ? 'selected' : ''}>JSON配列順</option>
        <option value="name" ${state.sort === 'name' ? 'selected' : ''}>名前順</option>
      </select>
    </div>
    <div class="toolbar-right"><span class="chip">${filtered.length} / ${list.length} 件</span></div>
  </div>
  <div class="list-layout">
    <div class="card"><div class="item-list">${listRows}</div></div>
    <div class="form-card">${formHtml}</div>
  </div>
  ${sharedHtml}
  ${opts.footerHtml || ''}`;
}

// ---------------------------------------------------------------------------

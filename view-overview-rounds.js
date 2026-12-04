'use strict';

function captureScrollPositions() {
  const win = { x: window.scrollX, y: window.scrollY };
  const elements = [];
  const counts = new Map();
  app.querySelectorAll('*').forEach(el => {
    const keyBase = el.dataset?.scrollKey || el.id || (typeof el.className === 'string' ? el.className : '') || el.tagName;
    const idx = counts.get(keyBase) || 0;
    counts.set(keyBase, idx + 1);
    if (el.scrollTop > 0 || el.scrollLeft > 0) {
      elements.push({ key: `${keyBase}::${idx}`, top: el.scrollTop, left: el.scrollLeft });
    }
  });
  return { win, elements };
}

function restoreScrollPositions(saved) {
  if (!saved) return;
  const counts = new Map();
  const byKey = new Map();
  app.querySelectorAll('*').forEach(el => {
    const keyBase = el.dataset?.scrollKey || el.id || (typeof el.className === 'string' ? el.className : '') || el.tagName;
    const idx = counts.get(keyBase) || 0;
    counts.set(keyBase, idx + 1);
    byKey.set(`${keyBase}::${idx}`, el);
  });
  saved.elements.forEach(({ key, top, left }) => {
    const el = byKey.get(key);
    if (el) {
      el.scrollTop = top;
      el.scrollLeft = left;
    }
  });
  window.scrollTo(saved.win.x, saved.win.y);
}

function render() {
  const currentViewKey = `${state.view}:${state.subtabs?.[state.view] || ''}`;
  const sameView = state.project && currentViewKey === lastRenderedViewKey;
  const savedScroll = sameView ? captureScrollPositions() : null;
  persistDraft();
  renderNav();
  if (!state.project) {
    lastRenderedViewKey = '';
    app.innerHTML = renderWelcome();
    bindDynamic();
    return;
  }
  const varDl = document.getElementById('dl-variables');
  if (varDl) {
    const vars = contentArr('variables').filter(v => v && v.key);
    varDl.innerHTML = vars.map(v => `<option value="${esc(v.key)}">${esc(v.displayName || v.key)}</option>`).join('');
  }
  const pages = {
    overview: renderOverview,
    rounds: renderRounds,
    mobs: renderMobs,
    weapons: renderWeaponsView,
    facilities: renderFacilitiesView,
    progression: renderProgressionView,
    roles: renderRolesView,
    story: renderStoryView,
    rules: renderRulesView,
    spatial: renderSpatialView,
    review: renderReview
  };
  state._scopeRefProject = getCurrentScopeReferenceProject();
  state._scopeRefLabel = getCurrentScopeRefLabel();
  let bannerHtml = '';
  const advEnabled = isCurrentScopeAdvancedEnabled();
  const isRoleViewBlacklisted = Boolean(
    state.activeRoleId && (
      ROLE_BLACKLISTED_VIEWS.has(state.view) ||
      (state.view === 'progression' && ROLE_BLACKLISTED_PROGRESSION_TABS.has(state.subtabs.progression || 'armorTiers'))
    )
  );
  const isPreviewLocked = Boolean(
    (state.activeRoleId || state.activeDifficultyId) &&
    !advEnabled &&
    !isRoleViewBlacklisted &&
    state.view !== 'roles' &&
    state.view !== 'review'
  );
  if (state.activeRoleId) {
    const roleObj = findRoleProfile(state.baseProject, state.activeRoleId);
    const roleDisplay = roleObj?.displayName ? `${state.activeRoleId} (${roleObj.displayName})` : state.activeRoleId;
    const scopeTitle = `役職「${esc(roleDisplay)}」`;
    const quickLinks = `<div class="scope-quick-links">
      <span class="scope-quick-label">編集可能タブ:</span>
      <button type="button" class="tiny-button ${state.view === 'overview' ? 'is-current' : ''}" data-action="nav-jump" data-view="overview">初期装備・スロット</button>
      <button type="button" class="tiny-button ${state.view === 'weapons' ? 'is-current' : ''}" data-action="nav-jump" data-view="weapons">武器・近接</button>
      <button type="button" class="tiny-button ${state.view === 'progression' ? 'is-current' : ''}" data-action="nav-jump" data-view="progression">防具・パーク・スキル</button>
      <button type="button" class="tiny-button ${state.view === 'roles' ? 'is-current' : ''}" data-action="nav-jump" data-view="roles">役職設定へ</button>
    </div>`;
    bannerHtml = `<div class="diff-scope-banner ${advEnabled ? '' : 'is-preview'}">
      <div>
        <strong>♛ ${scopeTitle} ${advEnabled ? '詳細編集中' : 'プレビュー表示中（詳細上書き OFF）'}</strong><br>
        <span>${advEnabled ? '初期装備・武器・防具・パーク・スキル等の変更はこの役職だけに記録されます。' : '現在はプレビュー表示です。この役職専用に値を上書きするには右のボタンで有効化してください。'}</span>
        ${quickLinks}
      </div>
      <div class="inline-actions">
        ${!advEnabled ? btn('enable-scope-advanced', '⚡ 詳細上書きを有効化', 'primary small') : btn('reset-role-overrides', '↺ 専用変更をリセット', 'secondary small')}
        ${btn('switch-profile-scope', 'ベース設定 (共通) に戻る', 'secondary small', 'data-scope=""')}
      </div>
    </div>`;
    if (isRoleViewBlacklisted) {
      bannerHtml += `<div class="role-blacklist-banner">
        <strong>🔒 役職では変更できないセクション（マップ共通設定）</strong><br>
        マップ配置・ショップ・ラウンド・モブ・パワーアップ・空間・全体ルールは全プレイヤー共通のため、役職プロファイルでは上書きできません。上の「編集可能タブ」または「ベース設定 (共通) に戻る」から編集してください。
      </div>`;
    }
  } else if (state.activeDifficultyId) {
    bannerHtml = `<div class="diff-scope-banner ${advEnabled ? '' : 'is-preview'}">
        <div>
          <strong>⚡ 難易度「${esc(state.activeDifficultyId)}」${advEnabled ? '詳細編集中' : 'プレビュー表示中（アドバンスド OFF）'}</strong><br>
          <span>${advEnabled ? `ここで変更した内容はこの難易度（<code>${esc(state.activeDifficultyId)}</code>）だけに記録されます。元の「ベース設定 (共通)」は変更されません。` : '現在この難易度の「アドバンスド設定」は OFF です。詳細編集するには右のボタンで有効にしてください。'}</span>
        </div>
        <div class="inline-actions">
          ${!advEnabled ? btn('enable-scope-advanced', '⚡ 詳細上書きを有効化', 'primary small') : btn('reset-difficulty-overrides', '↺ この難易度の専用変更をリセット', 'secondary small')}
          ${btn('switch-difficulty-scope', 'ベース設定 (共通) に戻る', 'secondary small', 'data-difficulty=""')}
        </div>
      </div>`;
  }
  const pageHtml = (pages[state.view] || renderOverview)();
  const isLocked = isRoleViewBlacklisted || isPreviewLocked;
  app.innerHTML = bannerHtml + (isLocked ? `<div class="role-blacklist-locked">${pageHtml}</div>` : pageHtml);
  const mobTitle = document.querySelector('#mobileViewName');
  if (mobTitle) mobTitle.textContent = viewTitle(state.view);
  bindDynamic();
  lastRenderedViewKey = currentViewKey;
  if (savedScroll) {
    restoreScrollPositions(savedScroll);
  } else {
    window.scrollTo(0, 0);
  }
}

function viewTitle(view) {
  return {
    overview: '概要・基本設定',
    rounds: 'ラウンド・ウェーブ',
    mobs: 'モブ定義',
    weapons: '武器・近接・アルティメット',
    facilities: 'ショップ・設置物',
    progression: 'パーク・スキル・防具',
    roles: '役職 (Roles)',
    story: 'ストーリー / NPC / 変数',
    rules: 'ルール・UI・窓設定',
    spatial: 'エリア・ドア・窓・AI',
    review: '検証・保存前レビュー'
  }[view] || '概要';
}

function renderNav() {
  const issue = validate();
  state.lastIssues = issue;
  const p = state.project;
  document.querySelector('#projectName').textContent = p ? `${state.filename || p.mapId || 'map.json'}` : 'No map';
  const save = document.querySelector('#saveState');
  save.className = `save-state ${p ? (issue.errors.length ? 'dirty' : 'ready') : ''}`;
  const statusText = !p
    ? 'Ready.'
    : isDirty()
      ? '未保存の変更あり'
      : '変更なし';
  save.innerHTML = `<span class="status-dot"></span>${statusText}`;

  if (p) {
    const badges = {
      overview: `v${p.content.schemaVersion}`,
      rounds: contentArr('rounds').length,
      mobs: contentArr('mobs').length,
      weapons: contentArr('weapons').length + contentArr('ultimates').length,
      facilities: spatialArr('shops').length + spatialArr('powerSwitches').length + spatialArr('teamMachines').length + spatialArr('ultimateMachines').length + spatialArr('luckyChests').length + spatialArr('leaderboardHolograms').length + spatialArr('scriptedInteractions').length + spatialArr('terrains').length + spatialArr('terrainTemplates').length + spatialArr('roundTerrainEvents').length + spatialArr('breachZones').length + spatialArr('zombieObjectives').length + spatialArr('turretAssets').length,
      progression: contentArr('armorTiers').length + contentArr('perks').length + contentArr('skills').length + contentArr('turrets').length + contentArr('powerUps').length,
      roles: contentArr('roleProfiles').length,
      story: spatialArr('npcs').length + contentArr('variables').length + contentArr('eventListeners').length,
      spatial: spatialArr('areas').length + spatialArr('doors').length + spatialArr('windows').length + spatialArr('mobSpawns').length + (p.spatial.aiGraph?.nodes?.length || 0),
      review: issue.errors.length + issue.warnings.length
    };
    Object.entries(badges).forEach(([k, val]) => {
      const el = document.querySelector(`#${k}Badge`);
      if (el) el.textContent = val;
    });
    const rb = document.querySelector('#reviewBadge');
    if (rb) rb.classList.toggle('warning', issue.errors.length > 0 || issue.warnings.length > 0);
  }
  document.querySelectorAll('.nav-item').forEach(el => {
    const v = el.dataset.view;
    el.classList.toggle('active', v === state.view);
    const lockedForRole = Boolean(state.activeRoleId && ROLE_BLACKLISTED_VIEWS.has(v));
    el.classList.toggle('nav-role-locked', lockedForRole);
    el.title = lockedForRole ? '役職プロファイルでは変更不可（マップ共通設定）' : '';
  });

  const scopeSel = document.querySelector('#profileScopeSelect');
  const base = canonicalProject();
  if (scopeSel) {
    const pickerWrap = scopeSel.closest('.diff-scope-picker');
    if (!base) {
      scopeSel.innerHTML = '<option value="">-- マップ未読込 --</option>';
      scopeSel.disabled = true;
      pickerWrap?.classList.remove('active');
    } else {
      const curVal = state.activeRoleId
        ? `role:${state.activeRoleId}`
        : (state.activeDifficultyId ? `diff:${state.activeDifficultyId}` : '');
      const diffs = (base.content.difficultyProfiles || []).filter(d => d.difficultyId);
      const roles = (base.content.roleProfiles || []).filter(r => r.roleId);
      let html = `<option value="" ${curVal === '' ? 'selected' : ''}>ベース設定 (共通)</option>`;
      if (diffs.length) {
        html += `<optgroup label="難易度 (Difficulty)">${diffs.map(d => {
          const val = `diff:${d.difficultyId}`;
          const label = `${d.advanced ? '⚡' : '○'} ${d.difficultyId}${d.advanced ? '' : ' (簡易)'}`;
          return `<option value="${esc(val)}" ${val === curVal ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('')}</optgroup>`;
      }
      if (roles.length) {
        html += `<optgroup label="役職 (Role)">${roles.map(r => {
          const val = `role:${r.roleId}`;
          const name = r.displayName ? ` (${r.displayName})` : '';
          const label = `${r.advanced ? '♛' : '○'} ${r.roleId}${name}`;
          return `<option value="${esc(val)}" ${val === curVal ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('')}</optgroup>`;
      }
      scopeSel.innerHTML = html;
      scopeSel.disabled = false;
      pickerWrap?.classList.toggle('active', Boolean(curVal));
    }
  }
}

function renderWelcome() {
  let draftInfo = null;
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || 'null');
    if (saved?.project) draftInfo = saved.filename || saved.project.mapId || '前回の編集';
  } catch (_) {}
  const draftBanner = draftInfo ? `
    <div class="status-banner draft-banner">
      <div class="draft-banner-main">
        <div class="status-symbol">↺</div>
        <div><strong>前回の自動バックアップがあります（${esc(draftInfo)}）</strong><p>ブラウザに自動保存された前回の作業状態から再開できます。</p></div>
      </div>
      ${btn('restore-draft', '復元する', 'secondary small')}
    </div>` : '';

  return pageHeader('', 'プロジェクトを開く', 'サーバーの参照コード、またはローカルのマップJSONから編集を開始します。') + draftBanner + `
    <div class="welcome">
      <section class="card start-card">
        <div class="card-header"><div><h3>サーバーから読み込む</h3><p>ゲーム内の「ウェブエディタに移る」で発行された参照コードや共有URLを読み込みます</p></div></div>
        <div class="card-body">
          <div class="welcome-stack">
            ${btn('paste-open', '↓ 参照コードで読み込む', 'primary')}
            <p class="muted-note">編集後は右上の「↑ サーバーへ送信」で参照コードを発行し、ゲーム内で取り込めます。編集中の変更は自動でブラウザにバックアップされます。</p>
          </div>
        </div>
      </section>
      <div class="drop-zone" id="dropZone">
        <div class="drop-icon">📁</div>
        <strong>ローカルファイルで作業する</strong>
        <span>maps/*.json をドロップして開くこともできます</span>
        <div class="welcome-local-actions">
          ${btn('open-map', 'マップJSONを開く', 'secondary small')}
          ${btn('new-map', '＋ 新規マップ作成', 'secondary small')}
        </div>
        <button class="text-button welcome-aux-link" data-action="open-shared">共有定義 (weapons / globals) を追加読込</button>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// 1. Overview & General Settings
// ---------------------------------------------------------------------------
function renderOverview() {
  const p = state.project;
  const issue = state.lastIssues;
  const banner = issue.errors.length === 0
    ? `<div class="status-banner ok"><div class="status-symbol">✓</div><div><strong>検証エラー 0 件（プレイ可能）</strong><p>右上の「↑ サーバーへ送信」で参照コードを発行するか、「📁 ファイル → 完成版JSONを書き出す」で保存してください。</p></div></div>`
    : `<div class="status-banner error"><div class="status-symbol">!</div><div><strong>${issue.errors.length} 件のエラーがあります</strong><p>「検証・保存前レビュー」タブから該当項目へジャンプして修正できます。</p></div></div>`;

  const areas = spatialArr('areas');
  const initialAreasSet = new Set(p.content.initialAreas || []);
  const gunSlotsSet = new Set(p.content.initialGunSlots || []);

  const areaPills = areas.length
    ? areas.map(a => `<label class="check-pill ${initialAreasSet.has(a.areaId) ? 'checked' : ''}"><input type="checkbox" data-toggle-initial-area="${esc(a.areaId)}" ${initialAreasSet.has(a.areaId) ? 'checked' : ''}>${esc(a.displayName || a.areaId)} (${esc(a.areaId)})</label>`).join('')
    : '<span class="muted-row">エリアが未作成です（「エリア・ドア・窓・AI」で作成できます）。</span>';

  function renderInventorySlotPreview(content) {
    const overflowOrder = [
      27, 28, 29, 30, 31, 32, 33, 34, 35,
      18, 19, 20, 21, 22, 23, 24, 25, 26,
      9, 10, 11, 12, 13, 14, 15, 16, 17,
      0, 1, 2, 3, 4, 5, 6, 7, 8
    ];
    const used = new Set();
    const map = new Array(36).fill(null);
    const claim = (preferredZeroBased, info) => {
      let target = (preferredZeroBased != null && preferredZeroBased >= 0 && preferredZeroBased <= 35 && !used.has(preferredZeroBased))
        ? preferredZeroBased
        : overflowOrder.find(s => !used.has(s));
      if (target == null) return null;
      used.add(target);
      map[target] = info;
      return target;
    };
    const meleeCfg = content.meleeWeapon;
    if (meleeCfg && meleeCfg.enabled !== false && meleeCfg.slot != null && Number(meleeCfg.slot) >= 0) {
      claim(Math.max(0, Math.min(35, Number(meleeCfg.slot))), { kind: 'melee', label: '近接', color: '#f59e0b' });
    }
    (content.initialGunSlots || []).forEach((oneBased, idx) => {
      claim(Number(oneBased) - 1, { kind: 'gun', label: `銃${idx + 1}`, color: '#38bdf8' });
    });
    const prog = content.progression || {};
    const skillList = Array.isArray(prog.skillSlots) && prog.skillSlots.length
      ? prog.skillSlots
      : (Number(prog.maxSkills ?? 1) > 0 ? [prog.skillSlot ?? 5] : []);
    const maxSkills = Array.isArray(prog.skillSlots) && prog.skillSlots.length
      ? prog.skillSlots.length
      : Math.max(0, Math.min(36, Number(prog.maxSkills ?? 1)));
    for (let i = 0; i < maxSkills; i++) {
      claim(skillList[i] != null ? Number(skillList[i]) - 1 : null, { kind: 'skill', label: `スキル${i + 1}`, color: '#a78bfa' });
    }
    const perkList = Array.isArray(prog.perkSlots) && prog.perkSlots.length
      ? prog.perkSlots.map(Number).map(x => x - 1)
      : [6, 7, 8];
    const maxPerks = Array.isArray(prog.perkSlots) && prog.perkSlots.length
      ? prog.perkSlots.length
      : Math.max(0, Math.min(36, Number(prog.maxPerks ?? 3)));
    for (let i = 0; i < maxPerks; i++) {
      claim(perkList[i] != null ? perkList[i] : null, { kind: 'perk', label: `パーク${i + 1}`, color: '#34d399' });
    }
    const extraOne = Number(prog.extraGunSlot ?? 4);
    const extraZero = (extraOne >= 1 && extraOne <= 36 && !used.has(extraOne - 1)) ? (extraOne - 1) : overflowOrder.find(s => !used.has(s));
    if (extraZero != null) {
      map[extraZero] = { kind: 'extra', label: '追加銃', color: '#0284c7', dashed: true };
    }
    const rows = [
      { title: '上段', range: [9, 17] },
      { title: '中段', range: [18, 26] },
      { title: '下段', range: [27, 35] },
      { title: 'ホットバー', range: [0, 8] }
    ];
    return `<div style="margin-top:12px;padding:10px;border-radius:8px;background:rgba(255,255,255,0.02);border:1px solid var(--border-soft)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <strong style="font-size:12px">インベントリ配置プレビュー</strong>
      </div>
      ${rows.map(r => {
        const cells = [];
        for (let s = r.range[0]; s <= r.range[1]; s++) {
          const item = map[s];
          const bg = item ? `${item.color}22` : 'rgba(255,255,255,0.03)';
          const bd = item ? (item.dashed ? `1px dashed ${item.color}` : `1px solid ${item.color}88`) : '1px solid var(--border-soft)';
          cells.push(`<div style="padding:4px 3px;border-radius:6px;background:${bg};border:${bd};text-align:center;min-height:40px;display:flex;flex-direction:column;justify-content:center">
            <div style="font-size:10px;color:var(--muted)">${s + 1}</div>
            <div style="font-size:11px;font-weight:600;color:${item ? item.color : 'var(--muted)'}">${item ? esc(item.label) : '空'}</div>
          </div>`);
        }
        return `<div style="margin-bottom:6px">
          <div style="font-size:10px;color:var(--muted);margin-bottom:3px">${esc(r.title)}</div>
          <div style="display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:4px">${cells.join('')}</div>
        </div>`;
      }).join('')}
    </div>`;
  }

  const diffProfiles = contentArr('difficultyProfiles');
  const diffRows = (state.activeDifficultyId || state.activeRoleId)
    ? `<div class="muted-row">※ 難易度プロファイル一覧の追加・削除・アドバンスド切替は「ベース設定 (共通)」に戻ってから編集してください。</div>`
    : diffProfiles.map((d, i) => {
      const ovCount = Object.keys(d.overrides || {}).length;
      return `<div class="subcard">
        <div class="subcard-head">
          <strong>難易度: ${esc(d.difficultyId || '未設定')}${d.advanced ? ` <span class="badge blue">アドバンスド (${ovCount}項目上書き)</span>` : ''}</strong>
          <div class="inline-actions">
            ${d.advanced && d.difficultyId ? btn('switch-difficulty-scope', '⚡ この難易度を編集', 'primary small', `data-difficulty="${esc(d.difficultyId)}"`) : ''}
            <button class="tiny-button" data-action="move-arr" data-root="content" data-key="difficultyProfiles" data-index="${i}" data-dir="-1" title="上へ"${i === 0 ? ' disabled' : ''}>↑</button>
            <button class="tiny-button" data-action="move-arr" data-root="content" data-key="difficultyProfiles" data-index="${i}" data-dir="1" title="下へ"${i === diffProfiles.length - 1 ? ' disabled' : ''}>↓</button>
            <button class="tiny-button danger" data-action="del-arr" data-root="content" data-key="difficultyProfiles" data-index="${i}">×</button>
          </div>
        </div>
        <div class="field-grid three">
          ${textInput(`content.difficultyProfiles.${i}.difficultyId`, '難易度ID', { mono: true, tip: '投票やdefaultDifficultyで参照するID（例: normal, hard, rip）。' })}
          ${numberInput(`content.difficultyProfiles.${i}.mobHealthMultiplier`, '体力倍率', { step: 0.1, min: 0.1, tip: 'モブ最大HPへの倍率。' })}
          ${numberInput(`content.difficultyProfiles.${i}.mobSpeedMultiplier`, '速度倍率', { step: 0.05, min: 0.1, tip: 'モブ移動速度への倍率。' })}
          ${numberInput(`content.difficultyProfiles.${i}.mobDamageMultiplier`, '攻撃力倍率', { step: 0.1, min: 0.1, tip: 'モブ攻撃力への倍率。' })}
          ${numberInput(`content.difficultyProfiles.${i}.spawnCountMultiplier`, '出現数倍率', { step: 0.1, min: 0.1, tip: '各ウェーブのモブ数への倍率。' })}
          ${checkInput(`content.difficultyProfiles.${i}.advanced`, 'アドバンスド設定', { text: 'この難易度専用の上書き設定を有効にする', tip: 'ONにすると、元のベース設定（共通）を書き換えずに「この難易度専用の差分設定」を作れます。右上のプロファイル切替から選ぶと、すべての項目をこの難易度専用として編集できます。' })}
        </div>
      </div>`;
    }).join('');

  const potionEffects = contentArr('alwaysActivePotionEffects');
  const potionRows = potionEffects.map((ef, i) => `<div class="subcard">
    <div class="subcard-head"><strong>常時ポーション #${i + 1}</strong><button class="tiny-button danger" data-action="del-arr" data-root="content" data-key="alwaysActivePotionEffects" data-index="${i}">×</button></div>
    <div class="field-grid">
      ${textInput(`content.alwaysActivePotionEffects.${i}.type`, '効果タイプ', { mono: true, datalist: 'dl-potions', placeholder: 'SPEED', tip: 'ゲーム中ずっとプレイヤーに付与され続けるポーション効果の種類です（Bukkit の PotionEffectType 名。例: SPEED, NIGHT_VISION, JUMP_BOOST）。' })}
      ${numberInput(`content.alwaysActivePotionEffects.${i}.amplifier`, 'レベル (0=Lv1)', { min: 0, tip: 'ポーション効果の強さ（レベル）です。Minecraft の内部仕様上、0 が Lv1、1 が Lv2、2 が Lv3 になります。' })}
    </div>
  </div>`).join('');

  const melee = p.content.meleeWeapon;
  const meleeSummaryBody = melee ? `
    <div class="field-grid four">
      <div class="field"><span class="field-label"><span class="field-title">近接ID / 表示名</span></span><div class="control" style="background:transparent;border-color:transparent;padding-left:0"><strong>${esc(melee.meleeId || 'knife')}</strong> (${esc(melee.displayName || '')})</div></div>
      <div class="field"><span class="field-label"><span class="field-title">素材 / スロット</span></span><div class="control" style="background:transparent;border-color:transparent;padding-left:0">${esc(melee.material || 'IRON_SWORD')} / スロット ${Number(melee.slot ?? 0)}</div></div>
      <div class="field"><span class="field-label"><span class="field-title">基礎ダメージ / CD</span></span><div class="control" style="background:transparent;border-color:transparent;padding-left:0">${Number(melee.damage ?? 6)} / ${Number(melee.cooldownTicks ?? 10)}t</div></div>
      <div class="field"><span class="field-label"><span class="field-title">右クリック動作</span></span><div class="control" style="background:transparent;border-color:transparent;padding-left:0">${esc(melee.rightClickAction || 'BLOCK')}</div></div>
    </div>
    <p class="muted-row" style="margin-top:8px">詳細なモジュール（薙ぎ払い・連鎖・爆発・炎上・特効・リコイル・属性・演出等）は「武器・近接・アルティメット」タブから銃と同じ操作感で編集できます。</p>
  ` : '<div class="empty-state"><div><strong>近接武器は無効です</strong><p>右上のボタンから有効化できます。</p></div></div>';

  const roundSetChoices = [['', '-- マップ固有のroundsを使用 --'], ...(state.shared.roundSets || []).map(r => [r.roundSetId, `${r.roundSetId} (${r.rounds?.length || 0}ラウンド) [共有]`])];

  const resolvedInitWeapons = (p.content.initialWeaponIds && p.content.initialWeaponIds.length)
    ? p.content.initialWeaponIds
    : (p.content.initialWeaponId ? [p.content.initialWeaponId] : []);
  const initWeaponRows = resolvedInitWeapons.map((wId, wi) => {
    const opts = weaponChoices(false).map(([v, label]) => `<option value="${esc(v)}" ${v === wId ? 'selected' : ''}>${esc(label)}</option>`).join('');
    return `<div class="subcard" style="padding:8px 10px"><div style="display:flex;gap:8px;align-items:center">
      <strong style="min-width:52px">銃 #${wi + 1}</strong>
      <select class="control" data-init-weapon-idx="${wi}">${opts}</select>
      <button class="tiny-button danger" data-action="del-init-weapon" data-index="${wi}">×</button>
    </div></div>`;
  }).join('');

  const initPerks = p.content.initialPerkIds || [];
  const initPerkRows = initPerks.map((pId, pi) => {
    const opts = perkChoices().map(([v, label]) => `<option value="${esc(v)}" ${v === pId ? 'selected' : ''}>${esc(label)}</option>`).join('');
    return `<div class="subcard" style="padding:8px 10px"><div style="display:flex;gap:8px;align-items:center">
      <strong style="min-width:68px">パーク #${pi + 1}</strong>
      <select class="control" data-init-perk-idx="${pi}">${opts}</select>
      <button class="tiny-button danger" data-action="del-init-perk" data-index="${pi}">×</button>
    </div></div>`;
  }).join('');

  const initArmorPieces = p.content.initialArmorPieces;
  const initArmorPiecesBody = initArmorPieces ? `
    <div class="field-grid four" style="margin-top:8px">
      ${textInput('content.initialArmorPieces.helmet', '頭 (helmet)', { mono: true, datalist: 'dl-materials' })}
      ${textInput('content.initialArmorPieces.chestplate', '胴 (chestplate)', { mono: true, datalist: 'dl-materials' })}
      ${textInput('content.initialArmorPieces.leggings', '脚 (leggings)', { mono: true, datalist: 'dl-materials' })}
      ${textInput('content.initialArmorPieces.boots', '足 (boots)', { mono: true, datalist: 'dl-materials' })}
    </div>
  ` : '';

  const meleeSlot1Based = (melee && melee.enabled !== false && melee.slot != null && Number(melee.slot) >= 0)
    ? String(Number(melee.slot) + 1)
    : '';
  const meleeSlotInputHtml = melee ? fieldBox(
    'content.meleeWeapon.slot',
    '近接スロット (1〜36 / 空でなし)',
    `<input class="control mono" data-melee-slot-1based="true" type="number" min="1" max="36" value="${esc(meleeSlot1Based)}" placeholder="空でなし (例: 1)">`,
    { tip: '近接武器を配置するスロット番号（1〜36、プレビュー番号と一致）。空欄にすると近接武器を付与しません。' }
  ) : '';

  const isRoleScope = Boolean(state.activeRoleId);
  const metadataCardHtml = card(
    isRoleScope ? '基本メタデータ (🔒 役職では変更不可)' : '基本メタデータ',
    isRoleScope ? 'マップ全体で共通の設定です。変更するには「ベース設定 (共通) に戻る」を押してください。' : 'マップ識別と参加人数・難易度・ワールド設定',
    `<div class="${isRoleScope ? 'role-blacklist-locked' : ''}">
      ${segment('マップ基本情報', `
        <div class="field-grid three">
          ${textInput('mapId', 'マップID', { mono: true, tip: '半角英数字・_・- のみ使用可。コマンドの指定名になります。' })}
          ${textInput('displayName', '表示名', { tip: 'スコアボードやタイトル等に表示される名前。' })}
          ${textInput('spatial.world', 'ワールド名', { mono: true, tip: 'このマップが存在するMinecraftワールド名。' })}
        </div>
      `)}
      ${segment('参加人数・進行', `
        <div class="field-grid three">
          ${numberInput('content.maxRounds', '最大ラウンド数', { min: 1, tip: 'このラウンドをクリアすると勝利になります。1〜maxRoundsのラウンド定義が必要です。' })}
          ${numberInput('content.requiredPlayers', '必要人数', { min: 1, tip: '自動開始カウントダウンに必要な最小人数。' })}
          ${numberInput('content.maxPlayers', '最大定員', { min: 1, tip: 'アリーナに参加できる最大人数（通常4人）。' })}
          ${numberInput('content.lobbyCountdownSeconds', 'ロビー待機時間 (秒)', { min: 1, tip: '必要人数に達してからゲームが自動開始するまでの待機秒数（初期値: 90秒）。' })}
          ${textInput('content.defaultDifficulty', '標準難易度ID', { mono: true, tip: '投票無し・同数時に適用される難易度ID（例: normal）。' })}
          ${selectInput('content.roundSetId', '共有ラウンドセット', roundSetChoices, { tip: '共通のラウンド構成（globals/rounds.json）を流用したい場合に指定します。マップ独自の「ラウンド」が1つも設定されていない（空の）ときだけこの共通セットが使われます。' })}
          ${selectInput('content.mobAttackDamageMode', 'モブ攻撃力計算', ENUMS.mobAttackDamageMode, { tip: 'モブの攻撃ダメージの計算方法です。\n・CONFIGURED_ONLY: モブ設定の攻撃力のみを使う\n・INCLUDE_EQUIPMENT: 手に持たせた剣などの武器攻撃力も加算する' })}
          ${numberInput('content.mobSpawnRange', '通常スポーン範囲', { min: 1, step: 1, tip: '生きているプレイヤーからこの距離（ブロック）以内にある窓やスポーン地点が優先して選ばれます。' })}
          ${textInput('content.proceduralGeneratorId', '自動生成プロファイルID', { mono: true, tip: 'プロシージャル生成モードで使用するジェネレーターID（通常マップでは空欄）。' })}
        </div>
      `)}
      ${segment('ワールド・戦闘フラグ', `
        <div class="field-grid two">
          ${checkInput('content.resetInventory', '開始時インベントリ初期化', { text: '開始時にインベントリを空にする', tip: '通常は ON にしてください。ゲーム開始時に元の持ち物を一時退避してアリーナ用装備に切り替え、退出・終了時に元のインベントリへ復元します。' })}
          ${checkInput('spatial.playerSpawnFallbackToWorldSpawn', 'ワールドスポーン代替', { text: '未設定時はワールドスポーンを使用', tip: '動作確認・テスト用の設定です。ON にすると、プレイヤースポーン座標やロビー座標が未設定のときにワールドの初期スポーン地点で代用します。通常のマップでは OFF にして個別の座標を設定してください。' })}
          ${checkInput('content.playerCollision', 'プレイヤー同士のぶつかり合い', { text: 'プレイヤー同士の押し出し (Collision) を有効にする', tip: 'OFF（既定）にすると味方同士ですり抜けます。ON にすると味方同士がぶつかり合うようになります。' })}
          ${checkInput('content.friendlyFire', 'フレンドリーファイア (FF)', { text: 'プレイヤー同士の攻撃・銃撃ダメージを有効にする', tip: 'OFF（既定）にすると味方への攻撃は無効になります。ON にすると殴りや銃撃が味方にも当たるようになります。' })}
        </div>
      `)}
    </div>`
  );

  const initialGearCardHtml = card('初期装備・インベントリ配置・初期エリア', 'ゲーム開始時の装備とスロット配置 (全項目 1〜36 / 空でなし)', `
      <div class="field-grid two">
        ${selectInput('content.initialArmorTier', '初期防具 Tier', armorTierChoices(), { numeric: true, tip: 'ゲーム開始時に最初から装備させる防具のTier番号です（0 で防具なし）。防具Tierを使わず、下の欄でヘルメットやチェストプレート等を1つずつ直接指定することもできます。' })}
        ${selectInput('content.initialSkillId', '初期スキル', skillChoices(), { tip: '開始時から所持するアクティブスキル。空欄でなし。' })}
      </div>
      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head"><strong>インベントリ・スロット配置 (1〜36 / カンマ区切りで複数・空欄でなし)</strong></div>
        <div class="field-grid three">
          ${arrayInput('content.initialGunSlots', '銃スロット (数=所持上限)', { mono: true, numeric: true, placeholder: '例: 2, 3 (空で0個)', tip: '銃を配置するスロット番号（1〜36、カンマ区切り）。指定した個数がそのまま所持可能数になります。' })}
          ${numberInput('content.progression.extraGunSlot', '追加銃スロット (EXTRA_WEAPON用)', { min: 1, max: 36, tip: 'EXTRA_WEAPONパーク取得時に解放される銃スロット番号（1〜36、標準: 4）。' })}
          ${arrayInput('content.progression.skillSlots', 'スキルスロット (数=所持上限)', { mono: true, numeric: true, placeholder: '例: 5 (空で0個)', tip: 'スキルを配置するスロット番号（1〜36、カンマ区切り）。指定した個数がそのまま所持可能数になります。' })}
          ${arrayInput('content.progression.perkSlots', 'パークスロット (数=所持上限)', { mono: true, numeric: true, placeholder: '例: 7, 8, 9 (空で0個)', tip: 'パークを配置するスロット番号（1〜36、カンマ区切り）。指定した個数がそのまま所持可能数になります。' })}
          ${meleeSlotInputHtml}
        </div>
        <div class="field-grid three" style="margin-top:8px">
          ${checkInput('content.progression.autoOverflowToInventory', 'インベントリ自動溢れ配置', { default: true, text: 'アクティブ枠満杯時は自動でインベントリへ入れる' })}
          ${checkInput('content.progression.activatePerksInInventory', 'インベントリ内パーク有効', { default: true, text: 'アクティブ枠外のパーク効果も発動する' })}
          ${checkInput('content.progression.allowSlotSwapWithoutOverflow', 'はみ出し無し時も入替可', { default: true, text: '9枠以内でもスロット入替を許可' })}
        </div>
        ${renderInventorySlotPreview(p.content)}
      </div>
      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head">
          <strong>初期銃 (${resolvedInitWeapons.length}本) ${helpTip('ゲーム開始時に付与する銃。複数本指定すると解放済み銃スロットへ順番に配置されます。')}</strong>
          ${btn('add-init-weapon', '＋ 銃を追加', 'secondary small')}
        </div>
        ${initWeaponRows || '<div class="muted-row">未指定（マップ内先頭の武器を自動付与、または空）。</div>'}
      </div>
      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head">
          <strong>初期パーク (${initPerks.length}個) ${helpTip('ゲーム開始時に付与するパーク（複数可）。EXTRA_WEAPONを入れるとスロット4も解放されます。')}</strong>
          ${btn('add-init-perk', '＋ パークを追加', 'secondary small')}
        </div>
        ${initPerkRows || '<div class="muted-row">初期パークなし。</div>'}
      </div>
      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head">
          <strong>カスタム初期防具パーツ ${helpTip('Tier指定とは別に、初期装備の防具マテリアルを部位単位で直指定します。')}</strong>
          ${initArmorPieces ? btn('toggle-init-armor-pieces', '解除する', 'danger small') : btn('toggle-init-armor-pieces', '＋ 直指定を使う', 'secondary small')}
        </div>
        ${initArmorPiecesBody || '<div class="muted-row">未指定（初期防具Tierのみ使用）。</div>'}
      </div>
      <div class="field ${isRoleScope ? 'field-role-forbidden' : ''}" style="margin-top:12px">
        <div class="field-label"><span class="field-title">初期開放エリア ${helpTip('ゲーム開始時点で最初から開いているエリア。少なくとも1つ選択推奨。')}${isRoleScope ? '<span class="role-field-lock-badge">🔒 共通</span>' : ''}</span></div>
        <div class="check-pills ${isRoleScope ? 'role-blacklist-locked' : ''}">${areaPills}</div>
      </div>
    `);

  return pageHeader(
    'MAP OVERVIEW',
    esc(p.displayName || p.mapId || 'マップ概要'),
    isRoleScope ? '役職モードでは「初期装備・インベントリ配置」「近接武器」「常時ポーション効果」をこの役職専用に上書きできます。' : 'マップの基本情報・初期装備・難易度・進行設定を管理します。',
    btn('toggle-detail', state.detailMode ? '通常表示' : '詳細キー表示', 'secondary small') +
    btn('show-json', '{} JSONプレビュー', 'secondary small')
  ) + banner + `
  <div class="stat-grid" style="margin-bottom:16px">
    <div class="stat-card cyan"><span class="stat-label">ラウンド</span><strong class="stat-value">${contentArr('rounds').length} / ${p.content.maxRounds}</strong><span class="stat-note">現在 / 最大ラウンド</span></div>
    <div class="stat-card"><span class="stat-label">定義モブ / 武器</span><strong class="stat-value">${contentArr('mobs').length} / ${contentArr('weapons').length}</strong><span class="stat-note">ローカル定義数</span></div>
    <div class="stat-card"><span class="stat-label">エリア / ドア / 窓</span><strong class="stat-value">${areas.length} / ${spatialArr('doors').length} / ${spatialArr('windows').length}</strong><span class="stat-note">空間枠組み</span></div>
    <div class="stat-card ${issue.errors.length ? 'warn' : 'ok'}"><span class="stat-label">検証状態</span><strong class="stat-value">${issue.errors.length ? issue.errors.length + ' エラー' : 'OK'}</strong><span class="stat-note">警告 ${issue.warnings.length} 件</span></div>
  </div>

  <div class="overview-grid">
    ${isRoleScope ? initialGearCardHtml : metadataCardHtml}
    ${isRoleScope ? metadataCardHtml : initialGearCardHtml}

    <div class="full">${card('近接武器 (Melee)', 'スロット0に常備される近接武器の設定', meleeSummaryBody,
      (melee ? btn('nav-to-melee', '詳細を編集 →', 'primary small') : '') +
      (melee ? btn('toggle-melee', '無効にする', 'danger small') : btn('toggle-melee', '＋ 有効にする', 'secondary small')))}</div>

    ${card('難易度プロファイル', '投票で選べる難易度ごとの倍率設定', diffRows || '<div class="muted-row">プロファイルがありません（標準設定で動作します）。</div>',
      (state.activeDifficultyId || state.activeRoleId) ? '' : btn('add-arr', '＋ 難易度追加', 'secondary small', 'data-root="content" data-key="difficultyProfiles"'))}

    ${card('マップ常時ポーション効果', 'アリーナ滞在中に全員へ付与し続ける効果', potionRows || '<div class="muted-row">常時ポーション効果はありません。</div>',
      btn('add-arr', '＋ 効果追加', 'secondary small', 'data-root="content" data-key="alwaysActivePotionEffects"'))}
  </div>`;
}

// ---------------------------------------------------------------------------
// 2. Rounds & Waves
// ---------------------------------------------------------------------------
function renderRounds() {
  const rounds = contentArr('rounds');
  const idx = (state.selectedIndices.rounds ?? 0);
  const safeIdx = idx >= 0 && idx < rounds.length ? idx : (rounds.length ? 0 : -1);
  const round = safeIdx >= 0 ? rounds[safeIdx] : null;

  const listHtml = rounds.map((r, i) => {
    const mobTotal = (r.waves || []).reduce((s, w) => s + (w.entries || []).reduce((es, e) => es + Number(e.count || 0), 0), 0);
    return `<button class="item-row ${i === safeIdx ? 'active' : ''}" data-action="select-round" data-index="${i}">
      <span class="item-avatar">◷</span>
      <span class="item-main"><strong>Round ${esc(r.roundNumber)}</strong><span>${(r.waves || []).length} ウェーブ · 計 ${mobTotal} 体</span></span>
      <span class="item-meta">
        <span class="tiny-button" data-action="move-arr" data-root="content" data-key="rounds" data-index="${i}" data-dir="-1" title="上へ">↑</span>
        <span class="tiny-button" data-action="move-arr" data-root="content" data-key="rounds" data-index="${i}" data-dir="1" title="下へ">↓</span>
      </span>
    </button>`;
  }).join('') || '<div class="empty-state"><div><strong>ラウンドがありません</strong><p>右上の「＋ ラウンド追加」で作成します。</p></div></div>';

  const sharedSetButtons = (state.shared.roundSets || []).map(rs =>
    btn('import-shared-roundset', `共有セット「${esc(rs.roundSetId)}」を取り込む`, 'secondary small', `data-id="${esc(rs.roundSetId)}"`)
  ).join('');

  let formHtml = '<div class="card"><div class="empty-state"><div><strong>ラウンドを選択してください</strong></div></div></div>';
  if (round) {
    const wavesHtml = (round.waves || []).map((w, wi) => {
      const entriesHtml = (w.entries || []).map((e, ei) => {
        const fs = e.fixedSpawn;
        const fsPanel = fs ? `<div class="subcard" style="margin-top:6px;background:rgba(102,215,209,.06)">
          <div class="subcard-head"><strong>固定スポーン設定 ${helpTip('通常の窓/湧き地点を使わず、指定座標に強制出現させます（ボス戦など）。')}</strong>
            <button class="tiny-button" data-action="add-fixed-loc" data-r="${safeIdx}" data-w="${wi}" data-e="${ei}">＋ 座標追加</button>
          </div>
          <div class="field-grid">${selectInput(`content.rounds.${safeIdx}.waves.${wi}.entries.${ei}.fixedSpawn.areaId`, '所属エリア', areaChoices(true), { tip: 'この固定スポーンが属するエリアID。' })}</div>
          ${(fs.locations || []).map((loc, li) => locationEditor(
            `content.rounds.${safeIdx}.waves.${wi}.entries.${ei}.fixedSpawn.locations.${li}`,
            `固定出現座標 #${li + 1}`,
            loc,
            { actions: `<button class="tiny-button danger" data-action="del-fixed-loc" data-r="${safeIdx}" data-w="${wi}" data-e="${ei}" data-l="${li}">×</button>` }
          )).join('')}
        </div>` : '';
        return `<tr>
          <td><select class="control" data-path="content.rounds.${safeIdx}.waves.${wi}.entries.${ei}.mobId">${mobChoices(true).map(([v, l]) => `<option value="${esc(v)}" ${v === e.mobId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></td>
          <td><input class="control mono inline-number" type="number" min="1" data-path="content.rounds.${safeIdx}.waves.${wi}.entries.${ei}.count" value="${esc(e.count ?? 1)}"></td>
          <td><button class="button small ${fs ? 'primary' : 'secondary'}" data-action="toggle-fixed-spawn" data-r="${safeIdx}" data-w="${wi}" data-e="${ei}">${fs ? '固定ON' : '通常湧き'}</button></td>
          <td><button class="tiny-button danger" data-action="del-entry" data-r="${safeIdx}" data-w="${wi}" data-e="${ei}">×</button></td>
        </tr>${fs ? `<tr><td colspan="4">${fsPanel}</td></tr>` : ''}`;
      }).join('');

      return `<div class="subcard">
        <div class="subcard-head">
          <strong>Wave ${wi + 1} <span class="hint">(${ticks(w.spawnAtTick)})</span></strong>
          <div class="inline-actions">
            <button class="tiny-button danger" data-action="del-wave" data-r="${safeIdx}" data-w="${wi}">×</button>
          </div>
        </div>
        <div class="field-grid" style="margin-bottom:10px">
          ${numberInput(`content.rounds.${safeIdx}.waves.${wi}.spawnAtTick`, '出現開始時刻 (tick)', { min: 0, hint: ticks(w.spawnAtTick), tip: 'ラウンド開始（0 tick）から何 tick 後にこのウェーブが出現するかのタイミングです（20 tick = 1秒。例: 100 なら開始5秒後）。' })}
        </div>
        <div class="table-wrap"><table><thead><tr><th>出現モブ</th><th>出現数</th><th>固定座標湧き</th><th></th></tr></thead>
          <tbody>${entriesHtml || '<tr><td colspan="4" class="muted-row">出現モブがありません。</td></tr>'}</tbody>
        </table></div>
        <div style="margin-top:8px">${btn('add-entry', '＋ 出現モブを追加', 'secondary small', `data-r="${safeIdx}" data-w="${wi}"`)}</div>
      </div>`;
    }).join('');

    formHtml = card(`Round ${esc(round.roundNumber)}`, `${(round.waves || []).length} ウェーブ`, `
      <div class="field-grid" style="margin-bottom:14px">
        ${numberInput(`content.rounds.${safeIdx}.roundNumber`, 'ラウンド番号', { min: 1, tip: '1〜maxRoundsの連番にしてください。' })}
      </div>
      <div class="section-title"><div><h2>ウェーブ一覧</h2><p>複数ウェーブを時間差で出現させられます</p></div>${btn('add-wave', '＋ ウェーブ追加', 'secondary small', `data-r="${safeIdx}"`)}</div>
      ${wavesHtml || '<div class="muted-row">ウェーブがありません。</div>'}
      ${typeof renderRoundBranchesSection === 'function' ? renderRoundBranchesSection(safeIdx, round) : ''}
      <div class="form-footer"><span class="muted-note">変更は自動保存されます</span>${btn('del-arr', 'このラウンドを削除', 'danger small', `data-root="content" data-key="rounds" data-index="${safeIdx}"`)}</div>
    `, btn('dup-round', '複製', 'secondary small', `data-index="${safeIdx}"`));
  }

  return pageHeader('CONTENT EDITOR', 'ラウンド・ウェーブ設定', '各ラウンドのウェーブ出現タイミングと出現モブ・数を設定します。',
    btn('add-round', '＋ ラウンド追加', 'primary') + sharedSetButtons) +
    `<div class="list-layout"><div class="card"><div class="item-list">${listHtml}</div></div><div class="form-card">${formHtml}</div></div>`;
}

// ---------------------------------------------------------------------------

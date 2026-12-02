/*
 * Schema-driven validation shared (by construction) with the Paper plugin.
 *
 * The Kotlin class me.takucan.zombies.config.SchemaValidator implements EXACTLY the same algorithm over the same
 * data (validation-data.js: types + rules + catalogs).  When you change semantics here, change them there too and
 * extend validation-fixtures.json so that both test suites keep agreeing.
 *
 * validate(data, rootClass, basePath) -> { errors: [{path,msg}], warnings: [{path,msg}] }
 */
(function (root) {
  'use strict';

  const D = () => root.ZOMBIES_VALIDATION;
  let catalogSets = null;
  function sets() {
    if (!catalogSets) {
      catalogSets = {};
      for (const [k, v] of Object.entries(D().catalogs)) catalogSets[k] = new Set(v);
    }
    return catalogSets;
  }

  const HEX = /^[0-9a-fA-F]{6}$/;
  function isValidColorSpec(raw) {
    const t = String(raw).trim();
    if (t === '') return true;
    const up = t.toUpperCase();
    if (up === 'RANDOM') return true;
    if (D().colorNames.includes(up)) return true;
    let hex = t;
    if (t.startsWith('#')) hex = t.substring(1);
    else if (up.startsWith('0X')) hex = t.substring(2);
    if (HEX.test(hex)) return true;
    if (t.includes(',')) {
      const parts = t.split(',').map(p => p.trim());
      return parts.length === 3 && parts.every(p => /^[+-]?\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
    }
    return false;
  }

  function normalizeRef(ref, raw) {
    let t = String(raw).trim();
    if (ref === 'material' || ref === 'itemMaterial') {
      if (t.toLowerCase().startsWith('minecraft:')) t = t.substring('minecraft:'.length);
      return t.toUpperCase();
    }
    t = t.toUpperCase();
    if (ref === 'particle' && t === 'REDSTONE') return 'DUST';
    return t;
  }

  function fmt(v) { return typeof v === 'string' ? JSON.stringify(v) : String(v); }

  function idOf(obj, cls) {
    const key = D().ids[cls];
    if (key && obj && typeof obj[key] === 'string' && obj[key] !== '') return obj[key];
    return null;
  }

  function validate(data, rootClass, basePath) {
    const out = { errors: [], warnings: [] };
    walkObject(data, rootClass, basePath || '', out);
    return out;
  }

  function add(out, sev, path, msg) { (sev === 'warn' ? out.warnings : out.errors).push({ path, msg }); }

  function walkObject(obj, cls, path, out) {
    if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return;
    const types = D().types[D().alias[cls] || cls];
    if (!types) return;
    const rules = D().rules[D().alias[cls] || cls] || {};
    const id = idOf(obj, D().alias[cls] || cls);
    const here = id ? `${path}(${id})` : path;
    for (const key of Object.keys(obj)) {
      const t = types[key];
      const p = here === '' ? key : `${here}.${key}`;
      if (t === undefined) {
        if (!(D().ignoreUnknown[cls] || []).includes(key) && !key.startsWith('_') && !key.startsWith('$')) add(out, 'warn', p, 'is not a recognised field (typo? it is ignored)');
        continue;
      }
      walkValue(obj[key], t, rules[key], obj, p, out);
    }
  }

  function walkValue(value, type, rule, owner, path, out) {
    if (value === null || value === undefined) return;
    const colon = type.indexOf(':');
    const kind = colon < 0 ? type : type.substring(0, colon);
    const arg = colon < 0 ? '' : type.substring(colon + 1);
    switch (kind) {
      case 'int': case 'float': checkNumber(value, kind, rule, owner, path, out); return;
      case 'bool': if (typeof value !== 'boolean') add(out, 'error', path, `must be true or false (was ${fmt(value)})`); return;
      case 'string': checkString(value, rule, path, out); return;
      case 'enum': checkEnum(value, arg, rule, path, out); return;
      case 'obj':
        if (typeof value !== 'object' || Array.isArray(value)) { add(out, 'error', path, 'must be an object'); return; }
        walkObject(value, arg, path, out); return;
      case 'list': {
        if (!Array.isArray(value)) { add(out, 'error', path, 'must be a list'); return; }
        if (rule && rule.minItems !== undefined && value.length < rule.minItems) add(out, 'error', path, `must have at least ${rule.minItems} item(s)`);
        if (rule && rule.maxItems !== undefined && value.length > rule.maxItems) add(out, 'error', path, `must have at most ${rule.maxItems} item(s)`);
        const elemType = D().types[arg] ? `obj:${arg}` : arg;
        value.forEach((el, i) => walkValue(el, elemType, rule && rule.each, owner, `${path}[${i}]`, out));
        return;
      }
      case 'map': {
        if (typeof value !== 'object' || Array.isArray(value)) { add(out, 'error', path, 'must be an object'); return; }
        const elemType = D().types[arg] ? `obj:${arg}` : arg;
        for (const k of Object.keys(value)) walkValue(value[k], elemType, rule && rule.each, owner, `${path}.${k}`, out);
        return;
      }
      default: return;
    }
  }

  function inAllow(rule, v) { return !!(rule && rule.allow && rule.allow.some(a => a === v)); }

  function checkNumber(v, kind, rule, owner, path, out) {
    if (typeof v !== 'number' || !Number.isFinite(v)) { add(out, 'error', path, `must be a finite number (was ${fmt(v)})`); return; }
    if (kind === 'int' && !Number.isInteger(v)) { add(out, 'error', path, `must be a whole number (was ${v})`); return; }
    if (!rule || inAllow(rule, v)) return;
    const sev = rule.warn ? 'warn' : 'error';
    const parts = [];
    if (rule.min !== undefined && v < rule.min) parts.push(`>= ${rule.min}`);
    if (rule.gt !== undefined && !(v > rule.gt)) parts.push(`> ${rule.gt}`);
    if (rule.max !== undefined && v > rule.max) parts.push(`<= ${rule.max}`);
    if (rule.lt !== undefined && !(v < rule.lt)) parts.push(`< ${rule.lt}`);
    if (parts.length) {
      const allow = rule.allow && rule.allow.length ? ` (or one of ${rule.allow.join(', ')})` : '';
      add(out, sev, path, `must be ${parts.join(' and ')}${allow} (was ${v})`);
      return;
    }
    for (const [k, op] of [['ge', '>='], ['le', '<=']]) {
      const other = rule[k];
      if (other !== undefined && typeof owner[other] === 'number' && !inAllow(rule, owner[other])) {
        if (k === 'ge' ? v < owner[other] : v > owner[other]) add(out, sev, path, `must be ${op} ${other} (${owner[other]}) (was ${v})`);
      }
    }
  }

  function checkString(v, rule, path, out) {
    if (typeof v !== 'string') { add(out, 'error', path, `must be a string (was ${fmt(v)})`); return; }
    if (!rule) return;
    const sev = rule.warn ? 'warn' : 'error';
    const blank = v.trim() === '';
    if (blank) { if (rule.required) add(out, 'error', path, 'is required'); return; }
    if (rule.allow && rule.allow.some(a => String(a).toUpperCase() === v.trim().toUpperCase())) return;
    if (rule.pattern && !new RegExp(rule.pattern).test(v)) { add(out, sev, path, rule.patternMsg || `does not match ${rule.pattern}`); return; }
    if (rule.enum && !rule.enum.some(e => e.toUpperCase() === v.trim().toUpperCase())) {
      add(out, sev, path, `must be one of ${rule.enum.join(', ')} (was ${fmt(v)})`); return;
    }
    if (rule.ref === 'color') { if (!isValidColorSpec(v)) add(out, sev, path, `is not a valid color (#RRGGBB, R,G,B, a named color or RANDOM): ${fmt(v)}`); return; }
    if (rule.ref) {
      const name = normalizeRef(rule.ref, v);
      const cat = sets()[rule.ref];
      if (!cat) return;
      if (!cat.has(name)) { add(out, sev, path, `is not a valid ${rule.ref}: ${fmt(v)}`); return; }
      if (rule.ref === 'particle' && !sets().renderableParticle.has(name)) {
        add(out, 'warn', path, `particle ${name} needs extra data (block/item/etc.) and is never displayed by this plugin`);
      }
    }
  }

  function checkEnum(v, enumName, rule, path, out) {
    if (typeof v !== 'string') { add(out, 'error', path, `must be one of the ${enumName} names (was ${fmt(v)})`); return; }
    const values = D().enums[enumName];
    if (values && !values.includes(v)) add(out, 'error', path, `must be one of ${values.join(', ')} (was ${fmt(v)})`);
  }

  const api = { validate, isValidColorSpec };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ZombiesSchemaValidator = api;
})(typeof window !== 'undefined' ? window : globalThis);

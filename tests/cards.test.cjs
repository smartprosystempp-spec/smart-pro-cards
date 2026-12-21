'use strict';
/*
 * Smart Pro Cards — αυτόματα τεστ λειτουργίας.
 * Φορτώνει το dist/smart-pro-cards.js σε ψεύτικο browser (jsdom) με ψεύτικο Home Assistant
 * και ελέγχει ότι κάθε κάρτα στέλνει τις σωστές εντολές.
 * Μεταφέρθηκαν και προσαρμόστηκαν από τα τεστ του Νοεμβρίου 2026 (PR #1–#6).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const bundle = fs.readFileSync(path.join(root, 'dist/smart-pro-cards.js'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const hacs = JSON.parse(fs.readFileSync(path.join(root, 'hacs.json'), 'utf8'));

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('PASS:', name);
}

function setup() {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('error', (e) => console.error(e));
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole });
  dom.window.eval(bundle);
  return dom.window;
}

function fakeHass(states, darkMode = true) {
  const calls = [];
  return {
    calls,
    hass: {
      themes: { darkMode },
      states,
      callService(domain, service, data) {
        calls.push(JSON.parse(JSON.stringify({ domain, service, data })));
      },
    },
  };
}

function mount(win, tag, config, states, darkMode) {
  const el = win.document.createElement(tag);
  el.setConfig(config);
  win.document.body.appendChild(el);
  const h = fakeHass(states, darkMode);
  el.hass = h.hass;
  return { el, calls: h.calls, $: (s) => el.shadowRoot.querySelector(s), $$: (s) => [...el.shadowRoot.querySelectorAll(s)] };
}

function fire(win, node, type) {
  node.dispatchEvent(new win.Event(type, { bubbles: true, cancelable: true }));
}

test('Καταχώριση των 3 καρτών, έκδοση και HACS', () => {
  const win = setup();
  for (const tag of ['smart-pro-light-card', 'smart-pro-cover-card', 'smart-pro-thermostat-card']) {
    assert(win.customElements.get(tag), `Λείπει η κάρτα ${tag}`);
    assert(win.customCards.some((c) => c.type === tag), `Λείπει από τη λίστα καρτών: ${tag}`);
  }
  assert.equal(win.SmartProCards.version, pkg.version, 'Η έκδοση στο src/core/version.js διαφέρει από το package.json');
  assert.equal(hacs.filename, 'smart-pro-cards.js');
});

test('Φως: πάτημα → toggle, slider → φωτεινότητα', () => {
  const win = setup();
  const c = mount(win, 'smart-pro-light-card', { entity: 'light.a' }, {
    'light.a': { state: 'on', attributes: { friendly_name: 'Α', supported_color_modes: ['brightness'], brightness: 128 } },
  });
  c.$('.card').click();
  assert.deepEqual(c.calls.at(-1), { domain: 'light', service: 'toggle', data: { entity_id: 'light.a' } });
  const range = c.$('.range');
  assert(range, 'Λείπει ο slider του dimmer');
  range.value = '40';
  fire(win, range, 'change');
  assert.deepEqual(c.calls.at(-1), { domain: 'light', service: 'turn_on', data: { entity_id: 'light.a', brightness_pct: 40 } });
  assert.equal(c.calls.filter((x) => x.service === 'toggle').length, 1, 'Ο slider δεν πρέπει να αλλάζει την κατάσταση του φωτός');
});

test('Φως: switch.* και μη διαθέσιμη συσκευή', () => {
  const win = setup();
  const s = mount(win, 'smart-pro-light-card', { entity: 'switch.b' }, { 'switch.b': { state: 'off', attributes: {} } });
  s.$('.card').click();
  assert.deepEqual(s.calls.at(-1), { domain: 'switch', service: 'toggle', data: { entity_id: 'switch.b' } });
  const u = mount(win, 'smart-pro-light-card', { entity: 'light.c' }, { 'light.c': { state: 'unavailable', attributes: {} } });
  u.$('.card').click();
  assert.equal(u.calls.length, 0, 'Μη διαθέσιμη συσκευή δεν πρέπει να δέχεται εντολές');
});

test('Ρολό: άνοιγμα / στοπ / κλείσιμο / θέση', () => {
  const win = setup();
  const c = mount(win, 'smart-pro-cover-card', { entity: 'cover.a', expanded: true }, {
    'cover.a': { state: 'open', attributes: { friendly_name: 'Ρολό', current_position: 50, supported_features: 15 } },
  });
  c.$('.open-b').click();
  c.$('.stop-b').click();
  c.$('.close-b').click();
  assert.deepEqual(c.calls.map((x) => `${x.domain}.${x.service}`), ['cover.open_cover', 'cover.stop_cover', 'cover.close_cover']);
  const range = c.$('.range');
  range.value = '30';
  fire(win, range, 'change');
  assert.deepEqual(c.calls.at(-1), { domain: 'cover', service: 'set_cover_position', data: { entity_id: 'cover.a', position: 30 } });
});

test('Ρολό: λειτουργία με helpers', () => {
  const win = setup();
  const c = mount(win, 'smart-pro-cover-card', {
    name: 'Ρολό helper', position_entity: 'input_number.pos', target_entity: 'input_number.target', status_entity: 'input_select.status', expanded: true,
  }, {
    'input_number.pos': { state: '20', attributes: {} },
    'input_number.target': { state: '20', attributes: {} },
    'input_select.status': { state: 'idle', attributes: {} },
  });
  const range = c.$('.range');
  assert(range, 'Λείπει ο slider θέσης σε helpers');
  range.value = '70';
  fire(win, range, 'change');
  const last = c.calls.at(-1);
  assert.equal(`${last.domain}.${last.service}`, 'input_number.set_value');
  assert.equal(last.data.entity_id, 'input_number.target');
  assert.equal(Number(last.data.value), 70);
});

test('Θερμοστάτης: θερμοκρασία και λειτουργία', () => {
  const win = setup();
  const c = mount(win, 'smart-pro-thermostat-card', { entity: 'climate.a' }, {
    'climate.a': { state: 'heat', attributes: { friendly_name: 'Θ', hvac_modes: ['off', 'heat'], current_temperature: 19.5, temperature: 21, hvac_action: 'heating', min_temp: 5, max_temp: 30, target_temp_step: 0.5 } },
  });
  c.$('.t-up').click();
  assert.deepEqual(c.calls.at(-1), { domain: 'climate', service: 'set_temperature', data: { entity_id: 'climate.a', temperature: 21.5 } });
  const off = c.$$('.mode-b').find((b) => b.dataset.mode === 'off');
  off.click();
  assert.deepEqual(c.calls.at(-1), { domain: 'climate', service: 'set_hvac_mode', data: { entity_id: 'climate.a', hvac_mode: 'off' } });
});

test('Θερμοστάτης: μη διαθέσιμος δεν δέχεται εντολές', () => {
  const win = setup();
  const c = mount(win, 'smart-pro-thermostat-card', { entity: 'climate.b' }, { 'climate.b': { state: 'unavailable', attributes: {} } });
  c.$('.t-up')?.click();
  c.$$('.mode-b').forEach((b) => b.click());
  assert.equal(c.calls.length, 0);
});

test('Θέματα: όλοι οι συνδυασμοί στυλ / χρωμάτων / επιφάνειας', () => {
  const win = setup();
  for (const style of ['modern', 'solid']) {
    for (const mode of ['night', 'graphite', 'light', 'dark', 'auto']) {
      for (const surface of ['solid', 'soft-glass', 'glass']) {
        const c = mount(win, 'smart-pro-light-card', { entity: 'light.a', style, mode, surface }, { 'light.a': { state: 'on', attributes: {} } }, mode !== 'light');
        const card = c.$('.card');
        assert.equal(card.dataset.style, style);
        assert.equal(card.dataset.mode, mode === 'dark' || mode === 'auto' ? 'night' : mode);
        assert.equal(card.dataset.surface, surface);
        assert(c.el.shadowRoot.innerHTML.includes('--sp-blur:'), 'Λείπουν τα χρώματα του θέματος');
      }
    }
  }
  const auto = mount(win, 'smart-pro-light-card', { entity: 'light.a' }, { 'light.a': { state: 'on', attributes: {} } }, false);
  assert.equal(auto.$('.card').dataset.mode, 'light', 'Το auto πρέπει να ακολουθεί το φωτεινό θέμα του Home Assistant');
});

test('Εργαστήριο: χρώμα έμφασης, γωνίες, εικονίδιο, περίγραμμα', () => {
  const win = setup();
  const on = { 'light.a': { state: 'on', attributes: {} } };
  const plain = mount(win, 'smart-pro-light-card', { entity: 'light.a', mode: 'night' }, on);
  assert.equal(plain.$('.card').style.getPropertyValue('--sp-tone'), '255,214,77', 'Χωρίς επιλογές η κάρτα μένει ως είχε');
  assert(!plain.el.shadowRoot.innerHTML.includes('--sp-radius:28px'));
  const amber = mount(win, 'smart-pro-light-card', { entity: 'light.a', mode: 'light', accent: 'amber', corners: 'round', icon_shape: 'circle', border: 'off', intensity: 'mild' }, on, false);
  const html = amber.el.shadowRoot.innerHTML;
  assert.equal(amber.$('.card').style.getPropertyValue('--sp-tone'), '190,124,0');
  for (const part of ['--sp-radius:28px', '--sp-tile-radius:50%', '--sp-glow:0', 'border-color:transparent']) assert(html.includes(part), 'Λείπει: ' + part);
  const cat = mount(win, 'smart-pro-cover-card', { entity: 'cover.a', mode: 'night', accent: 'rose', coloring: 'category' }, { 'cover.a': { state: 'open', attributes: { current_position: 60 } } });
  assert.equal(cat.$('.card').style.getPropertyValue('--sp-tone'), '73,215,255', 'Με χρωματισμό ανά κατηγορία το ρολό κρατά το δικό του χρώμα');
  const solid = mount(win, 'smart-pro-thermostat-card', { entity: 'climate.a', style: 'solid', mode: 'night', accent: 'emerald', corners: 'square', icon_shape: 'bare' }, { 'climate.a': { state: 'heat', attributes: { temperature: 21, current_temperature: 20, hvac_modes: ['heat', 'off'], hvac_action: 'heating' } } });
  assert.equal(solid.$('.card').style.getPropertyValue('--sp-tone'), '61,220,151');
  assert(solid.el.shadowRoot.innerHTML.includes('--sp-radius:8px'));
  const bad = mount(win, 'smart-pro-light-card', { entity: 'light.a', mode: 'night', accent: 'neon', corners: 'blob' }, on);
  assert.equal(bad.$('.card').style.getPropertyValue('--sp-tone'), '255,214,77', 'Άγνωστες τιμές αγνοούνται');
});

test('Προφίλ → κάρτα: οι ρυθμίσεις του προφίλ εφαρμόζονται', () => {
  const win = setup();
  const P = win.SmartProCards.profile;
  const cfg = P.toCardConfig(P.applyPreset(P.defaults(), 'forest'));
  const c = mount(win, 'smart-pro-light-card', { entity: 'light.a', ...cfg }, { 'light.a': { state: 'on', attributes: {} } });
  assert.equal(c.$('.card').style.getPropertyValue('--sp-tone'), '61,220,151');
  assert(c.el.shadowRoot.innerHTML.includes('--sp-tile-radius:50%'));
});

console.log(`\n${passed} τεστ πέρασαν.`);

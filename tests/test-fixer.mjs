// Tests for the shared BanglaFix fixer. Run: node tests/test-fixer.mjs
import assert from 'node:assert';
import { fixText, detectKind } from '../shared/fixer.mjs';

// Canonical Bijoy example (from the project's own docs).
const bijoy = fixText('Avgvi ‡mvbvi evsjv');
assert.equal(bijoy.detected, 'bijoy');
assert.equal(bijoy.fixed, 'আমার সোনার বাংলা');
assert.equal(bijoy.changed, true);
assert.ok(bijoy.steps.some((s) => s.includes('Bijoy')));

// Messy Unicode: decomposed nukta forms must compose.
const messyInput = 'আমার বা\u09A1\u09BCি ঢাকা। তোমা\u09AF\u09BC ভালোবাসি।';
const messy = fixText(messyInput);
assert.equal(messy.detected, 'unicode');
assert.equal(messy.fixed, 'আমার বা\u09DCি ঢাকা। তোমা\u09DF ভালোবাসি।');
assert.equal(messy.changed, true);

// Already-clean Unicode: nothing changes.
const clean = fixText('আমার সোনার বাংলা, আমি তোমা\u09DF ভালোবাসি।');
assert.equal(clean.detected, 'unicode');
assert.equal(clean.changed, false);
assert.equal(clean.fixed, 'আমার সোনার বাংলা, আমি তোমা\u09DF ভালোবাসি।');

// English-only text is left alone.
const english = fixText('Hello world, this is English only.');
assert.equal(english.detected, 'other');
assert.equal(english.changed, false);
assert.equal(english.fixed, 'Hello world, this is English only.');

// Empty input.
assert.equal(detectKind(''), 'empty');
assert.equal(fixText('').fixed, '');

// Diff: the Bijoy conversion must show removed and added words.
assert.ok(bijoy.changes.some((c) => c.type === 'del'));
assert.ok(bijoy.changes.some((c) => c.type === 'add'));
assert.ok(bijoy.changes.some((c) => c.type === 'same' || c.text.trim() === ''));

console.log('fixer tests: all passed');
console.log('  bijoy  :', JSON.stringify(bijoy.fixed));
console.log('  messy  :', JSON.stringify(messy.fixed));
console.log('  clean  : unchanged =', clean.changed);
console.log('  english: unchanged =', english.changed);

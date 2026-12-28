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

// --- Mixed Bijoy + Unicode (the one-click "mixed" sample) ------------------
// Only the Bijoy span converts; the Unicode sentences around it must come
// back byte-for-byte, and the segments must say which part is which so
// the UI can highlight converted vs unchanged.
const mixedInput =
  'আমি ঢাকা\u09DF থাকি। Avgvi ‡mvbvi evsjv| আমি তোমা\u09DF ভালোবাসি।';
const mixed = fixText(mixedInput);
assert.equal(mixed.detected, 'mixed');
assert.equal(
  mixed.fixed,
  'আমি ঢাকা\u09DF থাকি। আমার সোনার বাংলা। আমি তোমা\u09DF ভালোবাসি।',
);
assert.deepEqual(
  mixed.segments.map((s) => [s.type, s.text]),
  [
    ['unchanged', 'আমি ঢাকা\u09DF থাকি। '],
    ['converted', 'আমার সোনার বাংলা।'],
    ['unchanged', ' আমি তোমা\u09DF ভালোবাসি।'],
  ],
);
assert.equal(mixed.segments[1].source, 'Avgvi ‡mvbvi evsjv|');
assert.ok(mixed.steps.some((s) => s.includes('left unchanged')));

// Mixed with English around the Bijoy span: English stays English.
const mixedEnglish = fixText(
  'আমি Dhaka শহরে থাকি। Avgvi ‡mvbvi evsjv| Hello world.',
);
assert.equal(mixedEnglish.detected, 'mixed');
assert.equal(
  mixedEnglish.fixed,
  'আমি Dhaka শহরে থাকি। আমার সোনার বাংলা। Hello world.',
);
assert.deepEqual(
  mixedEnglish.segments.map((s) => s.type),
  ['unchanged', 'converted', 'unchanged'],
);

// An English sentence right before the Bijoy span is not swallowed:
// expansion stops at the English full stop.
const englishFirst = fixText('আমি বলি Hello world. Avgvi ‡mvbvi evsjv| শেষ।');
assert.equal(englishFirst.fixed, 'আমি বলি Hello world. আমার সোনার বাংলা। শেষ।');

// A marker-free Bijoy sentence next to a marked one converts too
// (Avwg evsjvq Mvb MvB has no high-byte marker of its own).
const twoBijoy = fixText('আমি বলি: Avwg evsjvq Mvb MvB| Avgvi ‡mvbvi evsjv| শেষ।');
assert.equal(twoBijoy.detected, 'mixed');
assert.equal(
  twoBijoy.fixed,
  'আমি বলি: আমি বাংলা\u09DF গান গাই। আমার সোনার বাংলা। শেষ।',
);

// Bijoy first, Unicode after; and messy Unicode + Bijoy together, where
// the normalised word is its own segment type, distinct from converted.
const bijoyFirst = fixText('Avgvi ‡mvbvi evsjv| আমি তোমা\u09DF ভালোবাসি।');
assert.equal(bijoyFirst.detected, 'mixed');
assert.deepEqual(
  bijoyFirst.segments.map((s) => s.type),
  ['converted', 'unchanged'],
);
const messyMixed = fixText('আমার বা\u09A1\u09BCি ঢাকা। Avgvi ‡mvbvi evsjv|');
assert.equal(messyMixed.detected, 'mixed');
assert.equal(messyMixed.fixed, 'আমার বা\u09DCি ঢাকা। আমার সোনার বাংলা।');
assert.deepEqual(
  messyMixed.segments.map((s) => s.type),
  ['unchanged', 'normalized', 'unchanged', 'converted'],
);
assert.equal(messyMixed.segments[1].text, 'বা\u09DCি');

// Unicode + English with no Bijoy markers: nothing converts.
const unicodeEnglish = fixText('আমার সোনার বাংলা। Hello world, I love it very much.');
assert.equal(unicodeEnglish.detected, 'unicode');
assert.equal(unicodeEnglish.changed, false);
assert.ok(unicodeEnglish.segments.every((s) => s.type === 'unchanged'));

// URLs/emails inside mixed text are never converted.
const withUrl = fixText('আমি https://example.com দেখি। Avgvi ‡mvbvi evsjv|');
assert.equal(withUrl.fixed, 'আমি https://example.com দেখি। আমার সোনার বাংলা।');

// Segment invariants for every case above: sources rebuild the input,
// texts rebuild the fixed output, pure cases are single-type.
for (const result of [
  bijoy, messy, clean, english, mixed, mixedEnglish, englishFirst,
  twoBijoy, bijoyFirst, messyMixed, unicodeEnglish, withUrl,
]) {
  assert.equal(result.segments.map((s) => s.source).join(''), result.input);
  assert.equal(result.segments.map((s) => s.text).join(''), result.fixed);
}
assert.deepEqual(bijoy.segments.map((s) => s.type), ['converted']);
assert.ok(clean.segments.every((s) => s.type === 'unchanged'));
assert.ok(english.segments.every((s) => s.type === 'unchanged'));
assert.ok(
  messy.segments.some((s) => s.type === 'normalized') &&
    messy.segments.some((s) => s.type === 'unchanged'),
);

console.log('fixer tests: all passed');
console.log('  bijoy  :', JSON.stringify(bijoy.fixed));
console.log('  messy  :', JSON.stringify(messy.fixed));
console.log('  clean  : unchanged =', clean.changed);
console.log('  english: unchanged =', english.changed);
console.log('  mixed  :', JSON.stringify(mixed.fixed));
console.log(
  '  mixed segments:',
  mixed.segments.map((s) => `${s.type}:${JSON.stringify(s.text)}`).join(' | '),
);

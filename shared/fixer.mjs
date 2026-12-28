// BanglaFix shared fixer — the single source of truth for cleaning.
// Used by the web app (in the browser), the fix server (Node) and,
// through POST /api/fix, by the ASI:One agent. One module, one
// behaviour, so the web app and the agent can never disagree.
//
// Mixed text: real pastes often mix legacy Bijoy spans with already-
// Unicode Bangla (and English). Converting the whole string would
// corrupt the Unicode parts (the Bijoy reorder moves ি), and refusing
// to convert because Unicode is present leaves the Bijoy parts broken.
// So mixed input is segmented first: only the Bijoy spans are
// converted, Unicode/English spans pass through untouched, and the
// result carries per-segment spans so the UI can highlight exactly
// which parts were converted and which were left unchanged.
import {
  convertBijoyToUnicode,
  shouldConvertAsBijoy,
  hasBengaliUnicode,
  looksLikeBijoy,
} from 'bijoy2unicode';
import { normalize } from 'bangla-normalize';

/**
 * What the pasted text looks like:
 * 'bijoy' | 'mixed' | 'unicode' | 'other' | 'empty'.
 * 'mixed' = Unicode Bangla plus at least one Bijoy span that was
 * converted; the Unicode parts are left exactly as written.
 */
export function detectKind(text) {
  if (!text || !text.trim()) return 'empty';
  if (hasBengaliUnicode(text)) {
    return segmentText(text).some((s) => s.type === 'converted')
      ? 'mixed'
      : 'unicode';
  }
  if (shouldConvertAsBijoy(text)) return 'bijoy';
  return 'other';
}

/**
 * Clean pasted text. Returns the fixed text, what changed and why,
 * and `segments`: [{ type, text, source }] covering the whole input
 * in order, where type is 'converted' (Bijoy span converted to
 * Unicode), 'normalized' (Unicode span whose character forms were
 * standardised, e.g. nukta composition) or 'unchanged' (passed
 * through verbatim). Joining segment.source reproduces the input;
 * joining segment.text reproduces `fixed`.
 */
export function fixText(input) {
  const text = typeof input === 'string' ? input : '';
  const detected = detectKind(text);
  const segments = segmentText(text);
  const fixed = segments.map((s) => s.text).join('');

  const steps = [];
  if (segments.some((s) => s.type === 'converted')) {
    steps.push(
      detected === 'mixed'
        ? 'Converted the Bijoy parts to Unicode; the Unicode parts were left unchanged'
        : 'Converted Bijoy / Sutonny MJ to Unicode',
    );
  }
  const convertedNeededNormalize = segments.some((s) => {
    if (s.type !== 'converted') return false;
    const raw = convertBijoyToUnicode(s.source);
    return normalize(raw) !== raw;
  });
  if (segments.some((s) => s.type === 'normalized') || convertedNeededNormalize) {
    steps.push('Normalised Unicode (nukta, composition, invisible characters)');
  }

  const changes = diffTokens(text, fixed);
  const changedWords = changes.filter((c) => c.type !== 'same').length;
  return { input: text, fixed, detected, steps, changed: fixed !== text, changes, changedWords, segments };
}

// --- Segmentation ----------------------------------------------------------

// Bengali block, the danda (U+0964/U+0965, shared with Devanagari),
// and ZWJ/ZWNJ as used inside Unicode Bangla conjuncts.
const BENGALI_CHAR = /[\u0980-\u09FF\u0964\u0965\u200C\u200D]/;

/** Split into alternating Unicode-Bangla runs and everything-else runs. */
function scriptRuns(text) {
  const runs = [];
  for (const ch of text) {
    const bengali = BENGALI_CHAR.test(ch);
    const last = runs[runs.length - 1];
    if (last && last.bengali === bengali) last.text += ch;
    else runs.push({ bengali, text: ch });
  }
  return runs;
}

// Common English words that must never be swallowed into a Bijoy span
// just because they sit next to one (several contain v/w/x, which are
// also common Bijoy bytes: v = া, w = ি). Lowercase lookup.
const ENGLISH_WORDS = new Set(
  (
    'a about after again all also an and any are as at be been before being ' +
    'between but by can could day days did do does down each early example ' +
    'first for from get go good great has have he hello her here hi his how ' +
    'i if in into is it its just last little long love me more most my new ' +
    'next no not november now of off old on once only or other our out over ' +
    'own please public right same school she should small so some such ' +
    'text than thank thanks that the their them then there these they this ' +
    'those through to today too two under up us very was we welcome what ' +
    'when where which while who why will with without word words work world ' +
    'would year years yesterday you your'
  ).split(' '),
);

/** Strip surrounding punctuation for word-shape checks. */
function tokenCore(token) {
  return token.replace(/^[^A-Za-z0-9`~^]+/, '').replace(/[^A-Za-z0-9`~^]+$/, '');
}

function isProtectedToken(token) {
  // URLs, emails and handles are never Bijoy, even inside a Bijoy span.
  return /@|:\/\/|^www\.|\.(com|net|org|io|me|bd|gov|edu)\b/i.test(token);
}

/**
 * Could this ASCII-ish token plausibly be a Bijoy word? Strong Bijoy
 * tokens carry high-byte markers (‡, †, Ü, ÿ …) that English never
 * uses. Marker-free Bijoy words (Avgvi, evsjv, Avwg) still look
 * unlike English: they contain v/q/z/x or a capital mid-word (AvQ,
 * MvB), because those bytes encode া/য়/্য/ক্ষ and several consonants.
 * This is only ever used to expand a span outward from a strong
 * marker token inside mixed text — never to convert text on its own,
 * so plain English stays untouched.
 */
function isBijoyPlausibleToken(token) {
  if (looksLikeBijoy(token)) return true;
  if (isProtectedToken(token)) return false;
  const core = tokenCore(token);
  if (!core || !/^[A-Za-z`~^]+$/.test(core)) return false;
  if (ENGLISH_WORDS.has(core.toLowerCase())) return false;
  if (/[`~^]/.test(core)) return true;
  if (/[vVqQzZxX]/.test(core)) return true;
  if (/[A-Z]/.test(core.slice(1))) return true;
  return false;
}

/**
 * Find the Bijoy span inside one non-Bangla run, as [start, end)
 * character offsets, or null. The span is anchored on tokens with
 * strong Bijoy markers and expanded outward over adjacent plausible
 * Bijoy words (so "Avgvi ‡mvbvi evsjv" converts whole), but expansion
 * stops at English words, numbers, URLs/emails, and sentence-ending
 * punctuation (. ! ? ;) — Bijoy sentences end with |, so a '.' before
 * the span belongs to an English sentence that must stay English.
 */
function bijoySpanInRun(run) {
  const tokens = [];
  for (const m of run.matchAll(/\S+/g)) {
    tokens.push({ text: m[0], start: m.index, end: m.index + m[0].length });
  }
  const strong = tokens
    .map((t, i) => (looksLikeBijoy(t.text) && !isProtectedToken(t.text) ? i : -1))
    .filter((i) => i >= 0);
  if (strong.length === 0) return null;

  let first = strong[0];
  let last = strong[strong.length - 1];
  while (first > 0) {
    const prev = tokens[first - 1];
    if (/[.!?;]$/.test(prev.text) || !isBijoyPlausibleToken(prev.text)) break;
    first--;
  }
  while (last < tokens.length - 1) {
    const next = tokens[last + 1];
    if (!isBijoyPlausibleToken(next.text)) break;
    last++;
    if (/[.!?;]$/.test(next.text)) break;
  }
  return [tokens[first].start, tokens[last].end];
}

/** Segments for a span that is not Bijoy-converted: normalise only. */
function normalizedSegments(source) {
  const whole = normalize(source);
  if (whole === source) return [{ type: 'unchanged', text: source, source }];
  // Refine to word level so only the words that actually changed
  // (e.g. decomposed nukta) are highlighted as normalized.
  const parts = source.split(/(\s+)/).filter((t) => t.length > 0);
  const segments = parts.map((part) => {
    const text = normalize(part);
    return { type: text === part ? 'unchanged' : 'normalized', text, source: part };
  });
  // Normalisation can act across token boundaries; if the word-level
  // result disagrees with the whole-span result, trust the whole span.
  if (segments.map((s) => s.text).join('') !== whole) {
    return [{ type: 'normalized', text: whole, source }];
  }
  return segments;
}

function mergeSegments(segments) {
  const out = [];
  for (const seg of segments) {
    if (!seg.source && !seg.text) continue;
    const last = out[out.length - 1];
    if (last && last.type === seg.type) {
      last.text += seg.text;
      last.source += seg.source;
    } else {
      out.push({ ...seg });
    }
  }
  return out;
}

/**
 * Segment text into converted / normalized / unchanged spans.
 * Pure Bijoy (no Unicode Bangla, strict detection passes) converts
 * whole, exactly as before. With Unicode Bangla present, only the
 * Bijoy spans inside the non-Bangla runs convert.
 */
export function segmentText(text) {
  if (!text) return [];
  if (!hasBengaliUnicode(text)) {
    if (shouldConvertAsBijoy(text)) {
      return [
        {
          type: 'converted',
          text: normalize(convertBijoyToUnicode(text)),
          source: text,
        },
      ];
    }
    return mergeSegments(normalizedSegments(text));
  }

  const segments = [];
  for (const run of scriptRuns(text)) {
    if (run.bengali) {
      segments.push(...normalizedSegments(run.text));
      continue;
    }
    const span = bijoySpanInRun(run.text);
    if (!span) {
      segments.push(...normalizedSegments(run.text));
      continue;
    }
    const [start, end] = span;
    if (start > 0) segments.push(...normalizedSegments(run.text.slice(0, start)));
    const source = run.text.slice(start, end);
    segments.push({
      type: 'converted',
      text: normalize(convertBijoyToUnicode(source)),
      source,
    });
    if (end < run.text.length) {
      segments.push(...normalizedSegments(run.text.slice(end)));
    }
  }
  return mergeSegments(segments);
}

// --- Word-level diff (LCS over whitespace-kept tokens) --------------------

function tokenize(s) {
  return s.split(/(\s+)/).filter((t) => t.length > 0);
}

function pushChunk(out, type, text) {
  const last = out[out.length - 1];
  if (last && last.type === type) last.text += text;
  else out.push({ type, text });
}

/** Returns [{ type: 'same' | 'add' | 'del', text }] between two strings. */
export function diffTokens(a, b) {
  const A = tokenize(a);
  const B = tokenize(b);
  const n = A.length;
  const m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      pushChunk(out, 'same', A[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      pushChunk(out, 'del', A[i]);
      i++;
    } else {
      pushChunk(out, 'add', B[j]);
      j++;
    }
  }
  while (i < n) {
    pushChunk(out, 'del', A[i]);
    i++;
  }
  while (j < m) {
    pushChunk(out, 'add', B[j]);
    j++;
  }
  return out;
}

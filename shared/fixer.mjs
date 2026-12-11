// BanglaFix shared fixer — the single source of truth for cleaning.
// Used by the web app (in the browser), the fix server (Node) and,
// through POST /api/fix, by the ASI:One agent skeleton. One module,
// one behaviour, so the web app and the agent can never disagree.
import {
  convertBijoyToUnicode,
  shouldConvertAsBijoy,
  hasBengaliUnicode,
} from 'bijoy2unicode';
import { normalize } from 'bangla-normalize';

/** What the pasted text looks like: 'bijoy' | 'unicode' | 'other' | 'empty'. */
export function detectKind(text) {
  if (!text || !text.trim()) return 'empty';
  if (shouldConvertAsBijoy(text)) return 'bijoy';
  if (hasBengaliUnicode(text)) return 'unicode';
  return 'other';
}

/** Clean pasted text. Returns the fixed text plus what changed and why. */
export function fixText(input) {
  const text = typeof input === 'string' ? input : '';
  const detected = detectKind(text);
  let fixed = text;
  const steps = [];

  if (detected === 'bijoy') {
    fixed = convertBijoyToUnicode(text);
    steps.push('Converted Bijoy / Sutonny MJ to Unicode');
  }

  const normalized = normalize(fixed);
  if (normalized !== fixed) {
    steps.push('Normalised Unicode (nukta, composition, invisible characters)');
    fixed = normalized;
  }

  const changes = diffTokens(text, fixed);
  const changedWords = changes.filter((c) => c.type !== 'same').length;
  return { input: text, fixed, detected, steps, changed: fixed !== text, changes, changedWords };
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

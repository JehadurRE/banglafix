import { useEffect, useMemo, useState } from 'react';
import { fixText } from '../shared/fixer.mjs';
import type { FixResult } from '../shared/fixer.mjs';

// Samples use explicit escapes so the file never depends on which
// normal form the editor stored: \u09DC = ড়, \u09DF = য় (composed),
// \u09A1\u09BC = ড + nukta, \u09AF\u09BC = য + nukta (decomposed).
const SAMPLES = [
  { id: 'bijoy', label: 'Bijoy উদাহরণ', text: 'Avgvi ‡mvbvi evsjv' },
  {
    id: 'mixed',
    label: 'মিশ্র Bijoy + Unicode উদাহরণ',
    text: 'আমি ঢাকা\u09DF থাকি। Avgvi ‡mvbvi evsjv| আমি তোমা\u09DF ভালোবাসি।',
  },
  {
    id: 'messy',
    label: 'অগোছালো Unicode উদাহরণ',
    text: 'আমার বা\u09A1\u09BCি ঢাকা। তোমা\u09AF\u09BC ভালোবাসি।',
  },
  {
    id: 'clean',
    label: 'পরিষ্কার লেখা উদাহরণ',
    text: 'আমার সোনার বাংলা, আমি তোমা\u09DF ভালোবাসি।',
  },
];

const DETECTION_LABEL: Record<FixResult['detected'], string> = {
  bijoy: 'Bijoy ধরা পড়েছে — Unicode-এ বদলানো হয়েছে',
  mixed: 'মিশ্র লেখা — শুধু Bijoy অংশ Unicode-এ বদলানো হয়েছে',
  unicode: 'Unicode বাংলা',
  other: 'বাংলা লেখা পাওয়া যায়নি — যেমন আছে তেমনই থাকবে',
  empty: '',
};

/**
 * Before/after panels rendered from fixer segments, so converted,
 * normalised and unchanged parts are visually distinct in the result:
 * converted = green highlight, normalised = amber highlight,
 * unchanged = plain text. The Before panel shows the same spans in
 * their original form (converted source struck through in red).
 */
function SegmentPanel({ result, which }: { result: FixResult; which: 'before' | 'after' }) {
  return (
    <div className="diff-panel">
      <h3>{which === 'before' ? 'আগে / Before' : 'পরে / After'}</h3>
      <p className="diff-text">
        {result.segments.map((seg, i) => (
          <span
            key={i}
            className={
              seg.type === 'unchanged'
                ? 'seg-unchanged'
                : which === 'before'
                  ? seg.type === 'converted'
                    ? 'seg-converted-before'
                    : 'seg-normalized'
                  : seg.type === 'converted'
                    ? 'seg-converted'
                    : 'seg-normalized'
            }
            title={
              seg.type === 'converted'
                ? 'Bijoy থেকে Unicode-এ বদলানো হয়েছে / Converted from Bijoy'
                : seg.type === 'normalized'
                  ? 'Unicode রূপ ঠিক করা হয়েছে / Unicode forms standardised'
                  : 'যেমন ছিল তেমনই আছে / Left unchanged'
            }
          >
            {which === 'before' ? seg.source : seg.text}
          </span>
        ))}
      </p>
    </div>
  );
}

function HighlightLegend({ result }: { result: FixResult }) {
  const has = (type: string) => result.segments.some((s) => s.type === type);
  return (
    <ul className="legend" aria-label="হাইলাইটের অর্থ / What the highlights mean">
      {has('converted') && (
        <li>
          <span className="legend-swatch seg-converted">ক</span> Bijoy থেকে
          বদলানো / Converted from Bijoy
        </li>
      )}
      {has('normalized') && (
        <li>
          <span className="legend-swatch seg-normalized">ক</span> Unicode রূপ
          ঠিক করা / Unicode standardised
        </li>
      )}
      {has('unchanged') && (
        <li>
          <span className="legend-swatch seg-unchanged">ক</span> যেমন ছিল
          তেমনই / Left unchanged
        </li>
      )}
    </ul>
  );
}

export default function App() {
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [copied, setCopied] = useState(false);

  // Deep-link a sample: ?sample=bijoy | mixed | messy | clean
  useEffect(() => {
    const sample = new URLSearchParams(window.location.search).get('sample');
    const found = SAMPLES.find((s) => s.id === sample);
    if (found) {
      setInput(found.text);
      setSubmitted(found.text);
    }
  }, []);

  const result = useMemo(
    () => (submitted ? fixText(submitted) : null),
    [submitted],
  );

  // The shown result belongs to the text as it was when Fix was clicked.
  // If the input has changed since, the result (and Copy) is stale —
  // disable Copy and say so, instead of copying the old text (peer feedback).
  const stale = result !== null && input !== submitted;

  function handleFix() {
    setCopied(false);
    setSubmitted(input);
  }

  async function handleCopy() {
    if (!result || stale) return;
    try {
      await navigator.clipboard.writeText(result.fixed);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — the text is still selectable in the box.
    }
  }

  return (
    <main className="page">
      <header className="hero">
        <h1>
          BanglaFix <span className="hero-bn">— বাংলা ঠিক করুন</span>
        </h1>
        <p className="tagline">
          Bijoy, মিশ্র বা অগোছালো Unicode বাংলা পেস্ট করুন — পরিষ্কার Unicode
          ফেরত পান, কী বদলেছে দেখতে দেখতে।
        </p>
        <p className="tagline tagline-en" lang="en">
          Paste legacy Bijoy, mixed, or messy Unicode Bangla and get clean
          Unicode back instantly — converted parts highlighted, no login.
        </p>
      </header>

      <section className="card">
        <label htmlFor="paste" className="label">
          আপনার বাংলা লেখা এখানে পেস্ট করুন
        </label>
        <textarea
          id="paste"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setCopied(false);
          }}
          placeholder="যেমন: Avgvi ‡mvbvi evsjv"
          rows={5}
        />
        <div className="actions">
          <button className="btn-primary" onClick={handleFix} disabled={!input.trim()}>
            ঠিক করুন / Fix my Bangla
          </button>
          <button
            className="btn-ghost"
            onClick={() => {
              setInput('');
              setSubmitted('');
            }}
          >
            মুছুন
          </button>
        </div>
        <div className="examples">
          <span>উদাহরণ দেখুন:</span>
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              className="chip"
              onClick={() => {
                setInput(s.text);
                setSubmitted(s.text);
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {result && (
        <section className="card result">
          <div className="result-head">
            <span className="badge">{DETECTION_LABEL[result.detected]}</span>
            <span className="counts">
              {result.input.length} → {result.fixed.length} অক্ষর
            </span>
          </div>

          {result.changed ? (
            <>
              <div className="diff-grid">
                <SegmentPanel result={result} which="before" />
                <SegmentPanel result={result} which="after" />
              </div>
              <HighlightLegend result={result} />
              <div className="explain">
                <p>
                  <strong>হাইলাইট মানে কী:</strong> সবুজ অংশ Bijoy থেকে
                  Unicode-এ বদলানো হয়েছে, হলুদ অংশের Unicode রূপ ঠিক করা
                  হয়েছে, আর হাইলাইট ছাড়া অংশ যেমন ছিল তেমনই আছে। অর্থ একই
                  আছে — শুধু লেখার encoding/রূপ ঠিক করা হয়েছে, বানান বা
                  ব্যাকরণ বদলানো হয়নি।
                </p>
                <p lang="en">
                  <strong>What the highlights mean:</strong> green parts were
                  converted from Bijoy to Unicode, amber parts had their
                  Unicode character forms standardised, and unhighlighted
                  parts were left exactly as written. The meaning is
                  unchanged —{' '}
                  {result.detected === 'mixed'
                    ? 'only the Bijoy parts of your mixed text were converted; the Unicode parts were not touched.'
                    : result.detected === 'bijoy'
                      ? 'your text was in the old Bijoy encoding, and the same words are now in standard Unicode that every device can read.'
                      : 'the same words were only standardized into clean Unicode character forms (for example, split letters joined back together).'}
                </p>
              </div>
              <div className="changed-list">
                <h3>কী বদলেছে</h3>
                <ul>
                  {result.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                  <li>
                    {result.changedWords} টি অংশ বদলেছে
                  </li>
                </ul>
              </div>
            </>
          ) : (
            <p className="already-clean">
              আপনার লেখা ইতিমধ্যেই পরিষ্কার Unicode — কিছু বদলানোর নেই।
            </p>
          )}

          <label className="label" htmlFor="fixed">
            ঠিক করা লেখা
          </label>
          <textarea id="fixed" readOnly value={result.fixed} rows={5} />
          {stale && (
            <p className="stale-note" role="status">
              লেখা বদলেছে — আবার "ঠিক করুন" চাপুন। / Text changed — run
              "Fix my Bangla" again before copying.
            </p>
          )}
          <div className="actions">
            <button className="btn-primary" onClick={handleCopy} disabled={stale}>
              {copied ? 'কপি হয়েছে ✓' : 'কপি করুন'}
            </button>
          </div>
        </section>
      )}

      <footer className="footer">
        <p>
          BanglaFix ওয়েব অ্যাপ:{' '}
          <a href="https://banglafix.vercel.app">banglafix.vercel.app</a> —
          লগইন ছাড়াই, পেস্ট করলেই সঙ্গে সঙ্গে ঠিক। শুধু encoding ঠিক করে;
          বানান/ব্যাকরণ যেমন লিখেছেন তেমনই থাকে।
        </p>
        <p>
          একই fixer ASI:One এজেন্টেও চলে — Agentverse-এ{' '}
          <a href="https://agentverse.ai/agents/details/agent1q0rnuw00t3hm8cl9yms563mam2mlvtgyc6drsn7889r865p62xzs7yplmu3">
            @banglafix
          </a>{' '}
          খুঁজুন, চ্যাটে লেখা পেস্ট করলেই একই ফল পাবেন।
        </p>
      </footer>
    </main>
  );
}

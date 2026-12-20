import { useEffect, useMemo, useState } from 'react';
import { fixText } from '../shared/fixer.mjs';
import type { FixResult } from '../shared/fixer.mjs';

// Samples use explicit escapes so the file never depends on which
// normal form the editor stored: \u09DC = ড়, \u09DF = য় (composed),
// \u09A1\u09BC = ড + nukta, \u09AF\u09BC = য + nukta (decomposed).
const SAMPLES = [
  { label: 'Bijoy উদাহরণ', text: 'Avgvi ‡mvbvi evsjv' },
  {
    label: 'অগোছালো Unicode উদাহরণ',
    text: 'আমার বা\u09A1\u09BCি ঢাকা। তোমা\u09AF\u09BC ভালোবাসি।',
  },
  {
    label: 'পরিষ্কার লেখা উদাহরণ',
    text: 'আমার সোনার বাংলা, আমি তোমা\u09DF ভালোবাসি।',
  },
];

const DETECTION_LABEL: Record<FixResult['detected'], string> = {
  bijoy: 'Bijoy ধরা পড়েছে — Unicode-এ বদলানো হবে',
  unicode: 'Unicode বাংলা',
  other: 'বাংলা লেখা পাওয়া যায়নি — যেমন আছে তেমনই থাকবে',
  empty: '',
};

function DiffPanel({ result, which }: { result: FixResult; which: 'before' | 'after' }) {
  const chunks = result.changes.filter((c) =>
    which === 'before' ? c.type !== 'add' : c.type !== 'del',
  );
  return (
    <div className="diff-panel">
      <h3>{which === 'before' ? 'আগে' : 'পরে'}</h3>
      <p className="diff-text">
        {chunks.map((c, i) => (
          <span
            key={i}
            className={
              c.type === 'del' ? 'tok-del' : c.type === 'add' ? 'tok-add' : undefined
            }
          >
            {c.text}
          </span>
        ))}
      </p>
    </div>
  );
}

export default function App() {
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [copied, setCopied] = useState(false);

  // Deep-link a sample: ?sample=bijoy | messy | clean
  useEffect(() => {
    const sample = new URLSearchParams(window.location.search).get('sample');
    const found = SAMPLES.find((s) =>
      sample === 'bijoy'
        ? s.label.startsWith('Bijoy')
        : sample === 'messy'
          ? s.label.startsWith('অগোছালো')
          : sample === 'clean'
            ? s.label.startsWith('পরিষ্কার')
            : false,
    );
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
          Bijoy বা অগোছালো Unicode বাংলা পেস্ট করুন — পরিষ্কার Unicode ফেরত
          পান, কী বদলেছে দেখতে দেখতে।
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
                <DiffPanel result={result} which="before" />
                <DiffPanel result={result} which="after" />
              </div>
              <div className="explain">
                <p>
                  <strong>হাইলাইট মানে কী:</strong> "আগে" ঘরে হাইলাইট করা অংশগুলো
                  বদলানো হয়েছে, "পরে" ঘরে হাইলাইট করা অংশগুলো তার নতুন রূপ।
                  অর্থ একই আছে — শুধু লেখার encoding/রূপ ঠিক করা হয়েছে।
                </p>
                <p lang="en">
                  <strong>What the highlights mean:</strong> highlighted parts in
                  "Before" were replaced; highlighted parts in "After" are what
                  they became. The meaning is unchanged —{' '}
                  {result.detected === 'bijoy'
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
          ওয়েব অ্যাপ আর ASI:One এজেন্ট — দুটোই একই fixer চালায়, তাই দুটোতেই
          একই ফল পাবেন।
        </p>
        <p>
          ASI:One-এও BanglaFix এজেন্ট লাইভ — Agentverse-এ{' '}
          <a href="https://agentverse.ai/agents/details/agent1q0rnuw00t3hm8cl9yms563mam2mlvtgyc6drsn7889r865p62xzs7yplmu3">
            @banglafix
          </a>{' '}
          খুঁজুন, চ্যাটে লেখা পেস্ট করলেই ঠিক করে দেবে।
        </p>
      </footer>
    </main>
  );
}

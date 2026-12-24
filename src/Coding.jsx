import { useEffect, useRef, useState } from 'react';
import { basicSetup, EditorView } from 'codemirror';
import { keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { indentUnit } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { PROBLEMS, same, starter } from './problems.js';
import { go, load, save } from './lib.js';
import { Rich, Timer } from './ui.jsx';

const SET_MINUTES = 75;
const LANGS = { python: 'Python', javascript: 'JavaScript' };
const show = (v) => JSON.stringify(v);

function Editor({ lang, value, onChange, onRun }) {
  const box = useRef(null), cb = useRef({});
  cb.current = { onChange, onRun };
  useEffect(() => {
    const view = new EditorView({
      doc: value, parent: box.current,
      extensions: [
        keymap.of([{ key: 'Mod-Enter', run: () => { cb.current.onRun(); return true; } }, indentWithTab]), basicSetup,
        lang === 'python' ? python() : javascript(), indentUnit.of(lang === 'python' ? '    ' : '  '),
        EditorView.contentAttributes.of({ 'aria-label': 'Your code' }),
        EditorView.updateListener.of((u) => { if (u.docChanged) cb.current.onChange(u.state.doc.toString()); }),
      ],
    });
    return () => view.destroy();
  }, [lang]); // remounted by key when the problem or starter changes
  return <div ref={box} className="h-[22rem] border border-line sm:h-[27rem]" />;
}

// Runs code in a worker. A worker that takes too long is stopped and replaced.
function useRunner() {
  const py = useRef(null), [stage, setStage] = useState('');
  const freshPy = () => {
    const w = new Worker('./workers/py.js', { type: 'module' });
    const ready = new Promise((ok, no) => { w.addEventListener('message', function first({ data }) { w.removeEventListener('message', first); if (data.ready) ok(); else no(new Error(data.fatal)); }); w.addEventListener('error', () => no(new Error('Python could not load.')), { once: true }); });
    ready.catch(() => { if (py.current?.w === w) py.current = null; });
    return { w, ready };
  };
  useEffect(() => () => py.current?.w.terminate(), []);
  const run = async (lang, job) => {
    try {
      let w;
      if (lang === 'python') { py.current ||= freshPy(); setStage('Loading Python…'); await py.current.ready; w = py.current.w; } else w = new Worker('./workers/js.js');
      setStage('Running…');
      return await new Promise((ok) => {
        const stop = (out, kill) => { clearTimeout(t); w.onmessage = w.onerror = null; if (kill || lang !== 'python') { w.terminate(); if (lang === 'python') py.current = null; } ok(out); };
        const t = setTimeout(() => stop({ fatal: 'Stopped after 8 seconds. Check for a loop that never ends.', log: [] }, true), 8000);
        w.onmessage = ({ data }) => stop(data);
        w.onerror = (e) => stop({ fatal: e.message || 'The code could not run.', log: [] }, true);
        w.postMessage(job);
      });
    } catch (e) { return { fatal: e.message, log: [] }; } finally { setStage(''); }
  };
  return { run, stage };
}

function SetBar({ set, setSet }) {
  const [, redraw] = useState(0);
  if (!set) return null;
  const over = Date.now() >= set.deadline || set.solved.length === set.ids.length;
  return (
    <div className="border-b border-line bg-white"><div className="page flex flex-wrap items-center gap-x-5 gap-y-1 py-2.5">
      <span className="font-normal">{over ? `Timed set over: ${set.solved.length} of ${set.ids.length} solved` : 'Timed set'}</span>
      {set.ids.map((id) => { const p = PROBLEMS.find((x) => x.id === id), ok = set.solved.includes(id); return <a key={id} href={`#/code/${p.slug}`} className="flex min-h-9 items-center gap-2 hover:text-blue"><span className={`dot ${ok ? 'right' : ''}`} />{p.title}<span className="sr-only">{ok ? 'solved' : 'not solved'}</span></a>; })}
      <span className="ml-auto flex items-center gap-3">{!over && <Timer deadline={set.deadline} onEnd={() => redraw((n) => n + 1)} />}<button className="btn-text min-h-9" onClick={() => setSet(null)}>{over ? 'Close' : 'End set'}</button></span>
    </div></div>
  );
}

function List({ solved, set, startSet }) {
  return (
    <div className="page py-10 sm:py-14">
      <h1>Coding round</h1>
      <p className="mt-4 max-w-[38rem] text-lg">Solve in Python or JavaScript. Your code runs in this browser, and drafts are saved on this device.</p>
      {!set && <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border border-ink bg-white p-5 sm:p-6"><div className="min-w-0 flex-1 basis-64"><h2>Timed set</h2><p className="mt-1 text-soft">One easy, one medium and one hard problem in {SET_MINUTES} minutes.</p></div><button className="btn-blue" onClick={startSet}>Start timed set</button></div>}
      {['Easy', 'Medium', 'Hard'].map((l) => (
        <section key={l} className="mt-10">
          <h2>{l}</h2>
          <ul className="mt-3 border-b border-line">
            {PROBLEMS.filter((p) => p.level === l).map((p) => (
              <li key={p.id}><a href={`#/code/${p.slug}`} className="flex min-h-14 items-center gap-4 border-t border-line px-2 py-2.5 transition-colors hover:bg-white"><span className={`dot ${solved.includes(p.id) ? 'right' : ''}`} /><span className="min-w-0 flex-1 font-normal">{p.title}{solved.includes(p.id) && <span className="sr-only"> (solved)</span>}</span><span className="text-right text-[0.9375rem] text-soft">{p.topic}</span></a></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Problem({ p, onSolved }) {
  const [lang, setLang] = useState(load('lang', 'python'));
  const [drafts, setDrafts] = useState(() => load(`code.${p.id}`, {}));
  const [rev, setRev] = useState(0), [out, setOut] = useState(null), [busy, setBusy] = useState(false);
  const { run, stage } = useRunner(), result = useRef(null);
  const code = drafts[lang] ?? starter(p, lang);
  const write = (v) => { const next = { ...drafts, [lang]: v }; setDrafts(next); save(`code.${p.id}`, next); };
  const go_ = async () => {
    if (busy) return;
    setBusy(true); setOut(null);
    const r = await run(lang, { code: load(`code.${p.id}`, {})[lang] ?? code, fn: p.fn, tests: p.tests });
    const rows = r.results?.map((x, i) => ({ ...x, args: p.tests[i][0], want: p.tests[i][1], ok: !x.error && same(x.got, p.tests[i][1], p.anyOrder) }));
    const passed = rows?.filter((x) => x.ok).length ?? 0;
    setOut({ ...r, rows, passed }); setBusy(false);
    if (rows && passed === rows.length) onSolved(p.id);
    requestAnimationFrame(() => result.current?.scrollIntoView({ block: 'nearest' }));
  };
  const next = PROBLEMS[(PROBLEMS.indexOf(p) + 1) % PROBLEMS.length];
  return (
    <div className="page grid gap-10 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="min-w-0">
        <a href="#/code" className="link">All problems</a>
        <h1 className="mt-4 !text-[2.25rem]">{p.title}</h1>
        <p className="mt-2 text-soft">{p.level}, {p.topic.toLowerCase()}</p>
        <Rich text={p.text} className="mt-6 text-lg" />
        {p.tests.slice(0, 2).map(([args, want], i) => <div key={i} className="mt-4 overflow-x-auto border-l-2 border-line pl-4 font-mono text-[0.9375rem]"><div>{p.fn}({args.map(show).join(', ')})</div><div className="text-soft">returns {show(want)}</div></div>)}
        <div className="mt-8 border-b border-line" key={p.id}>
          <details className="border-t border-line"><summary className="flex min-h-12 items-center font-normal text-blue marker:content-none">Show a hint</summary><p className="pb-5">{p.hint}</p></details>
          <details className="border-t border-line"><summary className="flex min-h-12 items-center font-normal text-blue marker:content-none">Show the solution</summary><p className="pb-3">{p.why}</p><pre className="mb-5 overflow-x-auto border border-line bg-white p-4 font-mono text-sm leading-relaxed" tabIndex={0}>{lang === 'python' ? p.py : p.js}</pre></details>
        </div>
        <p className="mt-5 text-[0.9375rem]"><a className="link" href={`https://leetcode.com/problems/${p.slug}/`} target="_blank" rel="noreferrer">Similar problem on LeetCode</a></p>
      </div>
      <div className="min-w-0">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div className="seg w-56" role="group" aria-label="Language">{Object.entries(LANGS).map(([k, n]) => <label key={k}><input type="radio" className="sr-only" name="lang" checked={lang === k} onChange={() => { setLang(k); save('lang', k); setOut(null); }} />{n}</label>)}</div>
          <button className="btn-text min-h-11 shrink-0 whitespace-nowrap" onClick={() => { write(starter(p, lang)); setRev(rev + 1); setOut(null); }}>Reset</button>
        </div>
        <Editor key={`${p.id}${lang}${rev}`} lang={lang} value={code} onChange={write} onRun={go_} />
        <div className="mt-3 flex flex-wrap items-center gap-4"><button className="btn-blue min-w-36" onClick={go_} disabled={busy}>{busy ? stage || 'Running…' : 'Run tests'}</button><span className="hidden text-sm text-soft lg:inline">Ctrl or Cmd + Enter</span></div>
        <div ref={result} className="mt-6 scroll-mb-6" aria-live="polite">
          {out?.fatal && <div className="note"><p className="font-normal text-bad">The code did not run</p><pre className="mt-1 font-mono text-[0.9375rem] whitespace-pre-wrap">{out.fatal}</pre></div>}
          {out?.rows && (
            <>
              <p className={`text-xl ${out.passed === out.rows.length ? 'text-ok' : 'text-bad'}`}>{out.passed === out.rows.length ? `All ${out.passed} tests passed` : `${out.passed} of ${out.rows.length} tests passed`}</p>
              <ul className="mt-3 grid gap-2">{out.rows.map((r, i) => (
                <li key={i} className={`flex gap-3 border-l-2 px-3 py-2 font-mono text-[0.875rem] ${r.ok ? 'border-ok bg-okwash' : 'border-bad bg-badwash'}`}>
                  <div className="min-w-0 break-words"><span className="sr-only">{r.ok ? 'Passed' : 'Failed'}: </span>{p.fn}({r.args.map(show).join(', ')}){!r.ok && <div className="mt-1">{r.error ? <span className="text-bad">{r.error}</span> : <>got {show(r.got)}, expected {show(r.want)}</>}</div>}</div>
                </li>
              ))}</ul>
              {out.passed === out.rows.length && <a className="btn-line mt-4" href={`#/code/${next.slug}`}>Next: {next.title}</a>}
            </>
          )}
          {out?.log?.length > 0 && <div className="mt-4"><p className="text-[0.9375rem] text-soft">Printed output</p><pre className="mt-1 max-h-48 overflow-auto border border-line bg-white p-3 font-mono text-sm">{out.log.join('\n')}</pre></div>}
        </div>
      </div>
    </div>
  );
}

export default function Coding({ id }) {
  const [solved, setSolved] = useState(() => load('solved', []));
  const [set, keepSet] = useState(() => load('set'));
  const setSet = (s) => { keepSet(s); save('set', s); };
  const p = PROBLEMS.find((x) => x.slug === id);
  const startSet = () => {
    const ids = ['Easy', 'Medium', 'Hard'].map((l) => { const all = PROBLEMS.filter((x) => x.level === l), fresh = all.filter((x) => !solved.includes(x.id)), from = fresh.length ? fresh : all; return from[Math.floor(Math.random() * from.length)].id; });
    setSet({ ids, solved: [], deadline: Date.now() + SET_MINUTES * 60_000 });
    go(`code/${PROBLEMS.find((x) => x.id === ids[0]).slug}`);
  };
  const onSolved = (pid) => {
    const all = [...new Set([...solved, pid])]; setSolved(all); save('solved', all);
    if (set?.ids.includes(pid) && !set.solved.includes(pid) && Date.now() < set.deadline) setSet({ ...set, solved: [...set.solved, pid] });
  };
  return <><SetBar set={set} setSet={setSet} />{p ? <Problem key={p.id} p={p} onSolved={onSolved} /> : <List {...{ solved, set, startSet }} />}</>;
}

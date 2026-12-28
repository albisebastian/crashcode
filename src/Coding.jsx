import { useEffect, useRef, useState } from 'react';
import { basicSetup, EditorView } from 'codemirror';
import { keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { ArrowRight, Check, ChevronDown, ChevronLeft, CodeXml, ExternalLink, Play, RotateCcw, Timer as Clock, X } from 'lucide-react';
import { PROBLEMS, same, starter } from './problems.js';
import { go, load, save } from './lib.js';
import { useEnter } from './motion.js';
import { Disc, Head, Num, Rich, Segmented, Ticket, Timer, Trend } from './ui.jsx';

const SET_MINUTES = 75;
const LANGS = { python: 'Python', javascript: 'JavaScript' };
const show = (v) => JSON.stringify(v);
const LEVELS = { Easy: 'var(--color-green)', Medium: 'var(--color-amber)', Hard: 'var(--color-fire)' };

// The editor is the ticket's black face, so it uses the same palette on black
const dark = [
  EditorView.theme({
    '&': { backgroundColor: 'transparent', color: '#f3f3f6' }, '.cm-content': { caretColor: '#c4fa30', padding: '0.5rem 0' }, '.cm-cursor': { borderLeftColor: '#c4fa30', borderLeftWidth: '2px' },
    '.cm-gutters': { backgroundColor: '#101010', color: '#85858e', border: 'none' }, '.cm-lineNumbers .cm-gutterElement': { padding: '0 0.4rem 0 0.9rem' },
    '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'rgb(255 255 255 / 0.06)' }, '&.cm-focused .cm-activeLineGutter': { color: '#fff' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'rgb(65 105 240 / 0.5)' }, '.cm-selectionMatch': { backgroundColor: 'rgb(196 250 48 / 0.2)' },
    '&.cm-focused .cm-matchingBracket': { backgroundColor: 'rgb(196 250 48 / 0.25)', color: '#fff' }, '.cm-foldPlaceholder': { backgroundColor: '#333', border: 'none', color: '#ddd' },
    '.cm-tooltip, .cm-panels': { backgroundColor: '#242428', color: '#f3f3f6', border: 'none', borderRadius: '0.9rem', overflow: 'hidden' }, '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#c4fa30', color: '#101010' },
  }, { dark: true }),
  syntaxHighlighting(HighlightStyle.define([
    { tag: [t.keyword, t.operatorKeyword, t.modifier], color: '#c4fa30' }, { tag: [t.string, t.special(t.string)], color: '#ffc661' }, { tag: [t.number, t.bool, t.null, t.atom], color: '#ff9d66' },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], color: '#67d0ff' }, { tag: [t.className, t.typeName], color: '#d59bff' }, { tag: t.comment, color: '#92929b', fontStyle: 'italic' }, { tag: [t.operator, t.punctuation], color: '#c9c9d1' },
  ])),
];

function Editor({ lang, value, onChange, onRun }) {
  const box = useRef(null), cb = useRef({});
  cb.current = { onChange, onRun };
  useEffect(() => {
    const view = new EditorView({
      doc: value, parent: box.current,
      extensions: [
        keymap.of([{ key: 'Mod-Enter', run: () => { cb.current.onRun(); return true; } }, indentWithTab]), basicSetup,
        dark, lang === 'python' ? python() : javascript(), indentUnit.of(lang === 'python' ? '    ' : '  '),
        EditorView.contentAttributes.of({ 'aria-label': 'Your code' }),
        EditorView.updateListener.of((u) => { if (u.docChanged) cb.current.onChange(u.state.doc.toString()); }),
      ],
    });
    return () => view.destroy();
  }, [lang]); // remounted by key when the problem or starter changes
  return <div ref={box} className="editor h-[22rem] overflow-hidden rounded-2xl sm:h-[27rem]" />;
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
    <section className="ticket-top mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5" aria-label="Timed set">
      {over ? <span className="font-semibold">{set.solved.length} of {set.ids.length} solved</span> : <Timer deadline={set.deadline} onEnd={() => redraw((n) => n + 1)} className="text-3xl" />}
      <span className="flex flex-1 flex-wrap gap-1.5">
        {set.ids.map((id) => { const p = PROBLEMS.find((x) => x.id === id), ok = set.solved.includes(id); return <a key={id} href={`#/code/${p.slug}`} className={`chip min-h-10 ${ok ? 'bg-lime text-ink' : 'bg-white/12 text-white hover:bg-white/20'}`}>{ok && <Check size={16} strokeWidth={3} aria-hidden="true" />}{p.title}<span className="sr-only">{ok ? 'solved' : 'not solved'}</span></a>; })}
      </span>
      <button className="chip min-h-10 bg-white text-ink" onClick={() => setSet(null)}>{over ? 'Close' : 'End set'}</button>
    </section>
  );
}

function List({ solved, set, setSet, startSet }) {
  const [level, setLevel] = useState('All'), ref = useRef(null);
  useEnter(ref);
  const list = PROBLEMS.filter((p) => level === 'All' || p.level === level);
  return (
    <div ref={ref} className="page">
      <Head title="Coding round" back="#/" />
      <SetBar set={set} setSet={setSet} />
      <div className="mt-6 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="grid gap-4 lg:sticky lg:top-8">
          <Ticket className="from-right" label="Timed set" chip="3 problems" note={<Trend dark>{['Easy, medium, hard', 'one of each']}</Trend>}
            actions={<button onClick={startSet}><Clock size={20} aria-hidden="true" />{set ? 'Start a new set' : 'Start timed set'}</button>}><Num main={SET_MINUTES} rest=":00" /></Ticket>
          <ul className="grid grid-cols-3 gap-2.5">{Object.entries(LEVELS).map(([l, color]) => { const all = PROBLEMS.filter((p) => p.level === l); return <li key={l} className="card rise p-3.5 sm:p-4"><span className="flex items-center gap-2 text-[0.9375rem] font-medium"><span className="size-3 rounded-full" style={{ background: color }} />{l}</span><p className="num mt-2.5 text-2xl">{all.filter((p) => solved.includes(p.id)).length}<small className="!text-[0.66em]">/{all.length}<span className="sr-only"> solved</span></small></p></li>; })}</ul>
          <p className="rise px-1 text-[0.9375rem] text-soft">Problems solved at each level. Write Python or JavaScript: your code runs in this browser, and drafts are saved on this device.</p>
        </div>
        <section aria-label="Problems">
          <div className="rise"><Segmented name="plevel" label="Difficulty" value={level} onChange={setLevel} options={['All', 'Easy', 'Medium', 'Hard'].map((l) => [l, l])} /></div>
          <ul className="mt-4 grid gap-2">
            {list.map((p) => { const ok = solved.includes(p.id); return <li key={p.id} className="rise"><a href={`#/code/${p.slug}`} className="item"><Disc color={ok ? 'var(--color-ink)' : LEVELS[p.level]} Icon={ok ? Check : CodeXml} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.title}</span><span className="block truncate text-[0.9375rem] text-soft">{p.topic}</span></span><span className={`font-medium ${ok ? 'text-ok' : 'text-soft'}`}>{ok ? 'Solved' : p.level}</span></a></li>; })}
          </ul>
        </section>
      </div>
    </div>
  );
}

const Fold = ({ title, children }) => <details className="card group"><summary className="flex min-h-14 items-center justify-between gap-4 px-5 font-medium marker:content-none">{title}<ChevronDown size={20} className="transition-transform group-open:rotate-180" aria-hidden="true" /></summary><div className="px-5 pb-5">{children}</div></details>;

function Problem({ p, onSolved, set, setSet }) {
  const [lang, setLang] = useState(load('lang', 'python'));
  const [drafts, setDrafts] = useState(() => load(`code.${p.id}`, {}));
  const [rev, setRev] = useState(0), [out, setOut] = useState(null), [busy, setBusy] = useState(false);
  const { run, stage } = useRunner(), result = useRef(null), page = useRef(null);
  useEnter(page);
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
  const pick = (k) => { setLang(k); save('lang', k); setOut(null); };
  const all = out?.rows && out.passed === out.rows.length;
  return (
    <div ref={page} className="page">
      <header className="from-right flex items-center gap-3.5 pt-5 sm:pt-8"><a href="#/code" className="round" aria-label="All problems"><ChevronLeft size={21} /></a><h1 className="min-w-0 flex-1 leading-tight">{p.title}</h1><span className="chip text-ink" style={{ background: `color-mix(in oklab, ${LEVELS[p.level]}, #fff 62%)` }}>{p.level}</span></header>
      <SetBar set={set} setSet={setSet} />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
        <div className="grid min-w-0 gap-3">
          <section className="card from-right p-5 sm:p-7">
            <Rich text={p.text} className="text-[1.125rem]" />
            {p.tests.slice(0, 2).map(([args, want], i) => <div key={i} className="mt-3 overflow-x-auto rounded-2xl bg-shell px-4 py-3 font-mono text-[0.9375rem] tracking-normal" tabIndex={0}><div>{p.fn}({args.map(show).join(', ')})</div><div className="text-soft">returns {show(want)}</div></div>)}
            <p className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[0.9375rem]"><span className="text-soft">{p.topic}</span><a className="link inline-flex items-center gap-1.5" href={`https://leetcode.com/problems/${p.slug}/`} target="_blank" rel="noreferrer">Similar on LeetCode<ExternalLink size={15} aria-hidden="true" /></a></p>
          </section>
          <div className="rise grid gap-2" key={p.id}>
            <Fold title="Show a hint"><p>{p.hint}</p></Fold>
            <Fold title="Show the solution"><p>{p.why}</p><pre className="mt-3 overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-sm leading-relaxed tracking-normal text-white" tabIndex={0}>{lang === 'python' ? p.py : p.js}</pre></Fold>
          </div>
        </div>
        <div className="min-w-0">
          <section className="rise" aria-label="Code editor">
            <div className="ticket-top px-3 pt-3 pb-4 sm:px-4 sm:pt-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <Segmented dark name="lang" label="Language" value={lang} onChange={pick} options={Object.entries(LANGS)} />
                <button className="chip min-h-11 bg-white/10 text-white hover:bg-white/20" onClick={() => { write(starter(p, lang)); setRev(rev + 1); setOut(null); }}><RotateCcw size={16} aria-hidden="true" />Reset</button>
              </div>
              <Editor key={`${p.id}${lang}${rev}`} lang={lang} value={code} onChange={write} onRun={go_} />
            </div>
            <div className="stub"><button onClick={go_} disabled={busy}><Play size={19} fill="currentColor" aria-hidden="true" />{busy ? stage || 'Running…' : 'Run tests'}</button><a href={`#/code/${next.slug}`}>Next problem<ArrowRight size={19} aria-hidden="true" /></a></div>
          </section>
          <p className="mt-3 hidden text-center text-[0.875rem] text-soft lg:block">Ctrl or Cmd + Enter runs the tests</p>
          <div ref={result} className="mt-4 scroll-mb-32" aria-live="polite">
            {out?.fatal && <div className="note"><p className="font-semibold text-bad">The code did not run</p><pre className="mt-1 font-mono text-[0.9375rem] tracking-normal whitespace-pre-wrap">{out.fatal}</pre></div>}
            {out?.rows && (
              <div className="card p-4 sm:p-5">
                <p className={`flex items-center gap-3 text-xl font-semibold tracking-[-0.03em] ${all ? 'text-ok' : 'text-bad'}`}><Disc color={all ? 'var(--color-green)' : 'var(--color-bad)'} Icon={all ? Check : X} className="!size-10" />{all ? `All ${out.passed} tests passed` : `${out.passed} of ${out.rows.length} tests passed`}</p>
                <ul className="mt-4 grid gap-1.5">{out.rows.map((r, i) => (
                  <li key={i} className={`flex items-start gap-3 rounded-2xl px-4 py-2.5 font-mono text-[0.875rem] tracking-normal ${r.ok ? 'bg-okwash' : 'bg-badwash'}`}>
                    {r.ok ? <Check size={17} strokeWidth={3} className="mt-0.5 shrink-0 text-ok" aria-label="Passed" /> : <X size={17} strokeWidth={3} className="mt-0.5 shrink-0 text-bad" aria-label="Failed" />}
                    <div className="min-w-0 break-words">{p.fn}({r.args.map(show).join(', ')}){!r.ok && <div className="mt-1">{r.error ? <span className="text-bad">{r.error}</span> : <>got {show(r.got)}, expected {show(r.want)}</>}</div>}</div>
                  </li>
                ))}</ul>
                {all && <a className="btn-ink mt-4 w-full" href={`#/code/${next.slug}`}><span className="truncate">Next: {next.title}</span><ArrowRight size={19} className="shrink-0" aria-hidden="true" /></a>}
              </div>
            )}
            {out?.log?.length > 0 && <div className="card mt-3 p-5"><p className="font-medium">Printed output</p><pre className="mt-2 max-h-48 overflow-auto rounded-2xl bg-shell p-4 font-mono text-sm tracking-normal" tabIndex={0}>{out.log.join('\n')}</pre></div>}
          </div>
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
  return p ? <Problem key={p.id} {...{ p, onSolved, set, setSet }} /> : <List {...{ solved, set, setSet, startSet }} />;
}

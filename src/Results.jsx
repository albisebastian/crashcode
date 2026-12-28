import { useEffect, useRef, useState } from 'react';
import { BookOpenText, Check, ClipboardList, Minus, RotateCcw, Trash2, X } from 'lucide-react';
import { api, attempts, average, clock, go, MODE, save } from './lib.js';
import { calm, useEnter } from './motion.js';
import { subject } from './subjects.js';
import { Bars, BubbleSheet, Dialog, Disc, Fault, Head, LETTERS, Num, Rich, Roll, Segmented, Ticket, Trend, Wait } from './ui.jsx';

const percent = (a) => Math.round(a.score / a.total * 100);
const LEVELS = [['basic', 'Basic', 'var(--color-green)'], ['intermediate', 'Intermediate', 'var(--color-amber)'], ['advanced', 'Advanced', 'var(--color-fire)', true]];
const DARK = ['ink', 'blue', 'indigo', 'violet', 'fire'].map((n) => `var(--color-${n})`);
const Missing = () => <div className="page"><Head title="Round not found" back="#/results" /><p className="mt-10 text-center text-soft">It may have been cleared from this device. <a className="link text-ink" href="#/results">See your results</a></p></div>;

export function Score({ id }) {
  const a = attempts().find((x) => x.id === id), ref = useRef(null);
  useEnter(ref);
  if (!a) return <Missing />;
  const wrong = a.total - a.score - a.skipped, study = /^(paper|study)-/.test(a.track);
  return (
    <div ref={ref} className="page">
      <Head title={a.label} back="#/results" sub={`${MODE[a.mode]} round`} />
      <div className="mx-auto mt-6 grid max-w-4xl items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <Ticket className="from-right" label="Your score" chip={`${clock(a.seconds)} taken`} note={<Trend dark>{[`${percent(a)}%`, 'correct']}</Trend>}
          actions={<><a href={`#/sheet/${a.id}`}><ClipboardList size={20} aria-hidden="true" />Answer sheet</a><a href={/^(mock|blu-)/.test(a.track) ? '#/private' : study ? '#/study' : '#/'}>{study ? <BookOpenText size={19} aria-hidden="true" /> : <RotateCcw size={19} aria-hidden="true" />}{study ? 'Study' : 'New round'}</a></>}>
          <Num main={a.score} rest={`/${a.total}`} className="text-[6.5rem]" />
        </Ticket>
        <section className="card rise p-5 sm:p-6" aria-labelledby="levels">
          <h2 id="levels" className="mb-4 !text-lg">Correct by level</h2>
          <Bars label="Correct by level" items={LEVELS.filter(([l]) => a.levels[l]).map(([l, name, color, light]) => { const [ok, all] = a.levels[l]; return { name, color, light, value: ok / all * 100, text: `${ok}/${all}` }; })} />
        </section>
        <ul className="grid grid-cols-3 gap-2.5 lg:col-span-2">
          {[['Correct', a.score, 'var(--color-green)', Check], ['Incorrect', wrong, 'var(--color-bad)', X], ['Blank', a.skipped, '#8b8d98', Minus]].map(([name, n, color, Icon]) => (
            <li key={name} className="card rise p-3.5 sm:p-5"><div className="flex flex-wrap items-center gap-2.5"><Disc color={color} Icon={Icon} className="!size-9 sm:!size-10" /><span className="text-[0.9375rem] font-medium">{name}</span></div><p className="num mt-3 text-3xl"><Roll value={n} /></p></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Sheet({ id }) {
  const a = attempts().find((x) => x.id === id), ref = useRef(null);
  const [rows, setRows] = useState(null), [fault, setFault] = useState(''), [show, setShow] = useState('all');
  const fetchRows = () => { if (!a) return; setFault(''); api('grade', { ids: a.ids, choices: a.choices }).then((r) => setRows(r.results), (e) => (e.status === 401 ? go('private', true) : setFault(e.message))); };
  useEffect(fetchRows, [id]);
  useEnter(ref, [!!rows]);
  if (!a) return <Missing />;
  if (!rows) return fault ? <div className="page pt-24"><Fault retry={fetchRows}>{fault}</Fault></div> : <Wait text="Marking your sheet" />;
  const test = { all: () => true, wrong: (q) => q.choice !== null && !q.correct, blank: (q) => q.choice === null, right: (q) => q.correct };
  const tabs = [['all', 'All'], ['wrong', 'Wrong'], ['blank', 'Blank'], ['right', 'Right']].map(([k, n]) => { const c = rows.filter(test[k]).length; return [k, <>{n} <span className="opacity-60">{c}</span></>, !c]; });
  const state = (i, j) => (j === rows[i].answer ? 'right' : j === rows[i].choice ? 'wrong' : '');
  const jump = (i) => { setShow('all'); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`q${i}`)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }))); };
  return (
    <div ref={ref} className="page">
      <Head title="Answer sheet" back={`#/score/${a.id}`} sub={`${a.label}, ${a.score} of ${a.total} correct`} />
      <div className={`mt-6 grid items-start gap-4 lg:gap-8 ${rows.length > 20 ? 'lg:grid-cols-[24rem_minmax(0,1fr)]' : 'lg:grid-cols-[19rem_minmax(0,1fr)]'}`}>
        <aside className="card from-right p-3 lg:sticky lg:top-8 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto" aria-label="Marked bubbles"><BubbleSheet count={rows.length} state={state} onPick={jump} /></aside>
        <div className="min-w-0">
          <div className="rise"><Segmented name="show" label="Show" value={show} onChange={setShow} options={tabs} /></div>
          <div className="mt-4 grid gap-4">
            {rows.map((q, i) => test[show](q) && (
              <article key={q.id} id={`q${i}`} className={`card p-5 sm:p-7 ${i < 3 ? 'rise' : ''}`}>
                <div className="flex items-center gap-3">
                  <Disc track={q.id.split('.')[0]} className="!size-10" />
                  <div className="min-w-0 flex-1 leading-tight"><h2 className="!text-[1.0625rem] !tracking-[-0.02em]">Question {i + 1}</h2><p className="truncate text-[0.9375rem] text-soft">{q.topic}, {q.level}</p></div>
                  <span className={`chip ${q.correct ? 'bg-okwash text-ok' : q.choice === null ? '' : 'bg-badwash text-bad'}`}>{q.correct ? 'Correct' : q.choice === null ? 'Left blank' : 'Incorrect'}</span>
                </div>
                <Rich text={q.text} className="mt-4 text-[1.1875rem] leading-normal font-medium" />
                <ul className="mt-4 grid gap-1">
                  {q.options.map((o, j) => {
                    const s = state(i, j);
                    return <li key={j} data-state={s} className={`flex items-start gap-3 rounded-[1.5rem] p-1.5 pr-4 ${s === 'right' ? 'bg-okwash' : s === 'wrong' ? 'bg-badwash' : ''}`}><span className="letter !size-9 !text-[0.9375rem]">{s === 'right' ? <Check size={18} strokeWidth={2.75} aria-label={`${LETTERS[j]}, correct answer`} /> : s === 'wrong' ? <X size={18} strokeWidth={2.75} aria-label={`${LETTERS[j]}, incorrect`} /> : LETTERS[j]}</span><Rich text={o} className="min-w-0 flex-1 self-center" />{j === q.choice && <span className="shrink-0 self-center text-[0.875rem] font-medium">Your answer</span>}</li>;
                  })}
                </ul>
                <div className="mt-4 rounded-[1.5rem] bg-shell p-4 sm:px-5"><p className="font-semibold">Why</p><Rich text={q.why} className="mt-0.5" /></div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Results() {
  const [all, setAll] = useState(attempts), [ask, setAsk] = useState(false), [mode, setMode] = useState('all');
  const ref = useRef(null);
  useEnter(ref, [!!all.length]);
  if (!all.length) return (
    <div ref={ref} className="page">
      <Head title="Results" />
      <div className="mx-auto mt-6 max-w-md"><Ticket className="from-right" label="Average score" chip="0 rounds" note={<Trend dark>{['Nothing here yet.', 'Finish a round to see it']}</Trend>} actions={<a href="#/">Choose a round</a>}><Num main="0" rest=".0%" /></Ticket></div>
    </div>
  );
  const list = all.filter((a) => mode === 'all' || a.mode === mode), [whole, part] = average(list).split('.');
  const recent = list.slice(0, 4).reverse(), day = (a) => new Date(a.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const groups = Object.values(list.reduce((m, a) => { (m[a.track] ||= { track: a.track, name: a.label, rounds: [] }).rounds.push(a); return m; }, {}));
  const some = (m) => !all.some((a) => a.mode === m);
  return (
    <div ref={ref} className="page">
      <Head title="Results" back="#/" right={<button className="round" onClick={() => setAsk(true)} aria-label="Clear results"><Trash2 size={19} /></button>} />
      <div className="mt-6 grid items-start gap-x-12 gap-y-8 lg:grid-cols-2">
        <div>
          <div className="from-right"><Segmented name="mode" label="Rounds shown" value={mode} onChange={setMode} options={[['all', 'All rounds'], ['unseen', 'Unseen', some('unseen')], ['seen', 'Seen', some('seen')]]} /></div>
          <div className="rise mt-7 text-center"><p>Average score</p><p className="mt-1"><Num main={whole} rest={`.${part}%`} className="text-[5rem] sm:text-[5.75rem]" /></p><div className="mt-2"><Trend>{[`${list.length} ${list.length === 1 ? 'round' : 'rounds'}`, 'finished']}</Trend></div></div>
          <section className="card rise mt-6 p-5 sm:p-6" aria-labelledby="recent">
            <p id="recent" className="text-[0.9375rem]">{recent.length > 1 ? `Last ${recent.length} rounds` : 'Last round'}</p>
            <p className="mb-4 text-[1.375rem] font-semibold tracking-[-0.03em]"><Roll value={average(recent)} />% correct</p>
            <Bars key={mode} label="Score of recent rounds" items={recent.map((a) => { const { color } = subject(a.track); return { name: day(a), color, light: DARK.includes(color), value: percent(a), text: `${percent(a)}%` }; })} />
          </section>
        </div>
        <div className="grid gap-8">
          <section aria-labelledby="by">
            <div className="rise mb-3.5 flex items-baseline justify-between"><h2 id="by">Score by subject</h2><span className="text-[0.9375rem] text-soft">{groups.length} {groups.length === 1 ? 'subject' : 'subjects'}</span></div>
            <ul className="grid grid-cols-2 gap-2.5">
              {groups.map((g) => <li key={g.track} className="card rise p-3.5 sm:p-4"><div className="flex items-center gap-2.5"><Disc track={g.track} className="!size-10" /><span className="line-clamp-2 min-w-0 flex-1 text-[0.9375rem] leading-tight font-semibold" style={{ color: `color-mix(in oklab, ${subject(g.track).color}, #000 38%)` }}>{g.name}</span></div><p className="mt-3 flex items-baseline justify-between"><span className="text-2xl font-bold tracking-[-0.03em]"><Roll value={average(g.rounds)} />%</span><span className="text-[0.875rem] text-soft">{g.rounds.length} {g.rounds.length === 1 ? 'round' : 'rounds'}</span></p></li>)}
            </ul>
          </section>
          <section aria-labelledby="every">
            <h2 id="every" className="rise mb-3.5">All rounds</h2>
            <ul className="grid gap-2">
              {list.map((a) => <li key={a.id} className="rise"><a href={`#/score/${a.id}`} className="item"><Disc track={a.track} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{a.label}</span><span className="block truncate text-[0.9375rem] text-soft">{day(a)}, {MODE[a.mode].toLowerCase()}, {clock(a.seconds)}</span></span><span className={`text-lg font-semibold tabular-nums ${percent(a) >= 60 ? 'text-ok' : ''}`}>{a.score}/{a.total}</span></a></li>)}
            </ul>
          </section>
        </div>
      </div>
      <Dialog open={ask} onClose={() => setAsk(false)} label="Clear results">
        <h2>Clear all results?</h2><p className="mt-2 text-soft">This removes {all.length === 1 ? 'your saved round' : `all ${all.length} saved rounds`} from this device. You cannot undo it.</p>
        <div className="mt-6 grid gap-2.5"><button className="btn-bad" onClick={() => { save('attempts', null); setAll([]); setAsk(false); }}>Clear results</button><button className="btn-plain" onClick={() => setAsk(false)}>Keep them</button></div>
      </Dialog>
    </div>
  );
}

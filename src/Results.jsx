import { useEffect, useRef, useState } from 'react';
import { api, attempts, clock, go, MODE, save } from './lib.js';
import { calm, gsap, useMotion } from './motion.js';
import { BubbleSheet, Dialog, Fault, LETTERS, Rich, Wait } from './ui.jsx';

const Missing = () => <div className="page py-14"><h1>Round not found</h1><p className="mt-4">It may have been cleared from this device. <a className="link" href="#/results">See your results</a></p></div>;

export function Score({ id }) {
  const a = attempts().find((x) => x.id === id);
  const ref = useRef(null), num = useRef(null);
  useMotion(ref, () => {
    if (!a) return;
    const v = { n: 0 };
    gsap.to(v, { n: a.score, duration: Math.min(1.1, 0.3 + a.score * 0.05), ease: 'power2.out', onUpdate: () => { if (num.current) num.current.textContent = Math.round(v.n); } });
    gsap.from('.bar', { scaleX: 0, transformOrigin: 'left', duration: 0.7, stagger: 0.08, delay: 0.15 });
  }, [id]);
  if (!a) return <Missing />;
  const pct = Math.round(a.score / a.total * 100);
  return (
    <div ref={ref} className="page py-12 sm:py-16">
      <h1 className="!text-2xl">{a.label}</h1>
      <p className="mt-6 leading-none font-light tracking-tighter" aria-label={`You scored ${a.score} out of ${a.total}`}>
        <span ref={num} className="text-[clamp(6rem,24vw,13rem)] text-blue">{a.score}</span><span className="text-[clamp(2.5rem,9vw,5rem)]"> / {a.total}</span>
      </p>
      <p className="mt-6 text-lg">{pct}% correct in {clock(a.seconds)}{a.skipped ? `, with ${a.skipped} left blank` : ''}.</p>
      <div className="mt-10 grid max-w-2xl gap-5">
        {['basic', 'intermediate', 'advanced'].filter((l) => a.levels[l]).map((l) => (
          <div key={l}>
            <div className="mb-1.5 flex justify-between"><span className="capitalize">{l}</span><span className="font-mono text-base">{a.levels[l][0]}/{a.levels[l][1]}</span></div>
            <div className="h-1.5 bg-line"><div className="bar h-full bg-blue" style={{ width: `${a.levels[l][0] / a.levels[l][1] * 100}%` }} /></div>
          </div>
        ))}
      </div>
      <div className="mt-12 flex flex-wrap gap-3">
        <a className="btn-blue" href={`#/sheet/${a.id}`}>See answer sheet</a>
        <a className="btn-line" href={/^(mock|blu-)/.test(a.track) ? '#/private' : '#/'}>New round</a>
      </div>
    </div>
  );
}

export function Sheet({ id }) {
  const a = attempts().find((x) => x.id === id);
  const [rows, setRows] = useState(null), [fault, setFault] = useState(''), [show, setShow] = useState('all');
  const fetchRows = () => { if (!a) return; setFault(''); api('grade', { ids: a.ids, choices: a.choices }).then((r) => setRows(r.results), (e) => (e.status === 401 ? go('private', true) : setFault(e.message))); };
  useEffect(fetchRows, [id]);
  if (!a) return <Missing />;
  if (!rows) return fault ? <div className="page py-12"><Fault retry={fetchRows}>{fault}</Fault></div> : <Wait text="Marking your sheet" />;
  const test = { all: () => true, wrong: (q) => q.choice !== null && !q.correct, blank: (q) => q.choice === null, right: (q) => q.correct };
  const tabs = [['all', 'All'], ['wrong', 'Incorrect'], ['blank', 'Blank'], ['right', 'Correct']].map(([k, n]) => [k, n, rows.filter(test[k]).length]).filter(([k, , c]) => k === 'all' || c);
  const state = (i, j) => (j === rows[i].answer ? 'right' : j === rows[i].choice ? 'wrong' : '');
  const jump = (i) => { setShow('all'); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`q${i}`)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }))); };
  return (
    <div className="page py-10 sm:py-14">
      <a href={`#/score/${a.id}`} className="link">Back to score</a>
      <h1 className="mt-4">Answer sheet</h1>
      <p className="mt-3 text-soft">{a.label}, {a.score} of {a.total} correct</p>
      <div className={`mt-8 grid items-start gap-12 ${rows.length > 20 ? 'lg:grid-cols-[23rem_minmax(0,1fr)]' : 'lg:grid-cols-[14rem_minmax(0,1fr)]'}`}>
        <aside className="sheet p-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto" aria-label="Marked bubbles"><BubbleSheet count={rows.length} state={state} onPick={jump} /></aside>
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap gap-x-6 border-b border-line" role="group" aria-label="Filter">
            {tabs.map(([k, n, c]) => <button key={k} aria-pressed={show === k} onClick={() => setShow(k)} className="-mb-px min-h-11 border-b-2 border-transparent font-normal text-soft hover:text-ink aria-pressed:border-blue aria-pressed:text-ink">{n} <span className="font-mono text-sm">{c}</span></button>)}
          </div>
          {rows.map((q, i) => test[show](q) && (
            <article key={q.id} id={`q${i}`} className="border-b border-line py-8">
              <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
                <h2 className="!text-[1.0625rem] !font-normal">Question {i + 1}</h2>
                <span className={`font-normal ${q.correct ? 'text-ok' : q.choice === null ? 'text-soft' : 'text-bad'}`}>{q.correct ? 'Correct' : q.choice === null ? 'Left blank' : 'Incorrect'}</span>
              </div>
              <Rich text={q.text} className="mt-3 text-xl leading-normal" />
              <ul className="mt-5 grid gap-2">
                {q.options.map((o, j) => {
                  const s = state(i, j);
                  return <li key={j} data-state={s} className={`flex items-start gap-3 px-3 py-2 ${s === 'right' ? 'bg-okwash' : s === 'wrong' ? 'bg-badwash' : ''}`}><span className="bubble !size-7"><span>{LETTERS[j]}</span></span><Rich text={o} className="min-w-0 flex-1" />{j === q.choice && <span className="shrink-0 text-[0.9375rem] font-normal">Your answer</span>}</li>;
                })}
              </ul>
              <div className="mt-4 border-l-2 border-blue pl-4"><Rich text={q.why} /></div>
              <p className="mt-3 text-sm text-soft">{q.topic}, {q.level}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Results() {
  const [list, setList] = useState(attempts), [ask, setAsk] = useState(false);
  return (
    <div className="page py-10 sm:py-14">
      <h1>Your results</h1>
      {!list.length ? <p className="mt-6 text-lg">No finished rounds yet. <a className="link" href="#/">Start one</a></p> : (
        <>
          <ul className="mt-8 border-b border-line">
            {list.map((a) => (
              <li key={a.id}><a href={`#/score/${a.id}`} className="flex items-center gap-5 border-t border-line px-2 py-4 transition-colors hover:bg-white">
                <span className="w-16 shrink-0 text-3xl tabular-nums">{Math.round(a.score / a.total * 100)}<span className="text-base">%</span></span>
                <span className="min-w-0 flex-1"><span className="block font-normal">{a.label}</span><span className="block text-[0.9375rem] text-soft">{MODE[a.mode]}, {a.score} of {a.total}, {new Date(a.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span></span>
                <span className="font-mono text-base text-soft">{clock(a.seconds)}</span>
              </a></li>
            ))}
          </ul>
          <button className="btn-text mt-6 -ml-3" onClick={() => setAsk(true)}>Clear results</button>
          <Dialog open={ask} onClose={() => setAsk(false)} label="Clear results">
            <h2>Clear all results?</h2><p className="mt-3">This removes {list.length === 1 ? 'your saved round' : `all ${list.length} saved rounds`} from this device. You cannot undo it.</p>
            <div className="mt-6 flex flex-wrap gap-3"><button className="btn bg-bad text-white" onClick={() => { save('attempts', null); setList([]); setAsk(false); }}>Clear results</button><button className="btn-line" onClick={() => setAsk(false)}>Keep them</button></div>
          </Dialog>
        </>
      )}
    </div>
  );
}

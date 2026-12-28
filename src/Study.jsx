import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpenText, Calculator, Check, ChevronRight, KeyRound, Lightbulb, Monitor, Percent, Play, Puzzle, ScanSearch, Shapes, Terminal, Timer as Clock, Zap } from 'lucide-react';
import { api, attempts, go, load, save, startRound } from './lib.js';
import { LESSONS, PAPERS } from './lessons.js';
import { calm, useEnter } from './motion.js';
import { Disc, Fault, Head, Num, Rich, Ticket, Trend } from './ui.jsx';

const LOOK = { 'Start here': ['fire', BookOpenText], Logic: ['indigo', Puzzle], Aptitude: ['green', Percent], Advanced: ['blue', Shapes], 'Critical thinking': ['amber', Lightbulb], 'Computer basics': ['sky', Monitor], Programming: ['violet', Terminal], 'Attention to detail': ['mint', ScanSearch] };
const GROUPS = [...new Set(LESSONS.map((l) => l.group))];
const slug = (g) => g.toLowerCase().replace(/\W+/g, '-');
const best = (track) => { const s = attempts().filter((a) => a.track === track).map((a) => Math.round(a.score / a.total * 100)); return s.length ? Math.max(...s) : null; };
const Badge = ({ group }) => <Disc color={`var(--color-${LOOK[group][0]})`} Icon={LOOK[group][1]} />;
const Best = ({ score }) => <span className={`text-lg font-semibold tabular-nums ${score >= 60 ? 'text-ok' : ''}`}><span className="sr-only">Best score </span>{score}%</span>;

function useStart() {
  const [busy, setBusy] = useState(false), [fault, setFault] = useState('');
  const start = async (params, label) => { setBusy(true); setFault(''); try { await startRound(params, label); } catch (e) { setFault(e.message); setBusy(false); } };
  return { busy, fault, start };
}

// 'open', 'locked' or 'none'. Null while loading.
function useBank() {
  const [bank, setBank] = useState(null);
  const check = () => api('home').then((d) => setBank(d.bank), () => setBank('none'));
  useEffect(() => { check(); }, []);
  return [bank, check];
}

function BankDoor({ onOpen }) {
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [fault, setFault] = useState('');
  const open = async (e) => { e.preventDefault(); setBusy(true); setFault(''); try { await api('bank/unlock', { code }); onOpen(); } catch (err) { setFault(err.message); setBusy(false); } };
  return (
    <form id="bank" onSubmit={open} className="card p-5 sm:p-6">
      <div className="flex items-center gap-3.5"><Disc color="var(--color-amber)" Icon={KeyRound} /><div className="min-w-0"><h2 className="!text-lg">Open the question bank</h2><p className="text-[0.9375rem] text-soft">1,050 more questions, explained</p></div></div>
      <label className="mt-4 block"><span className="sr-only">Code</span><input className="field uppercase placeholder:normal-case" placeholder="Your code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} required /></label>
      {fault && <p role="alert" className="mt-2.5 text-center font-medium text-bad">{fault}</p>}
      <button className="btn-ink mt-2.5 w-full" disabled={busy}>{busy ? 'Opening…' : <>Open<ArrowRight size={19} aria-hidden="true" /></>}</button>
      <p className="mt-3 text-center text-[0.875rem] text-soft">You type it once on this device.</p>
    </form>
  );
}

function Block({ b }) {
  if (b.h) return <h2 className="mt-8 px-2">{b.h}</h2>;
  if (b.p) return <Rich text={b.p} className="px-2" />;
  if (b.steps) return <ol className="card grid gap-3 p-5 sm:p-6">{b.steps.map((x, i) => <li key={x} className="flex gap-3.5"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-[0.875rem] font-semibold text-white" aria-hidden="true">{i + 1}</span><Rich text={x} className="min-w-0 flex-1" /></li>)}</ol>;
  if (b.list) return <ul className="grid list-disc gap-2 pr-2 pl-7 marker:text-fire">{b.list.map((x) => <li key={x}><Rich text={x} /></li>)}</ul>;
  if (b.tip) return <div className="rounded-[1.5rem] bg-okwash px-5 py-3.5"><strong>Tip</strong><Rich text={b.tip} /></div>;
  if (b.trap) return <div className="note"><strong>Watch out</strong><Rich text={b.trap} /></div>;
  if (b.table) {
    const [head, ...rows] = b.table;
    return (
      <div className="card overflow-x-auto" tabIndex={0} role="group" aria-label={`Table: ${head.join(', ')}`}>
        <table className="w-full text-left text-base">
          <thead><tr className="bg-ink text-white">{head.map((x, i) => <th key={i} scope="col" className="px-3.5 py-3 font-medium first:pl-5 last:pr-5"><Rich text={x} /></th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.join()} className="border-t border-line first:border-t-0">{r.map((x, i) => <td key={i} className="px-3.5 py-3 align-top first:pl-5 last:pr-5 [&_code]:whitespace-nowrap"><Rich text={x} /></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  const { q, steps, a } = b.ex;
  return (
    <div className="card p-5 sm:p-6">
      <span className="chip bg-lime">Worked example</span>
      <Rich text={q} className="mt-3 text-[1.125rem] font-medium" />
      <details className="group mt-2">
        <summary className="link inline-block min-h-11 py-2.5 marker:content-none"><span className="group-open:hidden">Try it, then show the working</span><span className="hidden group-open:inline">Hide the working</span></summary>
        <ol className="mt-1 grid list-decimal gap-2 pl-6 marker:font-semibold">{steps.map((x) => <li key={x} className="pl-1"><Rich text={x} /></li>)}</ol>
        <div className="mt-4 rounded-[1.25rem] bg-okwash px-4 py-3"><span className="text-[0.9375rem] text-ok">Answer</span><Rich text={a} className="font-semibold" /></div>
      </details>
    </div>
  );
}

function Lesson({ lesson: l }) {
  const { busy, fault, start } = useStart();
  const [bank] = useBank(), ref = useRef(null);
  const [done, setDone] = useState(() => load('learned', []));
  const next = LESSONS[LESSONS.indexOf(l) + 1], learned = done.includes(l.key), score = best(`study-${l.key}`);
  const ready = l.topics || (l.bank && bank === 'open'), shut = !ready && l.bank && bank === 'locked';
  const toggle = () => { const d = learned ? done.filter((k) => k !== l.key) : [...done, l.key]; save('learned', d); setDone(d); };
  useEnter(ref);
  return (
    <article ref={ref} className="page">
      <Head title={l.title} back="#/study" sub={l.group} />
      <div className="mx-auto mt-6 grid max-w-3xl gap-4">
        <div className="from-right flex items-center gap-4 rounded-[2rem] bg-ink p-5 text-white sm:p-6"><Badge group={l.group} /><p className="min-w-0 flex-1 text-[1.125rem] leading-snug">{l.lead}</p></div>
        {l.blocks.map((b, i) => <Block key={i} b={b} />)}
        <section className="card mt-8 p-5 text-center sm:p-7" aria-label="What next">
          <h2>{ready ? 'Now practise it' : shut ? 'Practice is in the question bank' : 'Now try a paper'}</h2>
          <p className="mx-auto mt-2 max-w-[42ch] text-soft">{ready ? 'Up to 10 questions on this topic. Each answer is marked at once, with the reason.' : shut ? 'Open the bank on the Study page to practise this topic.' : '25 questions in 50 minutes, with answers explained at the end.'}{score !== null && ` Your best so far is ${score}%.`}</p>
          <Fault>{fault}</Fault>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {ready
              ? <button className="btn-ink" disabled={busy} onClick={() => start({ mode: 'seen', track: l.track, topics: l.topics, bank: l.bank, lesson: l.key }, l.title)}>Practise this topic</button>
              : shut ? <a className="btn-ink" href="#/study">Open the bank</a>
                : <button className="btn-ink" disabled={busy} onClick={() => start({ paper: 'starter' }, 'Starter paper')}>Start the starter paper</button>}
            <button className="btn-plain" aria-pressed={learned} onClick={toggle}>{learned && <Check size={19} aria-hidden="true" />}{learned ? 'Learned' : 'Mark as learned'}</button>
          </div>
        </section>
        {next && <a className="item" href={`#/study/${next.key}`}><Badge group={next.group} /><span className="min-w-0 flex-1"><span className="block text-[0.9375rem] text-soft">Next lesson</span><span className="block truncate font-medium">{next.title}</span></span><ChevronRight size={20} className="text-soft" aria-hidden="true" /></a>}
      </div>
    </article>
  );
}

export default function Study({ id }) {
  const lesson = LESSONS.find((l) => l.key === id);
  return lesson ? <Lesson key={id} lesson={lesson} /> : <Index />;
}

function Index() {
  const { busy, fault, start } = useStart();
  const [bank, check] = useBank(), ref = useRef(null);
  const open = load('round'), done = load('learned', []), count = LESSONS.filter((l) => done.includes(l.key)).length;
  useEnter(ref);
  return (
    <div ref={ref} className="page">
      <Head title="Study" sub="Learn it, then test it" />
      <Fault>{fault}</Fault>
      <div className="mt-6 grid items-start gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="grid gap-4">
          {open && <button className="item from-right" onClick={() => go('round')}><Disc color="var(--color-bad)" Icon={Play} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{open.label}</span><span className="block text-[0.9375rem] text-soft">Unfinished. A new round replaces it.</span></span><span className="font-semibold">Continue</span></button>}
          <Ticket className="from-right" label="Lessons learned" chip={bank === 'open' ? 'Bank open' : undefined} note={<Trend dark>{count === LESSONS.length ? ['All done.', 'Keep practising'] : [`${LESSONS.length - count} left.`, 'Start with the formulas']}</Trend>}
            actions={<><a href="#/study/formulas"><Calculator size={20} aria-hidden="true" />Formulas</a><a href="#/study/cheats"><Zap size={20} aria-hidden="true" />Cheat codes</a></>}>
            <Num main={count} rest={`/${LESSONS.length}`} />
          </Ticket>
          <section className="rise mt-3" aria-labelledby="papers">
            <h2 id="papers" className="mb-3.5">Mock papers</h2>
            <ul className="grid gap-2">
              {PAPERS.map((p) => {
                const score = best(`paper-${p.key}`);
                return <li key={p.key}><button className="item" disabled={busy} onClick={() => start({ paper: p.key }, p.name)} aria-label={`Start ${p.name.toLowerCase()}, ${p.n} questions, ${p.minutes} minutes`}><Disc color="var(--color-ink)" Icon={Clock} /><span className="min-w-0 flex-1"><span className="block font-medium">{p.name}</span><span className="block text-[0.9375rem] text-soft">{p.n} questions, {p.minutes} minutes. {p.about}</span></span>{score !== null ? <Best score={score} /> : <Play size={18} className="text-soft" aria-hidden="true" />}</button></li>;
              })}
            </ul>
          </section>
          {bank === 'locked' && <BankDoor onOpen={check} />}
        </div>
        <div className="min-w-0">
          <nav aria-label="Jump to" className="rise mb-7 flex flex-wrap gap-2">{GROUPS.map((g) => <button key={g} className="chip !min-h-11" onClick={() => document.getElementById(slug(g))?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })}>{g}</button>)}</nav>
          <div className="grid gap-9">
            {GROUPS.map((g) => (
              <section key={g} id={slug(g)} className="rise">
                <h2 className="mb-3.5">{g}</h2>
                <ul className="grid gap-2">
                  {LESSONS.filter((l) => l.group === g).map((l) => {
                    const score = best(`study-${l.key}`), ok = done.includes(l.key);
                    return <li key={l.key}><a className="item lesson" href={`#/study/${l.key}`}><Badge group={g} /><span className="min-w-0 flex-1"><span className="block font-medium">{l.title}</span><span className="block text-[0.9375rem] text-soft">{l.about}</span></span>{score !== null && <Best score={score} />}{ok ? <span className="text-ok"><Check size={20} strokeWidth={2.75} aria-label="Learned" /></span> : score === null && <ChevronRight size={20} className="text-soft" aria-hidden="true" />}</a></li>;
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Play, Plus } from 'lucide-react';
import { api, startRound } from './lib.js';
import { gsap, useEnter, useMotion } from './motion.js';
import { Counter, Fault, Head, Num, Segmented, Ticket, Trend, Wait } from './ui.jsx';

// A padlock in the same gold and black as the home screen's coin and tap
function LockArt() {
  const ref = useRef(null);
  useMotion(ref, () => { gsap.from('.shackle', { y: -26, duration: 0.6, delay: 0.55, ease: 'bounce.out' }); gsap.from('.hole', { rotation: -90, transformOrigin: '50% 40%', duration: 0.6, delay: 0.95 }); });
  return (
    <svg ref={ref} viewBox="0 0 220 220" className="rise mx-auto h-52 w-52" aria-hidden="true">
      <defs><linearGradient id="lockbody" x2="1" y2="1"><stop stopColor="#ffe27a" /><stop offset="1" stopColor="#ef9d0c" /></linearGradient><linearGradient id="bow" x1="0" x2="1"><stop stopColor="#0e0e0f" /><stop offset="0.3" stopColor="#7d7d84" /><stop offset="0.5" stopColor="#2c2c2f" /><stop offset="1" stopColor="#050505" /></linearGradient><radialGradient id="under"><stop stopColor="#1e2436" stopOpacity="0.32" /><stop offset="1" stopColor="#1e2436" stopOpacity="0" /></radialGradient></defs>
      <ellipse cx="110" cy="200" rx="96" ry="14" fill="url(#under)" />
      <path className="shackle" d="M66 104V72a44 44 0 0 1 88 0v32" fill="none" stroke="url(#bow)" strokeWidth="20" />
      <rect x="36" y="92" width="148" height="106" rx="30" fill="#d98704" /><rect x="36" y="90" width="148" height="102" rx="30" fill="url(#lockbody)" /><path d="M52 168 122 90M74 190l90-100" stroke="#fff" strokeOpacity="0.3" strokeWidth="9" />
      <g className="hole"><circle cx="110" cy="132" r="14" fill="#101010" /><path d="M104 136h12l5 30H99z" fill="#101010" /></g>
    </svg>
  );
}

function Door({ info, onOpen }) {
  const [code, setCode] = useState(''), [again, setAgain] = useState(''), [show, setShow] = useState(false), [fault, setFault] = useState(''), [busy, setBusy] = useState(false);
  const making = !info.configured, page = useRef(null);
  useEnter(page);
  const submit = async (e) => {
    e.preventDefault();
    if (making && code !== again) return setFault('The two passcodes do not match.');
    setBusy(true); setFault('');
    try { await api(`private/${making ? 'setup' : 'unlock'}`, { passcode: code }); onOpen(); } catch (err) { setFault(err.message); setBusy(false); setCode(''); setAgain(''); }
  };
  if (making && !info.canSetup) return <div ref={page} className="page"><Head title="Private room" back="#/" /><div className="mx-auto mt-8 max-w-sm text-center"><LockArt /><p className="rise mt-5 text-soft">{info.hosted ? 'This site has no private room yet. The owner can add one.' : 'No passcode is set yet. Open CrashCode on the computer that runs it to choose one.'}</p></div></div>;
  return (
    <div ref={page} className="page">
      <Head title="Private room" back="#/" />
      <div className="mx-auto mt-6 max-w-md text-center">
        <LockArt />
        <h2 className="rise mt-4 text-[2rem] !tracking-[-0.045em]">{making ? 'Choose your passcode' : 'Only You Get In'}</h2>
        <p className="rise mx-auto mt-2 max-w-[36ch] text-soft">{making ? 'It opens your private preparation room. Only a scrambled copy is kept, so nobody can look it up, including you. Pick one you will remember.' : 'Enter your passcode to open your preparation room.'}</p>
        <form onSubmit={submit} className="rise mt-6 grid gap-2.5 text-left">
          <label className="relative block"><span className="sr-only">Passcode{making && ', at least 6 characters'}</span><input className="field pr-16" placeholder={making ? 'Passcode, 6 characters or more' : 'Passcode'} type={show ? 'text' : 'password'} value={code} onChange={(e) => setCode(e.target.value)} autoComplete={making ? 'new-password' : 'current-password'} minLength={making ? 6 : 1} maxLength={100} required autoFocus />
            <button type="button" className="round absolute top-1/2 right-2 !size-10 -translate-y-1/2" onClick={() => setShow(!show)} aria-pressed={show} aria-label="Show passcode">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></label>
          {making && <label><span className="sr-only">Type it again</span><input className="field" placeholder="Type it again" type={show ? 'text' : 'password'} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required /></label>}
          {fault && <p role="alert" className="text-center font-medium text-bad">{fault}</p>}
          <button className="btn-ink mt-1" disabled={busy}>{busy ? 'Checking…' : <>{making ? 'Save and open' : 'Open'}<ArrowRight size={19} aria-hidden="true" /></>}</button>
        </form>
      </div>
    </div>
  );
}

function Room({ data, onLock }) {
  const { briefing: b, tracks } = data;
  const [fault, setFault] = useState(''), [busy, setBusy] = useState(false);
  const [key, setKey] = useState(tracks[0].key), [level, setLevel] = useState('mixed'), [count, setCount] = useState(10);
  const track = tracks.find((t) => t.key === key), page = useRef(null);
  useEnter(page);
  const run = async (params, label) => { setBusy(true); setFault(''); try { await startRound(params, label); } catch (e) { setFault(e.message); setBusy(false); } };
  // Not every private bank has questions at every level
  const pick = (k) => { setKey(k); if (!tracks.find((t) => t.key === k).available[level]) setLevel('mixed'); };
  return (
    <div ref={page} className="page">
      <Head title={b.title} back="#/" sub={b.role} right={<button className="round" onClick={onLock} aria-label="Lock the room"><Lock size={19} /></button>} />
      <Fault>{fault}</Fault>
      <div className="mt-6 grid gap-4 lg:grid-cols-2 lg:gap-6">
        {b.rounds.map((r) => (
          <div key={r.n} className="from-right">
            <Ticket label={`Round ${r.n}`} chip={`${r.n === 1 ? 40 : 20} questions`} note={<p className="font-semibold text-lime">{r.name}</p>}
              actions={<button disabled={busy} onClick={() => run({ mock: r.n }, `${b.label} ${r.n}`)}><Play size={19} fill="currentColor" aria-hidden="true" />Start mock</button>}><Num main={r.minutes} rest=":00" /></Ticket>
            <p className="mt-3 px-2 text-[0.9375rem] text-soft">{r.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-10">
          <section><h2 className="rise mb-3.5">On the day</h2><dl className="grid gap-2.5 sm:grid-cols-2">{b.tactics.map(([t, d], i) => <div key={t} className={`rise rounded-[1.75rem] p-5 ${['bg-lime', 'bg-blue text-white', 'bg-ink text-white', 'bg-amber'][i % 4]}`}><dt className="text-lg leading-tight font-semibold tracking-[-0.03em]">{t}</dt><dd className="mt-2 text-[0.9375rem]">{d}</dd></div>)}</dl></section>
          <section><h2 className="rise mb-3.5">What past candidates report</h2><ul className="grid gap-2">{b.reports.map((x) => <li key={x} className="item rise !px-5 !py-4">{x}</li>)}</ul><p className="rise mt-4 px-2 text-[0.9375rem] text-soft">{b.caveat} Sources: {b.sources.map(([n, u], i) => <span key={u}>{i > 0 && ', '}<a className="link" href={u} target="_blank" rel="noreferrer">{n}</a></span>)}.</p></section>
        </div>
        <div className="grid min-w-0 gap-10">
          <section className="card rise p-5 sm:p-6" aria-label="Practice with answers shown">
            <h2>Practise with answers</h2>
            <div className="mt-5 grid gap-4">
              <Segmented name="bank" label="Topic" value={key} onChange={pick} options={tracks.map((t) => [t.key, t.key === 'blu-logic' ? 'Logic' : 'Maths'])} />
              <Counter value={Math.min(count, track.available[level])} max={track.available[level]} onChange={setCount} />
              <Segmented name="level" label="Difficulty" value={level} onChange={setLevel} options={[['mixed', 'Mixed'], ['basic', 'Basic'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']].map(([v, n]) => [v, n, !track.available[v]])} />
              <button className="btn-ink" disabled={busy} onClick={() => run({ mode: 'seen', track: key, level, count: Math.min(count, track.available[level]) }, track.name)}>Start practice<ArrowRight size={19} aria-hidden="true" /></button>
            </div>
          </section>
          <section>
            <h2 className="rise">Face-to-face questions</h2>
            <p className="rise mt-1 mb-3.5 text-soft">Say your answer aloud first, then compare.</p>
            <div className="grid gap-2">{b.viva.map(([q, a]) => <details key={q} className="card rise group"><summary className="flex min-h-14 items-center justify-between gap-4 px-5 py-3.5 leading-snug font-medium marker:content-none">{q}<Plus size={20} className="shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" /></summary><p className="px-5 pb-5 text-soft">{a}</p></details>)}</div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function Private() {
  const [info, setInfo] = useState(null), [data, setData] = useState(null), [fault, setFault] = useState('');
  const refresh = async () => {
    setFault('');
    try { const h = await api('home'); setData(h.private.unlocked ? await api('private') : null); setInfo(h.private); } catch (e) { setFault(e.message); }
  };
  useEffect(() => { refresh(); }, []);
  if (fault) return <div className="page pt-24"><Fault retry={refresh}>{fault}</Fault></div>;
  if (!info) return <Wait />;
  return data ? <Room data={data} onLock={async () => { await api('private/lock', {}).catch(() => {}); refresh(); }} /> : <Door info={info} onOpen={refresh} />;
}

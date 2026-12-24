import { useEffect, useState } from 'react';
import { api, startRound } from './lib.js';
import { Counter, Fault, Segmented, Wait } from './ui.jsx';

function Door({ info, onOpen }) {
  const [code, setCode] = useState(''), [again, setAgain] = useState(''), [show, setShow] = useState(false), [fault, setFault] = useState(''), [busy, setBusy] = useState(false);
  const making = !info.configured;
  const submit = async (e) => {
    e.preventDefault();
    if (making && code !== again) return setFault('The two passcodes do not match.');
    setBusy(true); setFault('');
    try { await api(`private/${making ? 'setup' : 'unlock'}`, { passcode: code }); onOpen(); } catch (err) { setFault(err.message); setBusy(false); setCode(''); setAgain(''); }
  };
  if (making && !info.canSetup) return <div className="page max-w-xl py-14"><h1>Private room</h1><p className="mt-5">{info.hosted ? 'This site has no private room yet. The owner can add one.' : 'No passcode is set yet. Open CrashCode on the computer that runs it to choose one.'}</p></div>;
  return (
    <div className="page py-12 sm:py-16">
      <h1>{making ? 'Choose your passcode' : 'Private room'}</h1>
      <p className="mt-4 max-w-[34rem] text-lg">{making ? 'It opens your private preparation room. Only a scrambled copy is kept, so nobody can look it up, including you. Pick one you will remember.' : 'Enter your passcode to open it.'}</p>
      <form onSubmit={submit} className="mt-8 grid max-w-sm gap-5">
        <label><span className="mb-1.5 block text-[0.9375rem] text-soft">Passcode{making && ', at least 6 characters'}</span><input className="field" type={show ? 'text' : 'password'} value={code} onChange={(e) => setCode(e.target.value)} autoComplete={making ? 'new-password' : 'current-password'} minLength={making ? 6 : 1} maxLength={100} required autoFocus /></label>
        {making && <label><span className="mb-1.5 block text-[0.9375rem] text-soft">Type it again</span><input className="field" type={show ? 'text' : 'password'} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required /></label>}
        <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-blue" checked={show} onChange={(e) => setShow(e.target.checked)} />Show passcode</label>
        {fault && <p role="alert" className="font-normal text-bad">{fault}</p>}
        <button className="btn-blue" disabled={busy}>{busy ? 'Checking…' : making ? 'Save and open' : 'Open'}</button>
      </form>
    </div>
  );
}

function Room({ data, onLock }) {
  const { briefing: b, tracks } = data;
  const [fault, setFault] = useState(''), [busy, setBusy] = useState(false);
  const [key, setKey] = useState(tracks[0].key), [level, setLevel] = useState('mixed'), [count, setCount] = useState(10);
  const track = tracks.find((t) => t.key === key);
  const run = async (params, label) => { setBusy(true); setFault(''); try { await startRound(params, label); } catch (e) { setFault(e.message); setBusy(false); } };
  // Not every private bank has questions at every level
  const pick = (k) => { setKey(k); if (!tracks.find((t) => t.key === k).available[level]) setLevel('mixed'); };
  return (
    <div className="page py-10 sm:py-14">
      <div className="flex items-start justify-between gap-4"><h1>{b.title}</h1><button className="btn-line shrink-0" onClick={onLock}>Lock</button></div>
      <p className="mt-4 text-lg">{b.role}</p>
      <Fault>{fault}</Fault>

      <div className="mt-10 grid border border-ink bg-white md:grid-cols-2">
        {b.rounds.map((r) => (
          <section key={r.n} className="border-ink p-6 not-first:border-t sm:p-8 md:not-first:border-t-0 md:not-first:border-l">
            <h2>Round {r.n}</h2>
            <p className="mt-1">{r.name}</p>
            <p className="mt-6 leading-none"><span className="text-7xl tracking-tighter text-blue">{r.minutes}</span> minutes</p>
            <p className="mt-5 text-[0.9375rem] text-soft">{r.note}</p>
            <button className="btn-blue mt-6" disabled={busy} onClick={() => run({ mock: r.n }, `${b.label} ${r.n}`)}>Start {r.n === 1 ? 40 : 20}-question mock</button>
          </section>
        ))}
      </div>

      <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-14">
        <div className="min-w-0">
          <h2>What past candidates report</h2>
          <ul className="mt-5 grid gap-3">{b.reports.map((x) => <li key={x} className="border-l-2 border-blue pl-4">{x}</li>)}</ul>
          <p className="mt-5 text-[0.9375rem] text-soft">{b.caveat} Sources: {b.sources.map(([n, u], i) => <span key={u}>{i > 0 && ', '}<a className="link" href={u} target="_blank" rel="noreferrer">{n}</a></span>)}.</p>
          <h2 className="mt-14">On the day</h2>
          <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">{b.tactics.map(([t, d]) => <div key={t}><dt className="font-normal">{t}</dt><dd className="mt-1 text-soft">{d}</dd></div>)}</dl>
        </div>
        <section className="sheet self-start p-6" aria-label="Practice with answers shown">
          <h2>Practise with answers</h2>
          <div className="mt-5 grid gap-4">
            <Segmented name="bank" label="Topic" value={key} onChange={pick} options={tracks.map((t) => [t.key, t.key === 'blu-logic' ? 'Logic' : 'Maths'])} />
            <Segmented name="level" label="Difficulty" value={level} onChange={setLevel} options={[['mixed', 'Mixed'], ['basic', 'Basic'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']].map(([v, n]) => [v, n, !track.available[v]])} />
            <SeenCount {...{ track, level, count, setCount }} />
            <button className="btn-blue" disabled={busy} onClick={() => run({ mode: 'seen', track: key, level, count: Math.min(count, track.available[level]) }, track.name)}>Start practice</button>
          </div>
        </section>
      </div>

      <h2 className="mt-16">Face-to-face questions</h2>
      <p className="mt-2 text-soft">Say your answer aloud first, then compare.</p>
      <div className="mt-5 border-b border-line">
        {b.viva.map(([q, a]) => <details key={q} className="group border-t border-line"><summary className="flex min-h-14 items-center justify-between gap-4 py-3 font-normal marker:content-none">{q}<span className="font-mono text-xl text-blue group-open:rotate-45" aria-hidden="true">+</span></summary><p className="max-w-[44rem] pb-6">{a}</p></details>)}
      </div>
    </div>
  );
}

const SeenCount = ({ track, level, count, setCount }) => <Counter value={Math.min(count, track.available[level])} max={track.available[level]} onChange={setCount} />;

export default function Private() {
  const [info, setInfo] = useState(null), [data, setData] = useState(null), [fault, setFault] = useState('');
  const refresh = async () => {
    setFault('');
    try { const h = await api('home'); setData(h.private.unlocked ? await api('private') : null); setInfo(h.private); } catch (e) { setFault(e.message); }
  };
  useEffect(() => { refresh(); }, []);
  if (fault) return <div className="page py-12"><Fault retry={refresh}>{fault}</Fault></div>;
  if (!info) return <Wait />;
  return data ? <Room data={data} onLock={async () => { await api('private/lock', {}).catch(() => {}); refresh(); }} /> : <Door info={info} onOpen={refresh} />;
}

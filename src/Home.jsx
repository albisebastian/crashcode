import { useEffect, useRef, useState } from 'react';
import { api, attempts, go, load, startRound } from './lib.js';
import { gsap, useMotion } from './motion.js';
import { Counter, Fault, Segmented, Wait } from './ui.jsx';

const LEVELS = [['mixed', 'Mixed'], ['basic', 'Basic'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];

export default function Home() {
  const [tracks, setTracks] = useState(null);
  const [fault, setFault] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(load('mode', 'unseen'));
  const [key, setKey] = useState(load('track', 'aptitude'));
  const [level, setLevel] = useState('mixed');
  const [count, setCount] = useState(10);
  const ref = useRef(null);
  const open = load('round');
  const best = {};
  for (const a of attempts()) best[a.track] = Math.max(best[a.track] ?? 0, Math.round(a.score / a.total * 100));

  const fetchTracks = () => { setFault(''); api('home').then((d) => setTracks(d.tracks), (e) => setFault(e.message)); };
  useEffect(fetchTracks, []);
  useMotion(ref, () => { if (tracks) gsap.from('.row', { autoAlpha: 0, y: 10, stagger: 0.025, duration: 0.35 }); }, [!!tracks]);

  if (!tracks) return fault ? <div className="page py-12"><Fault retry={fetchTracks}>{fault}</Fault></div> : <Wait />;
  const track = tracks.find((t) => t.key === key) || tracks[0];

  const start = async () => {
    setBusy(true); setFault('');
    try {
      localStorage.setItem('cc.mode', JSON.stringify(mode)); localStorage.setItem('cc.track', JSON.stringify(track.key));
      await startRound({ mode, track: track.key, level, count: Math.min(count, track.available[level]) }, track.name);
    } catch (e) { setFault(e.message); setBusy(false); }
  };

  return (
    <div ref={ref} className="page pt-10 sm:pt-14">
      {open && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border border-blue bg-white px-5 py-3">
          <span>You have an unfinished round: <strong>{open.label}</strong>{open.deadline ? '. The clock is still running.' : '.'}</span>
          <button className="btn-text" onClick={() => go('round')}>Continue</button>
        </div>
      )}
      <h1>Choose your round</h1>
      <div className="mt-8 grid items-start lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-14">
        <fieldset className="min-w-0 border-b border-line">
          <legend className="sr-only">Round</legend>
          {tracks.map((t) => (
            <label key={t.key} className="row" data-state={t.key === track.key ? 'picked' : ''}>
              <input type="radio" name="track" className="sr-only" checked={t.key === track.key} onChange={() => setKey(t.key)} />
              <span className="bubble !size-6" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-snug font-normal">{t.name}</span>
                <span className="block text-[0.9375rem] leading-snug text-soft">{t.about}</span>
              </span>
              {best[t.key] !== undefined && <span className="shrink-0 text-right font-mono text-[0.9375rem]"><span className="sr-only">Best score </span>{best[t.key]}%</span>}
            </label>
          ))}
        </fieldset>

        <section aria-label="Round setup" className="sheet dock -mx-5 border-x-0 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:mx-0 sm:border-x lg:p-6">
          <h2 className="hidden lg:block">{track.name}</h2>
          <div className="lg:mt-5"><Segmented name="mode" label="Answers" value={mode} onChange={setMode} options={[['unseen', 'Unseen'], ['seen', 'Seen']]} /></div>
          <p className={`mt-3 text-[0.9375rem] leading-snug text-soft ${mode === 'seen' ? 'hidden lg:block' : ''}`}>{mode === 'unseen' ? `15 questions in ${track.minutes} minutes, rising from basic to advanced. You see your score at the end.` : 'Each answer is marked as you pick it, with a short explanation. No time limit.'}</p>
          {mode === 'seen' && <div className="mt-3 lg:mt-4"><Segmented name="level" label="Difficulty" value={level} onChange={setLevel} options={LEVELS} /></div>}
          <Fault>{fault}</Fault>
          <div className="mt-3 grid grid-flow-col auto-cols-fr items-end gap-3 lg:mt-4 lg:grid-flow-row lg:gap-4">
            {mode === 'seen' && <Counter value={Math.min(count, track.available[level])} max={track.available[level]} onChange={setCount} />}
            <button className="btn-blue" onClick={start} disabled={busy}>{busy ? 'Preparing…' : 'Start round'}</button>
          </div>
          <p className="mt-4 hidden text-sm text-soft lg:block">Question types follow {track.like}. The wording is original.</p>
        </section>
      </div>
      <a href="#/code" className="group my-12 flex flex-wrap items-center justify-between gap-4 bg-ink px-6 py-7 text-white sm:px-8">
        <span><span className="block text-2xl">Coding round</span><span className="block text-[#c6c6c6]">17 LeetCode-style problems. Write Python or JavaScript and run the tests here.</span></span>
        <span className="font-normal underline decoration-1 underline-offset-4 group-hover:decoration-2">Open the editor</span>
      </a>
    </div>
  );
}

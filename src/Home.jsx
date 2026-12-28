import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, CircleQuestionMark, CodeXml, Eye, KeyRound, Play, Timer as Clock, X } from 'lucide-react';
import { api, attempts, average, go, load, save, startRound } from './lib.js';
import { useEnter } from './motion.js';
import { Counter, Dialog, Disc, Fault, Mark, Num, Segmented, Ticket, Tile, Trend, Wait } from './ui.jsx';

const LEVELS = [['mixed', 'Mixed'], ['basic', 'Basic'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];
const hour = new Date().getHours(), GREETING = hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

const CardsArt = () => (
  <svg className="art h-[47%] w-auto max-[359px]:h-[34%] sm:h-[62%]" viewBox="0 0 132 112" aria-hidden="true">
    <rect x="30" y="16" width="104" height="70" rx="12" fill="#101010" stroke="#fff" strokeWidth="4" transform="rotate(-17 82 51)" />
    <g transform="rotate(-4 80 80)"><rect x="26" y="42" width="112" height="86" rx="12" fill="#cd4705" stroke="#fff" strokeWidth="4" /><path d="M58 62c-7 0-7 4-7 8s0 7-6 7c6 0 6 3 6 7s0 8 7 8M88 62c7 0 7 4 7 8s0 7 6 7c-6 0-6 3-6 7s0 8-7 8" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><circle cx="73" cy="70" r="3.4" fill="#ffd05e" /><circle cx="73" cy="85" r="3.4" fill="#ffd05e" /></g>
  </svg>
);
const CoinArt = () => (
  <svg className="art h-[47%] w-auto max-[359px]:h-[34%] sm:h-[62%]" viewBox="0 0 122 112" aria-hidden="true">
    <defs><linearGradient id="gold" x2="1" y2="1"><stop stopColor="#ffe27a" /><stop offset="1" stopColor="#f2a413" /></linearGradient></defs>
    <circle cx="70" cy="66" r="66" fill="#e08d06" /><circle cx="70" cy="66" r="62" fill="url(#gold)" /><circle cx="70" cy="66" r="47" fill="#f0a51c" /><circle cx="70" cy="69" r="45" fill="#f8b935" />
    <circle cx="70" cy="56" r="17" fill="#fff0b8" /><path d="M62 64h16l7 34H55z" fill="#fff0b8" /><path d="M18 40 62 4M10 62 88 2" stroke="#fff" strokeOpacity="0.35" strokeWidth="6" />
  </svg>
);

export default function Home() {
  const [tracks, setTracks] = useState(null), [fault, setFault] = useState(''), [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(load('mode', 'unseen')), [key, setKey] = useState(load('track', 'aptitude'));
  const [level, setLevel] = useState('mixed'), [count, setCount] = useState(10), [setup, setSetup] = useState(false);
  const ref = useRef(null), open = load('round'), list = attempts();
  const best = {};
  for (const a of list) best[a.track] = Math.max(best[a.track] ?? 0, Math.round(a.score / a.total * 100));

  const fetchTracks = () => { setFault(''); api('home').then((d) => setTracks(d.tracks), (e) => setFault(e.message)); };
  useEffect(fetchTracks, []);
  useEnter(ref, [!!tracks]);

  if (!tracks) return fault ? <div className="page pt-24"><Fault retry={fetchTracks}>{fault}</Fault></div> : <Wait />;
  const track = tracks.find((t) => t.key === key) || tracks[0], picked = Math.min(count, track.available[level]);
  const choose = (k, m) => { if (k) setKey(k); if (m) setMode(m); setFault(''); setSetup(true); };
  const start = async () => {
    setBusy(true); setFault('');
    try { save('mode', mode); save('track', track.key); await startRound({ mode, track: track.key, level, count: picked }, track.name); } catch (e) { setFault(e.message); setBusy(false); }
  };

  const [whole, part] = average(list).split('.');
  const before = list.length > 1 ? Math.round(list[0].score / list[0].total * 100 - Number(average(list.slice(1)))) : undefined;

  return (
    <div ref={ref} className="page">
      <header className="from-right flex items-center gap-3.5 pt-5 sm:pt-8">
        <Mark />
        <div className="min-w-0 flex-1"><p className="text-[0.9375rem] leading-tight text-soft">{GREETING}!</p><h1 className="!text-[1.4375rem]">CrashCode</h1></div>
        <a href="#/welcome" className="round" aria-label="How it works"><CircleQuestionMark size={21} /></a>
      </header>

      <div className="mt-6 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="grid gap-4 lg:sticky lg:top-8">
          {open && <button className="item from-right" onClick={() => go('round')}><Disc color="var(--color-bad)" Icon={Play} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{open.label}</span><span className="block text-[0.9375rem] text-soft">{open.deadline ? 'Unfinished, and the clock is running' : 'Unfinished round'}</span></span><span className="font-semibold">Continue</span></button>}
          <Ticket className="from-right" label="Average score" chip={list.length === 1 ? '1 round' : `${list.length} rounds`}
            note={list.length ? <Trend dark by={before}>{[before === undefined ? `${list[0].score} of ${list[0].total}` : `${before >= 0 ? '+' : ''}${before}%`, before === undefined ? 'in your first round' : 'in your last round']}</Trend> : <Trend dark>{['No rounds yet.', 'Start one to set it']}</Trend>}
            actions={<><button onClick={() => choose(null, 'unseen')}><Clock size={20} aria-hidden="true" />Unseen round</button><button onClick={() => choose(null, 'seen')}><Eye size={20} aria-hidden="true" />Seen round</button></>}>
            <Num main={whole} rest={`.${part}%`} />
          </Ticket>
          <div className="grid grid-cols-2 gap-3">
            <Tile href="#/code" tone="bg-lime" Icon={CodeXml} iconTone="#101010" title="Coding round"><CardsArt /></Tile>
            <Tile href="#/private" tone="bg-blue text-white" Icon={KeyRound} iconTone="var(--color-amber)" title="Private room"><CoinArt /></Tile>
          </div>
        </div>

        <section aria-labelledby="subjects">
          <div className="rise mb-3.5 flex items-baseline justify-between"><h2 id="subjects">Choose your subject</h2><span className="text-[0.9375rem] text-soft">{tracks.length} subjects</span></div>
          <ul className="grid gap-2">
            {tracks.map((t) => (
              <li key={t.key} className="rise"><button className="item" onClick={() => choose(t.key)}>
                <Disc track={t.key} />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{t.name}</span><span className="block truncate text-[0.9375rem] text-soft">{t.about}</span></span>
                {best[t.key] !== undefined ? <span className={`text-lg font-semibold tabular-nums ${best[t.key] >= 60 ? 'text-ok' : ''}`}><span className="sr-only">Best score </span>{best[t.key]}%</span> : <ChevronRight size={20} className="text-soft" aria-hidden="true" />}
              </button></li>
            ))}
          </ul>
        </section>
      </div>

      <Dialog open={setup} onClose={() => setSetup(false)} label={`Set up ${track.name}`}>
        <div className="flex items-center gap-3.5"><Disc track={track.key} /><h2 className="min-w-0 flex-1">{track.name}</h2><button className="round" onClick={() => setSetup(false)} aria-label="Close"><X size={20} /></button></div>
        <div className="mt-5"><Segmented name="mode" label="Mode" value={mode} onChange={setMode} options={[['unseen', 'Unseen'], ['seen', 'Seen']]} /></div>
        <div className="mt-7">
          {mode === 'unseen' ? <div className="text-center" aria-label={`${track.minutes} minutes`}><Num main={track.minutes} rest=":00" className="text-[4.25rem]" /></div> : <Counter value={picked} max={track.available[level]} onChange={setCount} />}
          <div className="mt-3 mb-6 text-center">{mode === 'unseen' ? <Trend>{['15 questions', 'basic to advanced']}</Trend> : <Trend>{['No time limit', 'questions to practise']}</Trend>}</div>
        </div>
        {mode === 'seen' && <Segmented name="level" label="Difficulty" value={level} onChange={setLevel} options={LEVELS} />}
        <p className="mx-auto mt-4 max-w-[36ch] text-center text-[0.9375rem] text-soft">{mode === 'unseen' ? 'You see your score at the end, then every answer explained.' : 'Each answer is marked as you pick it, with a short explanation.'}</p>
        <Fault>{fault}</Fault>
        <button className="btn-ink mt-5 w-full" onClick={start} disabled={busy}>{busy ? 'Preparing…' : <>Start round<ArrowRight size={19} aria-hidden="true" /></>}</button>
        <p className="mt-4 text-center text-[0.875rem] text-soft">Styled on {track.like}. Wording is original.</p>
      </Dialog>
    </div>
  );
}

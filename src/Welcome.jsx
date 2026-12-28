import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { go, save } from './lib.js';
import { gsap, useEnter, useMotion } from './motion.js';
import { Mark } from './ui.jsx';

// Small seeded random numbers, so the pile looks the same on every visit
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const PAPER = ['#fff', '#fff', '#fbfbf4', '#fff', '#c4fa30', '#fff', '#ffd05e', '#fff', '#8ed8ff', '#fff', '#ff9d66'];

// The pile is drawn back to front: slips near the top first, slips at the feet last
const PILE = (() => {
  const r = seeded(77), out = [];
  for (let i = 0; i < 150; i++) {
    const depth = i / 150, spread = 26 + 172 * Math.pow(depth, 0.72);
    out.push({ x: 220 + (r() * 2 - 1) * spread, y: 318 + depth * 92 + (r() - 0.5) * 12 - Math.max(0, 1 - depth * 3) * 12, turn: (r() - 0.5) * 84, flat: 0.62 + r() * 0.38, paper: PAPER[Math.floor(r() * PAPER.length)], pick: Math.floor(r() * 4), dim: 0.24 * r() });
  }
  return out;
})();
const FALL = [0, 1, 2, 3, 4].map((i) => ({ paper: ['#fff', '#c4fa30', '#fff', '#ffd05e', '#fff'][i], pick: [1, 0, 3, 2, 1][i] }));

const Slip = ({ paper, pick, dim = 0 }) => (
  <>
    <rect x="-31" y="-13" width="62" height="26" rx="4.5" fill={paper} stroke="#101010" strokeOpacity="0.32" strokeWidth="0.9" />
    {[-19.5, -6.5, 6.5, 19.5].map((x, i) => <circle key={x} cx={x} r="4.3" fill={i === pick ? '#101010' : 'none'} stroke="#101010" strokeOpacity={i === pick ? 1 : 0.5} strokeWidth="1.1" />)}
    {dim > 0 && <rect x="-31" y="-13" width="62" height="26" rx="4.5" fill="#1b2033" fillOpacity={dim} />}
  </>
);

function Pour() {
  const ref = useRef(null);
  useMotion(ref, () => {
    gsap.utils.toArray('.fall').forEach((el, i, all) => {
      const each = 0.36, r = seeded(i * 31 + 5);
      gsap.timeline({ repeat: -1, delay: i * each, repeatDelay: all.length * each - 1.35 })
        .fromTo(el, { x: 202, y: 150, scale: 0.55, rotation: -20 + r() * 40, autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0)
        .to(el, { y: 312, duration: 1.05, ease: 'power1.in' }, 0)
        .to(el, { x: 196 + r() * 52, scale: 1, rotation: `+=${r() > 0.5 ? 130 : -140}`, duration: 1.05, ease: 'none' }, 0)
        .to(el.firstChild, { scaleY: 0.25, duration: 0.26, repeat: 3, yoyo: true, ease: 'sine.inOut' }, 0)
        .to(el, { autoAlpha: 0, duration: 0.16 }, 1.12);
    });
    gsap.to('.wheel', { scaleX: 0.93, transformOrigin: '50% 50%', duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.from('.pile > g', { autoAlpha: 0, y: '-=40', duration: 0.5, stagger: { amount: 0.8, from: 'end' } });
  });
  return (
    <svg ref={ref} viewBox="0 0 440 440" className="mx-auto block h-[clamp(13rem,calc(100dvh-31rem),27rem)] w-full" role="img" aria-label="A tap pouring answer slips onto a growing pile">
      <defs>
        <linearGradient id="pipe" x1="0" x2="1"><stop stopColor="#1a1a1c" /><stop offset="0.26" stopColor="#85858c" /><stop offset="0.42" stopColor="#3a3a3e" /><stop offset="1" stopColor="#0b0b0c" /></linearGradient>
        <radialGradient id="plate" cx="0.36" cy="0.3" r="0.8"><stop stopColor="#6a6a70" /><stop offset="0.45" stopColor="#262629" /><stop offset="1" stopColor="#050505" /></radialGradient>
        <linearGradient id="steel" x1="0" x2="1"><stop stopColor="#8f8f97" /><stop offset="0.4" stopColor="#f2f2f5" /><stop offset="1" stopColor="#77777f" /></linearGradient>
        <linearGradient id="wheel" x2="0" y2="1"><stop stopColor="#ff8142" /><stop offset="1" stopColor="#cd4705" /></linearGradient>
        <radialGradient id="ground"><stop stopColor="#1e2436" stopOpacity="0.34" /><stop offset="1" stopColor="#1e2436" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="220" cy="408" rx="214" ry="26" fill="url(#ground)" />
      <g className="pile">{PILE.map((s, i) => <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.turn.toFixed(0)}) scale(1 ${s.flat.toFixed(2)})`}><Slip {...s} /></g>)}</g>
      {FALL.map((s, i) => <g key={i} className="fall" transform={`translate(${[204, 214, 198, 216, 206][i]} ${[178, 208, 240, 272, 300][i]}) rotate(${[-14, 58, -48, 66, 20][i]})`}><g><Slip {...s} /></g></g>)}
      <g>
        <ellipse cx="266" cy="96" rx="47" ry="52" fill="url(#plate)" /><ellipse cx="260" cy="95" rx="33" ry="38" fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="2" /><ellipse cx="256" cy="95" rx="25" ry="29" fill="#0d0d0e" />
        <path d="M262 70C236 60 206 62 192 82c-10 14-12 34-12 62h46c0-20 2-28 12-31 8-3 16-1 24 2z" fill="url(#pipe)" />
        <path d="M250 74c-20-6-40-4-49 10-6 9-8 24-9 42" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="174" y="140" width="58" height="15" rx="6" fill="url(#pipe)" />
        <rect x="221" y="36" width="13" height="30" fill="url(#steel)" /><rect x="210" y="58" width="35" height="14" rx="6" fill="url(#pipe)" />
        <g className="wheel"><ellipse cx="227" cy="35" rx="46" ry="13" fill="#9b3403" /><ellipse cx="227" cy="30" rx="46" ry="13" fill="url(#wheel)" />{[[-25, 0], [0, -4.5], [25, 0], [0, 5]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={227 + x} cy={30 + y} rx="8.5" ry="2.7" fill="#9b3403" />)}<ellipse cx="227" cy="29" rx="7" ry="2.6" fill="#ffc7a4" /></g>
      </g>
    </svg>
  );
}

const SLIDES = [
  ['Walk Into Every Round Ready', 'Aptitude, logic, technical, SQL and more, in the style big companies use.'],
  ['See the Answer, or Wait for It', 'Seen rounds mark each pick at once. Unseen rounds show your score at the end.'],
  ['Write Code That Passes', 'Solve LeetCode-style problems in Python or JavaScript and run the tests here.'],
];

export default function Welcome() {
  const [at, setAt] = useState(0), ref = useRef(null), words = useRef(null), swipe = useRef(null);
  useEnter(ref);
  useMotion(words, () => { if (at) gsap.from(words.current.children, { x: 40, autoAlpha: 0, stagger: 0.05 }); }, [at]);
  const leave = (to) => { save('hello', true); go(to); };
  return (
    <main ref={ref} className="mx-auto flex min-h-[inherit] max-w-lg flex-col px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-8"
      onPointerDown={(e) => { swipe.current = e.clientX; }} onPointerUp={(e) => { const d = e.clientX - (swipe.current ?? e.clientX); if (Math.abs(d) > 50) setAt((n) => Math.max(0, Math.min(2, n + (d < 0 ? 1 : -1)))); }}>
      <div className="from-right flex items-center justify-between"><span className="flex items-center gap-3 text-[1.375rem] font-semibold tracking-[-0.04em]"><Mark className="size-11" />CrashCode</span><button className="btn !min-h-11 border-0 bg-card !px-5" onClick={() => leave('')}>Skip</button></div>
      <div className="grid flex-1 items-center py-3"><Pour /></div>
      <div ref={words} className="rise text-center" aria-live="polite">
        <h1 className="mx-auto text-[2.375rem] tracking-[-0.045em] sm:text-[2.75rem]" style={{ maxWidth: '13ch' }}>{SLIDES[at][0]}</h1>
        <p className="mx-auto mt-3 min-h-[3em] max-w-[34ch] text-soft">{SLIDES[at][1]}</p>
      </div>
      <div className="rise mt-1 flex justify-center">{SLIDES.map(([t], i) => <button key={t} onClick={() => setAt(i)} aria-label={`Slide ${i + 1}: ${t}`} aria-current={at === i ? 'step' : undefined} className="grid h-8 place-items-center px-1"><span className={`block h-2 rounded-full transition-all duration-300 ${at === i ? 'w-7 bg-ink' : 'w-2 bg-[#cfd0d6]'}`} /></button>)}</div>
      <div className="rise mt-3 grid gap-2.5"><button className="btn-ink" onClick={() => leave('')}>Get started<ArrowRight size={19} aria-hidden="true" /></button><button className="btn-plain" onClick={() => leave('private')}>Open private room</button></div>
    </main>
  );
}

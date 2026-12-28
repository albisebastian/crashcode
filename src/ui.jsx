import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, Minus, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { clock } from './lib.js';
import { calm, gsap, useGSAP, useMotion, useSlider } from './motion.js';
import { subject } from './subjects.js';

export const LETTERS = ['A', 'B', 'C', 'D'];

export function Mark({ className = 'size-12' }) {
  const ref = useRef(null);
  useMotion(ref, () => {
    gsap.from('.c1', { x: -9, autoAlpha: 0, duration: 0.5, ease: 'power3.in' });
    gsap.from('.c2', { x: 12, autoAlpha: 0, duration: 0.5, ease: 'power3.in' });
    gsap.fromTo('.hit', { x: 0 }, { x: 1.6, duration: 0.07, delay: 0.5, repeat: 3, yoyo: true, ease: 'none' });
  });
  return (
    <span ref={ref} className={`grid shrink-0 place-items-center rounded-full ${className}`} style={{ background: 'linear-gradient(#3a3a3a, #101010 45%, #000)', boxShadow: '0 0 0 3px #fff, var(--shadow-soft)' }}>
      <svg viewBox="2 7 33 26" className="w-[62%] overflow-visible" fill="none" strokeWidth="3.8" aria-hidden="true">
        <g className="hit"><path className="c1" d="M20.4 13.6a9 9 0 1 0 0 12.8" stroke="#fff" /><path className="c2" d="M32.4 13.6a9 9 0 1 0 0 12.8" stroke="#c4fa30" /></g>
      </svg>
    </span>
  );
}

// Plain text with `code`, ``` blocks and powers such as x^2
export function Rich({ text, className = '' }) {
  const inline = (s, k) => s.split(/(`[^`]+`)/).map((p, i) => (p.startsWith('`') && p.length > 2 ? <code key={`${k}${i}`}>{p.slice(1, -1)}</code> : p.split(/\^(-?\w+)/).map((t, j) => (j % 2 ? <sup key={`${k}${i}${j}`}>{t}</sup> : t))));
  return (
    <div className={`rich ${className}`}>
      {text.split(/```\n?/).map((part, i) => (i % 2 ? <pre key={i} className="whitespace-pre" tabIndex={0}>{part.trimEnd()}</pre> : part.replace(/^\n|\n$/g, '').split('\n').map((line, k) => <span key={`${i}.${k}`} className={`block ${line.startsWith('•') ? 'mt-1 pl-5 -indent-5' : ''}`}>{inline(line.replace(/^•\s*/, '•\u2002'), k)}</span>)))}
    </div>
  );
}

// Digits roll to their value like an odometer
const REEL = Array.from({ length: 20 }, (_, i) => i % 10);
export function Roll({ value }) {
  const ref = useRef(null), was = useRef({});
  const chars = String(value).split('');
  useGSAP(() => {
    const reels = [...ref.current.querySelectorAll('.reel > span')].reverse();
    reels.forEach((el, i) => {
      const digit = Number(el.dataset.digit), to = -5 * (10 + digit), from = -5 * (was.current[i] ?? (digit + 3) % 10);
      was.current[i] = digit;
      if (calm()) gsap.set(el, { yPercent: to }); else gsap.fromTo(el, { yPercent: from }, { yPercent: to, duration: 1.1, delay: (reels.length - 1 - i) * 0.07, ease: 'power3.inOut', overwrite: true });
    });
  }, { dependencies: [String(value)], scope: ref });
  return (
    <span ref={ref}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex items-center leading-none">
        {chars.map((c, i) => (/\d/.test(c) ? <span key={chars.length - i} className="reel"><span data-digit={c}>{REEL.map((d, k) => <i key={k}>{d}</i>)}</span></span> : <span key={chars.length - i}>{c}</span>))}
      </span>
    </span>
  );
}
export const Num = ({ main, rest, className = 'text-[4.75rem] sm:text-[5.5rem]' }) => <span className={`num ${className}`}><Roll value={main} />{rest && <small>{rest}</small>}</span>;

export function Trend({ by, dark, children }) {
  const Icon = by < 0 ? TrendingDown : TrendingUp;
  return <p className="flex flex-wrap items-center justify-center gap-x-2"><span className={`flex items-center gap-2 font-semibold ${dark ? (by < 0 ? 'text-amber' : 'text-lime') : ''}`}>{by !== undefined && <Icon size={18} aria-hidden="true" />}{children[0]}</span><span className={dark ? 'text-[#a0a0a8]' : 'text-soft'}>{children[1]}</span></p>;
}

export function Ticket({ label, chip, children, note, actions, className = '', notched = true }) {
  return (
    <section className={className} aria-label={typeof label === 'string' ? label : undefined}>
      <div className={`ticket-top px-5 pt-5 pb-7 sm:px-7 sm:pt-6 ${notched ? 'notched' : ''}`}>
        <div className="flex min-h-8 items-center justify-between gap-3"><span className="min-w-0 truncate">{label}</span>{chip && <span className="chip bg-white/12 text-white">{chip}</span>}</div>
        <div className="mt-5 flex justify-center">{children}</div>
        <div className="mt-4 text-center">{note}</div>
      </div>
      {actions && <div className="stub">{actions}</div>}
    </section>
  );
}

export const Disc = ({ track, color, Icon, className = '' }) => { const s = track ? subject(track) : { color, Icon }; return <span className={`disc ${className}`} style={{ '--c': s.color }} aria-hidden="true"><s.Icon size={20} strokeWidth={2} /></span>; };

export const Head = ({ title, back, right, sub }) => (
  <header className="from-right grid grid-cols-[3rem_minmax(0,1fr)_3rem] items-center gap-3 pt-5 sm:pt-8">
    {back ? <a href={back} className="round" aria-label="Back"><ChevronLeft size={21} /></a> : <Mark />}
    <div className="text-center"><h1 className="text-[1.375rem] sm:text-[1.75rem]">{title}</h1>{sub && <p className="truncate text-[0.9375rem] text-soft">{sub}</p>}</div>
    {right || <span />}
  </header>
);

export const Tile = ({ href, tone, Icon, iconTone, title, children }) => (
  <a href={href} className={`tile rise ${tone}`}>
    <span className="flex items-start justify-between"><span className="disc !size-11" style={{ '--c': iconTone }}><Icon size={19} aria-hidden="true" /></span><ArrowUpRight size={22} aria-hidden="true" /></span>
    <span className="relative z-1 max-w-28 text-[1.3125rem] leading-[1.08] font-semibold tracking-[-0.035em]">{title}</span>
    {children}
  </a>
);

export function Segmented({ name, value, onChange, options, label, dark }) {
  const ref = useRef(null);
  useSlider(ref, 'label:has(:checked)', value);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div ref={ref} className={`seg ${dark ? 'dark' : ''}`}>
        <span className="slider" aria-hidden="true" />
        {options.map(([v, text, off]) => (
          <label key={v} className={off ? 'pointer-events-none opacity-35' : ''}>
            <input type="radio" className="sr-only" name={name} checked={value === v} disabled={off} onChange={() => onChange(v)} />{text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Counter({ value, max, onChange }) {
  const set = (v) => onChange(Math.max(1, Math.min(max, v)));
  return (
    <div className="flex items-center justify-between gap-3" role="group" aria-label="Number of questions">
      <button type="button" className="round" onClick={() => set(value - 1)} disabled={value <= 1} aria-label="One fewer"><Minus size={20} /></button>
      <output aria-live="polite"><Num main={value} rest={`/${max}`} className="text-[4.25rem]" /></output>
      <button type="button" className="round" onClick={() => set(value + 1)} disabled={value >= max} aria-label="One more"><Plus size={20} /></button>
    </div>
  );
}

export function Timer({ deadline, started, onEnd, className = '' }) {
  const [now, tick] = useState(Date.now());
  const end = useRef(onEnd);
  end.current = onEnd;
  const over = deadline && now >= deadline;
  useEffect(() => { const t = setInterval(() => tick(Date.now()), 500); return () => clearInterval(t); }, []);
  useEffect(() => { if (over) end.current?.(); }, [over]);
  const s = deadline ? (deadline - now) / 1000 : (now - started) / 1000;
  const text = clock(deadline ? Math.ceil(s) : Math.floor(s)), cut = text.lastIndexOf(':');
  return <span role="timer" aria-label={deadline ? 'Time left' : 'Time spent'} className={`num ${className} ${deadline && s < 60 ? 'text-[#ff5a4f]' : ''}`}>{text.slice(0, cut)}<small>{text.slice(cut)}</small></span>;
}

export function Dialog({ open, onClose, children, label }) {
  const ref = useRef(null), last = useRef(null);
  if (open) last.current = children; // keep the content while the sheet slides away
  useEffect(() => { const d = ref.current; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-7">{open ? children : last.current}</div>
    </dialog>
  );
}

// Bars scaled from zero to 100, coloured by subject or level
export function Bars({ items, label }) {
  return (
    <ul className="flex h-64 items-stretch gap-2 sm:gap-3" aria-label={label}>
      {items.map((b, i) => (
        <li key={i} className="flex min-w-0 flex-1 flex-col text-center">
          <div className="flex min-h-0 flex-1 flex-col justify-end">
            {b.value < 26 && <span className="mb-1.5 font-semibold">{b.text}</span>}
            <div className="bar relative overflow-hidden rounded-[1.25rem]" style={{ height: `${Math.max(b.value, 1.5)}%`, background: b.color, boxShadow: 'inset 0 1.5px 1px rgb(255 255 255 / 0.35)' }}>
              {b.value >= 26 && <><span className="absolute inset-x-0 top-3 font-semibold" style={{ color: b.light ? '#fff' : 'var(--color-ink)' }}>{b.text}</span><span className="hatch absolute inset-x-0.5 top-11 bottom-0 rounded-t-[1.1rem]" /></>}
            </div>
          </div>
          <span className="mt-2 truncate text-[0.875rem]">{b.name}</span>
        </li>
      ))}
    </ul>
  );
}

// The live answer sheet. `state(i, letterIndex)` returns '', 'picked', 'right' or 'wrong'.
export function BubbleSheet({ count, state, current, flags = [], onPick }) {
  return (
    <ol className={`grid gap-x-3 ${count > 20 ? 'grid-flow-col auto-cols-fr' : ''}`} style={count > 20 ? { gridTemplateRows: `repeat(${Math.ceil(count / 2)}, auto)` } : undefined}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <button type="button" onClick={() => onPick(i)} aria-label={`Go to question ${i + 1}${flags.includes(i) ? ', marked' : ''}`} aria-current={current === i ? 'step' : undefined}
            className={`flex h-8 w-full items-center gap-2 rounded-full px-2 ${current === i ? 'bg-wash' : 'hover:bg-wash'}`}>
            <span className={`grid size-5.5 shrink-0 place-items-center rounded-full text-[0.8125rem] leading-none font-semibold tabular-nums ${flags.includes(i) ? 'bg-amber' : current === i ? 'bg-ink text-white' : ''}`}>{i + 1}</span>
            <span className="flex flex-1 justify-between pl-1">{LETTERS.map((l, j) => <span key={l} className={`dot ${state(i, j)}`} />)}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

export const Fault = ({ children, retry }) => children ? <div className="note my-4 flex flex-wrap items-center gap-x-4 gap-y-1" role="alert"><span>{children}</span>{retry && <button type="button" className="link" onClick={retry}>Try again</button>}</div> : null;
export const Wait = ({ text = 'Loading' }) => <p className="page pt-24 text-center text-soft" role="status">{text}…</p>;

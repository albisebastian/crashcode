import { useEffect, useRef, useState } from 'react';
import { clock } from './lib.js';
import { gsap, useMotion } from './motion.js';

export const LETTERS = ['A', 'B', 'C', 'D'];

export function Logo({ word = true }) {
  const ref = useRef(null);
  useMotion(ref, () => {
    gsap.from('.c1', { x: -9, autoAlpha: 0, duration: 0.5, ease: 'power3.in' });
    gsap.from('.c2', { x: 12, autoAlpha: 0, duration: 0.5, ease: 'power3.in' });
    gsap.fromTo('.hit', { x: 0 }, { x: 1.6, duration: 0.07, delay: 0.5, repeat: 3, yoyo: true, ease: 'none' });
  });
  return (
    <a href="#/" ref={ref} className="flex shrink-0 items-center gap-2.5" aria-label="CrashCode home">
      <svg viewBox="2 7 33 26" className="h-7 w-auto overflow-visible" fill="none" strokeWidth="3" aria-hidden="true">
        <g className="hit"><path className="c1" d="M20.4 13.6a9 9 0 1 0 0 12.8" stroke="#161616" /><path className="c2" d="M32.4 13.6a9 9 0 1 0 0 12.8" stroke="#0f62fe" /></g>
      </svg>
      {word && <span className="hidden text-xl tracking-tight sm:inline">crash<span className="font-medium">code</span></span>}
    </a>
  );
}

// Plain text with `code`, ``` blocks and powers such as x^2
export function Rich({ text, className = '' }) {
  const inline = (s, k) => s.split(/(`[^`]+`)/).map((p, i) => (p.startsWith('`') && p.length > 2 ? <code key={`${k}${i}`}>{p.slice(1, -1)}</code> : p.split(/\^(-?\w+)/).map((t, j) => (j % 2 ? <sup key={`${k}${i}${j}`}>{t}</sup> : t))));
  return (
    <div className={`rich ${className}`}>
      {text.split(/```\n?/).map((part, i) => (i % 2 ? <pre key={i} className="whitespace-pre">{part.trimEnd()}</pre> : part.replace(/^\n|\n$/g, '').split('\n').map((line, k) => <span key={`${i}.${k}`} className={`block ${line.startsWith('•') ? 'mt-1 pl-5 -indent-5' : ''}`}>{inline(line.replace(/^•\s*/, '•\u2002'), k)}</span>)))}
    </div>
  );
}

export function Segmented({ name, value, onChange, options, label }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[0.9375rem] text-soft max-lg:sr-only">{label}</legend>
      <div className="seg">
        {options.map(([v, text, off]) => (
          <label key={v} className={off ? 'pointer-events-none opacity-40' : ''}>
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
    <div>
      <div className="mb-1.5 text-[0.9375rem] text-soft max-lg:sr-only" id="count-label">Questions</div>
      <div className="flex border border-ink bg-white" role="group" aria-labelledby="count-label">
        <button type="button" className="min-h-11 w-12 text-xl hover:bg-wash disabled:opacity-30" onClick={() => set(value - 1)} disabled={value <= 1} aria-label="One fewer">−</button>
        <output className="grid flex-1 place-items-center border-x border-ink font-mono" aria-live="polite">{value}</output>
        <button type="button" className="min-h-11 w-12 text-xl hover:bg-wash disabled:opacity-30" onClick={() => set(value + 1)} disabled={value >= max} aria-label="One more">+</button>
      </div>
    </div>
  );
}

export function Timer({ deadline, started, onEnd }) {
  const [now, tick] = useState(Date.now());
  const end = useRef(onEnd);
  end.current = onEnd;
  const over = deadline && now >= deadline;
  useEffect(() => { const t = setInterval(() => tick(Date.now()), 500); return () => clearInterval(t); }, []);
  useEffect(() => { if (over) end.current?.(); }, [over]);
  const s = deadline ? (deadline - now) / 1000 : (now - started) / 1000;
  return <span role="timer" aria-label={deadline ? 'Time left' : 'Time spent'} className={`font-mono text-lg tabular-nums ${deadline && s < 60 ? 'text-bad' : ''}`}>{clock(deadline ? Math.ceil(s) : Math.floor(s))}</span>;
}

export function Dialog({ open, onClose, children, label }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className="w-[min(32rem,calc(100vw-2.5rem))] border border-ink bg-white p-0">
      {open && <div className="p-6">{children}</div>}
    </dialog>
  );
}

// The live answer sheet. `state(i, letterIndex)` returns '', 'picked', 'right' or 'wrong'.
export function BubbleSheet({ count, state, current, flags = [], onPick }) {
  return (
    <ol className={`grid gap-x-6 ${count > 20 ? 'grid-flow-col auto-cols-fr' : ''}`} style={count > 20 ? { gridTemplateRows: `repeat(${Math.ceil(count / 2)}, auto)` } : undefined}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <button type="button" onClick={() => onPick(i)} aria-label={`Go to question ${i + 1}${flags.includes(i) ? ', marked' : ''}`} aria-current={current === i ? 'step' : undefined}
            className={`flex h-7 w-full items-center gap-2 px-1.5 hover:bg-wash ${current === i ? 'bg-[#dbe8ff]' : ''}`}>
            <span className={`w-6 text-right font-mono text-[0.8125rem] font-normal ${flags.includes(i) ? 'text-blue underline decoration-2 underline-offset-2' : 'text-soft'}`}>{i + 1}</span>
            <span className="flex flex-1 justify-between pl-1.5">{LETTERS.map((l, j) => <span key={l} className={`dot ${state(i, j)}`} />)}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

export const Fault = ({ children, retry }) => children ? <div className="note my-4 flex flex-wrap items-center gap-x-4 gap-y-1" role="alert"><span>{children}</span>{retry && <button type="button" className="link" onClick={retry}>Try again</button>}</div> : null;
export const Wait = ({ text = 'Loading' }) => <p className="page py-16 text-soft" role="status">{text}…</p>;

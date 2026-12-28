import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check, Flag, House, LayoutGrid, X } from 'lucide-react';
import { api, go, heldQuestions, hold, load, save, saveAttempt } from './lib.js';
import { calm, gsap, useEnter, useMotion } from './motion.js';
import { BubbleSheet, Dialog, Disc, Fault, LETTERS, Rich, Ticket, Timer, Wait } from './ui.jsx';

export default function Round() {
  const [round, setRound] = useState(() => load('round'));
  const [qs, setQs] = useState(() => (round ? heldQuestions(round.ids) : null));
  const [marks, setMarks] = useState({}); // seen rounds: id -> { answer, why, correct }
  const [fault, setFault] = useState('');
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState('');
  const page = useRef(null), card = useRef(null), sending = useRef(false), title = useRef(null), moved = useRef(false);

  const update = (patch) => setRound((r) => { const next = { ...r, ...(typeof patch === 'function' ? patch(r) : patch) }; save('round', next); return next; });

  const fetchAll = async () => {
    setFault('');
    try {
      const done = Object.keys(round.choices);
      if (round.mode === 'seen' && done.length) { const r = await api('grade', { ids: done, choices: round.choices }); setMarks(Object.fromEntries(r.results.map((q) => [q.id, q]))); }
      if (!qs) { const r = await api('questions', { ids: round.ids }); hold(r.questions); setQs(r.questions); }
    } catch (e) { if (e.status === 401) go('private', true); else setFault(e.message); }
  };
  useEffect(() => { if (!round) go('', true); else fetchAll(); }, []);

  const at = round?.at ?? 0, q = qs?.[at], seen = round?.mode === 'seen', total = round?.ids.length ?? 0;
  const answered = round ? Object.keys(round.choices).length : 0;
  const mark = q && marks[q.id];

  const move = (i) => { if (i >= 0 && i < total) { moved.current = true; update({ at: i }); setAsk(''); setFault(''); } };
  useEffect(() => { if (moved.current) { title.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }, [at]);
  useEnter(page, [!!qs]);
  useMotion(card, () => { if (moved.current) gsap.from('.slide', { autoAlpha: 0, x: 44, duration: 0.42, stagger: 0.035, clearProps: 'transform,opacity,visibility' }); }, [at]);

  const choose = async (j) => {
    if (busy || !q || mark) return;
    if (!seen) { update((r) => { const choices = { ...r.choices }; if (choices[q.id] === j) delete choices[q.id]; else choices[q.id] = j; return { choices }; }); return; }
    setBusy(true); setFault('');
    try {
      const { results: [r] } = await api('grade', { ids: [q.id], choices: { [q.id]: j } });
      setMarks((m) => ({ ...m, [q.id]: r }));
      update((s) => ({ choices: { ...s.choices, [q.id]: j } }));
      requestAnimationFrame(() => {
        card.current?.querySelector('.why')?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
        if (calm()) return;
        const el = card.current?.querySelector(`[data-opt="${j}"]`);
        if (!r.correct && el) gsap.fromTo(el, { x: -5 }, { x: 0, duration: 0.45, ease: 'elastic.out(1, 0.25)' });
        const why = card.current?.querySelector('.why');
        if (why) gsap.from(why, { autoAlpha: 0, x: -8, duration: 0.3 });
      });
    } catch (e) { setFault(e.message); }
    setBusy(false);
  };

  const finish = async () => {
    if (sending.current) return;
    sending.current = true; setBusy(true); setAsk(''); setFault('');
    try {
      const latest = load('round') || round;
      const { results } = await api('grade', { ids: latest.ids, choices: latest.choices });
      go(`score/${saveAttempt(latest, results).id}`, true);
    } catch (e) { setFault(`${e.message} Your answers are saved.`); sending.current = false; setBusy(false); }
  };
  const tryFinish = () => (answered < total ? setAsk('finish') : finish());

  const keys = useRef(null);
  keys.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || ask || !q) return;
    const j = 'abcd'.indexOf(e.key.toLowerCase()), n = '1234'.indexOf(e.key);
    if (e.key.length === 1 && (j >= 0 || n >= 0)) choose(j >= 0 ? j : n);
    else if (e.key === 'ArrowRight') move(at + 1);
    else if (e.key === 'ArrowLeft') move(at - 1);
  };
  useEffect(() => { const f = (e) => keys.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);

  const state = useMemo(() => (i, j) => {
    const id = round.ids[i], c = round.choices[id], m = marks[id];
    if (m) return j === m.answer ? 'right' : j === c ? 'wrong' : '';
    return j === c ? 'picked' : '';
  }, [round, marks]);

  if (!round) return null;
  const track = q?.id.split('.')[0];
  const head = (
    <header className="from-right grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 pt-5 sm:pt-8">
      <a href="#/" className="round" aria-label="Leave for now. This round stays saved."><House size={20} /></a>
      <div className="min-w-0"><p className="truncate text-lg leading-tight font-semibold tracking-[-0.03em]">{round.label}</p><p className="text-[0.9375rem] leading-tight text-soft">{seen ? 'Seen round' : 'Unseen round'}</p></div>
      <span className="ticket-top !rounded-full px-5 py-3.5 lg:hidden"><Timer deadline={round.deadline} started={round.started} className="text-xl [&>small]:text-[0.72em]" /></span>
    </header>
  );
  if (!q) return <main className="page">{head}{fault ? <Fault retry={fetchAll}>{fault}</Fault> : <Wait text="Preparing your paper" />}</main>;
  const flagged = round.flags.includes(at), last = at === total - 1;

  return (
    <main ref={page} className="page">
      {head}
      <div className="from-right mt-5 h-2.5 overflow-hidden rounded-full bg-wash" aria-hidden="true"><div className="hatch h-full rounded-full bg-fire transition-[width] duration-500" style={{ width: `${answered / total * 100}%` }} /></div>
      <div className={`mt-5 grid items-start gap-8 ${total > 20 ? 'lg:grid-cols-[minmax(0,1fr)_24rem]' : 'lg:grid-cols-[minmax(0,1fr)_20rem]'}`}>
        <div ref={card} className="min-w-0">
          <section className="card from-right p-5 sm:p-8">
            <div className="flex items-center gap-3">
              <Disc track={track} className="!size-10" />
              <h1 ref={title} tabIndex={-1} className="min-w-0 flex-1 !text-[1.0625rem] !tracking-[-0.02em] outline-none">Question {at + 1} <span className="font-normal text-soft">of {total}</span></h1>
              <span className="chip capitalize">{q.level}</span>
            </div>
            <div className="slide mt-5"><Rich text={q.text} className="text-[1.25rem] leading-[1.42] font-medium tracking-[-0.018em] sm:text-[1.4375rem]" /></div>
            <p className="mt-4 text-[0.9375rem] text-soft">{q.topic}</p>
          </section>
          <div className="mt-3 grid gap-2" role="group" aria-label="Options">
            {q.options.map((o, j) => {
              const s = state(at, j);
              return (
                <div key={`${q.id}${j}`} className="rise"><button data-opt={j} data-state={s} className="item opt slide" onClick={() => choose(j)} disabled={!!mark || busy} aria-pressed={round.choices[q.id] === j}>
                  <span className="letter">{s === 'right' ? <Check size={21} strokeWidth={2.75} aria-hidden="true" /> : s === 'wrong' ? <X size={21} strokeWidth={2.75} aria-hidden="true" /> : LETTERS[j]}</span>
                  <span className="words"><Rich text={o} /></span>
                  {s === 'right' && <span className="self-center font-semibold text-ok">Correct</span>}
                  {s === 'wrong' && <span className="self-center font-semibold text-bad">Not this</span>}
                </button></div>
              );
            })}
          </div>
          <div aria-live="polite">
            {mark && (
              <div className={`why mt-3 scroll-mb-32 rounded-[1.75rem] p-5 sm:p-6 ${mark.correct ? 'bg-okwash' : 'bg-badwash'}`}>
                <p className={`text-lg font-semibold ${mark.correct ? 'text-ok' : 'text-bad'}`}>{mark.correct ? 'Correct' : `Incorrect. The answer is ${LETTERS[mark.answer]}.`}</p>
                <Rich text={mark.why} className="mt-1.5" />
              </div>
            )}
          </div>
          <Fault>{fault}</Fault>
          <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 flex justify-center px-4 lg:sticky lg:bottom-9 lg:mt-7 lg:px-0">
            <div className="bar-glass pointer-events-auto flex items-center gap-1" role="group" aria-label="Move through the paper">
              <button className="round" onClick={() => move(at - 1)} disabled={at === 0} aria-label="Previous question"><ArrowLeft size={20} /></button>
              <button className="flex h-12 items-center gap-1.5 rounded-full px-2.5 font-medium sm:px-4 hover:bg-white/50" aria-pressed={flagged} onClick={() => update((r) => ({ flags: flagged ? r.flags.filter((x) => x !== at) : [...r.flags, at] }))}><Bookmark size={19} fill={flagged ? 'var(--color-amber)' : 'none'} aria-hidden="true" />{flagged ? 'Marked' : 'Mark'}</button>
              <button className="flex h-12 items-center gap-1.5 rounded-full px-2.5 font-medium sm:px-4 hover:bg-white/50 lg:hidden" onClick={() => setAsk('sheet')}><LayoutGrid size={19} aria-hidden="true" />Sheet</button>
              <button className="btn-ink !min-h-12 border-0 !px-5 sm:!px-6" onClick={() => (last ? tryFinish() : move(at + 1))} disabled={last && busy}>{last ? 'Finish' : 'Next'}{!last && <ArrowRight size={19} aria-hidden="true" />}</button>
            </div>
          </div>
        </div>
        <aside className="hidden gap-3 lg:sticky lg:top-8 lg:grid" aria-label="Clock and answer sheet">
          <Ticket className="rise" label={round.deadline ? 'Time left' : 'Time spent'} chip={seen ? 'Seen' : 'Unseen'} note={<p><span className="font-semibold text-lime">{answered} of {total}</span> <span className="text-[#a0a0a8]">answered</span></p>}
            actions={<button onClick={tryFinish} disabled={busy}><Flag size={19} aria-hidden="true" />Finish round</button>}>
            <Timer deadline={round.deadline} started={round.started} onEnd={finish} className="text-[4rem]" />
          </Ticket>
          <div className="card rise max-h-[calc(100dvh-22rem)] min-h-56 overflow-y-auto p-3"><BubbleSheet count={total} state={state} current={at} flags={round.flags} onPick={move} /></div>
          <p className="text-center text-[0.875rem] text-soft">Keys: A to D to answer, arrows to move</p>
        </aside>
      </div>
      <Dialog open={ask === 'finish'} onClose={() => setAsk((a) => (a === 'finish' ? '' : a))} label="Finish round">
        <h2>Finish now?</h2>
        <p className="mt-2 text-soft">{total - answered} {total - answered === 1 ? 'question has' : 'questions have'} no answer yet. {total - answered === 1 ? 'It' : 'They'} will score zero.</p>
        <div className="mt-6 grid gap-2.5"><button className="btn-ink" onClick={finish}>Finish round</button><button className="btn-plain" onClick={() => setAsk('')}>Keep going</button></div>
      </Dialog>
      <Dialog open={ask === 'sheet'} onClose={() => setAsk((a) => (a === 'sheet' ? '' : a))} label="Answer sheet">
        <div className="mb-4 flex items-center justify-between"><h2>{answered} of {total} answered</h2><button className="round" onClick={() => setAsk('')} aria-label="Close"><X size={20} /></button></div>
        <BubbleSheet count={total} state={state} current={at} flags={round.flags} onPick={move} />
        <button className="btn-ink mt-5 w-full" onClick={tryFinish} disabled={busy}>Finish round</button>
      </Dialog>
    </main>
  );
}

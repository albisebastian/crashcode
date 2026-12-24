import { useEffect, useMemo, useRef, useState } from 'react';
import { api, go, heldQuestions, hold, load, save, saveAttempt } from './lib.js';
import { calm, gsap, useMotion } from './motion.js';
import { BubbleSheet, Dialog, Fault, LETTERS, Logo, Rich, Timer, Wait } from './ui.jsx';

export default function Round() {
  const [round, setRound] = useState(() => load('round'));
  const [qs, setQs] = useState(() => (round ? heldQuestions(round.ids) : null));
  const [marks, setMarks] = useState({}); // seen rounds: id -> { answer, why, correct }
  const [fault, setFault] = useState('');
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState('');
  const card = useRef(null), sending = useRef(false), title = useRef(null), moved = useRef(false);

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
  useMotion(card, () => { gsap.from('.slide', { autoAlpha: 0, x: 18, duration: 0.28, stagger: 0.02 }); }, [at, !!qs]);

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
  const head = (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="page flex h-16 items-center gap-4">
        <Logo word={false} />
        <span className="min-w-0 flex-1 truncate">{round.label}<span className="hidden text-soft sm:inline"> · {seen ? 'Seen' : 'Unseen'}</span></span>
        <Timer deadline={round.deadline} started={round.started} onEnd={finish} />
        <button className="btn-ink min-h-10 px-4" onClick={tryFinish} disabled={busy || !qs}>Finish</button>
      </div>
      <div className="h-0.5 bg-line"><div className="h-full origin-left bg-blue transition-transform duration-300" style={{ transform: `scaleX(${answered / total})` }} /></div>
    </header>
  );
  if (!q) return <>{head}<div className="page">{fault ? <Fault retry={fetchAll}>{fault}</Fault> : <Wait text="Preparing your paper" />}</div></>;
  const flagged = round.flags.includes(at);

  return (
    <>
      {head}
      <main className={`page grid gap-12 pt-8 pb-32 lg:pb-16 ${total > 20 ? 'lg:grid-cols-[minmax(0,1fr)_23rem]' : 'lg:grid-cols-[minmax(0,1fr)_14rem]'}`}>
        <div ref={card} className="min-w-0 max-w-[44rem]">
          <div className="flex items-baseline justify-between gap-4 text-soft">
            <h1 ref={title} tabIndex={-1} className="font-sans !text-[1.0625rem] !tracking-normal outline-none">Question {at + 1} of {total}</h1>
            <span className="text-right text-[0.9375rem]">{q.topic}, {q.level}</span>
          </div>
          <div className="slide mt-5"><Rich text={q.text} className="text-[1.3125rem] leading-[1.45] sm:text-2xl sm:leading-[1.42]" /></div>
          <div className="mt-7 grid gap-2.5" role="group" aria-label="Options">
            {q.options.map((o, j) => {
              const s = state(at, j);
              return (
                <button key={`${q.id}${j}`} data-opt={j} data-state={s} className="opt slide" onClick={() => choose(j)} disabled={!!mark || busy} aria-pressed={round.choices[q.id] === j}>
                  <span className="bubble"><span>{LETTERS[j]}</span></span>
                  <span className="words"><Rich text={o} /></span>
                  {s === 'right' && <span className="pt-0.5 font-normal text-ok">Correct</span>}
                  {s === 'wrong' && <span className="pt-0.5 font-normal text-bad">Not this</span>}
                </button>
              );
            })}
          </div>
          <div aria-live="polite">
            {mark && (
              <div className={`why mt-5 scroll-mb-28 border-l-2 pl-4 ${mark.correct ? 'border-ok' : 'border-bad'}`}>
                <p className={`font-normal ${mark.correct ? 'text-ok' : 'text-bad'}`}>{mark.correct ? 'Correct' : `Incorrect. The answer is ${LETTERS[mark.answer]}.`}</p>
                <Rich text={mark.why} className="mt-1" />
              </div>
            )}
          </div>
          <Fault>{fault}</Fault>
          <div className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-2 border-t border-line bg-white px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0">
            <button className="btn-line px-4" onClick={() => move(at - 1)} disabled={at === 0}>Back</button>
            <button className="btn-text" aria-pressed={flagged} onClick={() => update((r) => ({ flags: flagged ? r.flags.filter((x) => x !== at) : [...r.flags, at] }))}>{flagged ? 'Unmark' : 'Mark'}</button>
            <button className="btn-text lg:hidden" onClick={() => setAsk('sheet')}>Sheet</button>
            {at < total - 1 ? <button className="btn-blue ml-auto px-7" onClick={() => move(at + 1)}>Next</button> : <button className="btn-blue ml-auto" onClick={tryFinish} disabled={busy}>Finish</button>}
          </div>
          <p className="mt-6 hidden text-sm text-soft lg:block">Keys: A to D to answer, arrows to move.</p>
        </div>
        <aside className="hidden lg:block" aria-label="Answer sheet">
          <div className="sheet sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto p-4">
            <p className="mb-3 px-1.5 text-[0.9375rem]">{answered} of {total} answered</p>
            <BubbleSheet count={total} state={state} current={at} flags={round.flags} onPick={move} />
          </div>
        </aside>
      </main>
      <Dialog open={ask === 'finish'} onClose={() => setAsk('')} label="Finish round">
        <h2>Finish now?</h2>
        <p className="mt-3">{total - answered} {total - answered === 1 ? 'question has' : 'questions have'} no answer yet. {total - answered === 1 ? 'It' : 'They'} will score zero.</p>
        <div className="mt-6 flex flex-wrap gap-3"><button className="btn-blue" onClick={finish}>Finish round</button><button className="btn-line" onClick={() => setAsk('')}>Keep going</button></div>
      </Dialog>
      <Dialog open={ask === 'sheet'} onClose={() => setAsk('')} label="Answer sheet">
        <div className="mb-4 flex items-center justify-between"><h2>{answered} of {total} answered</h2><button className="btn-text" onClick={() => setAsk('')}>Close</button></div>
        <BubbleSheet count={total} state={state} current={at} flags={round.flags} onPick={move} />
      </Dialog>
    </>
  );
}

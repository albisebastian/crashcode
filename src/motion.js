import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
gsap.registerPlugin(useGSAP);
gsap.defaults({ ease: 'power3.out', duration: 0.5 });

export { gsap, useGSAP };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Run an animation inside `ref` when `deps` change. Skipped for people who ask for less motion.
export function useMotion(ref, fn, deps = []) {
  useGSAP(() => { if (!calm()) fn(); }, { scope: ref, dependencies: deps, revertOnUpdate: true });
}

// A page arriving: the header and first card slide in from the right, the rest rises, then art and bars.
// Fades use opacity, not autoAlpha: a hidden field would lose the cursor.
export function useEnter(ref, deps = []) {
  useMotion(ref, () => {
    const tl = gsap.timeline(), find = gsap.utils.selector(ref);
    const add = (name, vars, at, each) => { const els = find(name); if (els.length) tl.from(els, { opacity: 0, clearProps: 'transform,opacity', stagger: { amount: Math.min(0.55, els.length * each) }, ...vars }, at); };
    add('.from-right', { x: 70, duration: 0.55 }, 0, 0.05);
    add('.rise', { y: 32, duration: 0.6 }, 0.2, 0.07);
    add('.art', { x: 50, y: 50, duration: 0.7, ease: 'back.out(1.3)' }, 0.55, 0.12);
    const bars = find('.bar');
    if (bars.length) tl.from(bars, { scaleY: 0.03, transformOrigin: '50% 100%', duration: 0.75, stagger: 0.12, ease: 'back.out(1.15)', clearProps: 'transform' }, 0.35);
  }, deps);
}

// Slides the black pill inside `ref` to whatever matches `sel`.
export function useSlider(ref, sel, dep) {
  const first = useRef(true);
  useLayoutEffect(() => {
    const box = ref.current, pill = box.querySelector('.slider');
    const put = (move) => {
      const el = box.querySelector(sel);
      if (!el) { gsap.set(pill, { autoAlpha: 0 }); return; }
      gsap.to(pill, { x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight, autoAlpha: 1, duration: move ? 0.45 : 0, ease: 'back.out(1.25)', overwrite: true });
    };
    put(!first.current && !calm());
    first.current = false;
    let seen = false;
    const watch = new ResizeObserver(() => { if (seen) put(false); seen = true; });
    watch.observe(box);
    document.fonts?.ready.then(() => { if (box.isConnected && !gsap.isTweening(pill)) put(false); });
    return () => watch.disconnect();
  }, [dep]);
}

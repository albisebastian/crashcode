import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
gsap.registerPlugin(useGSAP);
gsap.defaults({ ease: 'power3.out', duration: 0.4 });

export { gsap, useGSAP };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Run an animation inside `ref` when `deps` change. Skipped for people who ask for less motion.
export function useMotion(ref, fn, deps = []) {
  useGSAP(() => { if (!calm()) fn(); }, { scope: ref, dependencies: deps, revertOnUpdate: true });
}

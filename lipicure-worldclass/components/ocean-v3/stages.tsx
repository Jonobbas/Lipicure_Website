"use client";

import { useEffect, useRef } from "react";
import type { MorphStage, StageOptions } from "@/lib/ocean/morph-stage";
import type { Cloud } from "@/lib/ocean/shapes";
import type { LivingLab } from "@/lib/ocean/living-lab";

type Shapes = typeof import("@/lib/ocean/shapes");
const FISH = "/images/silver-pelagic-fish-blue-v2.webp";

/** Calls `start` once the element is close to the viewport, and cleans up after it. */
function useNear(ref: React.RefObject<HTMLElement | null>, start: () => () => void) {
  const go = useRef(start);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !stop) { stop = go.current(); io.disconnect(); } }, { rootMargin: "500px" });
    io.observe(el);
    return () => { io.disconnect(); stop?.(); };
  }, [ref]);
}

function useStage(index: number, shapes: (s: Shapes, n: number, fish?: HTMLImageElement) => (() => Cloud)[], opt: StageOptions, needsFish = false) {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<MorphStage | undefined>(undefined), want = useRef(index);
  want.current = index;
  useNear(canvas, () => {
    let gone = false;
    Promise.all([import("@/lib/ocean/morph-stage"), import("@/lib/ocean/shapes"), needsFish ? import("@/lib/ocean/gl").then((g) => g.loadImage(FISH)) : undefined]).then(([m, s, fish]) => {
      if (gone || !canvas.current) return;
      const n = m.MorphStage.count(opt.count);
      stage.current = new m.MorphStage(canvas.current, shapes(s, n, fish), opt); stage.current.show(want.current);
      canvas.current.classList.add("is-live");
    }).catch(() => { /* decorative: the text stands on its own */ });
    return () => { gone = true; stage.current?.destroy(); stage.current = undefined; };
  });
  useEffect(() => { stage.current?.show(index); }, [index]);
  return canvas;
}

export function ProductStage({ index }: { index: number }) {
  const ref = useStage(index, (s, n, fish) => [() => s.sardine(n, fish!), () => s.epa(n), () => s.proteins(n), () => s.collagen(n), () => s.peptides(n), () => s.chitosan(n), () => s.minerals(n), () => s.pigments(n), () => s.actives(n)], { count: 17000, scale: .78, offset: [0, .06] }, true);
  return <canvas className="morph-canvas" ref={ref} aria-hidden="true"/>;
}

export function PearlStage({ index }: { index: number }) {
  const ref = useStage(index, (s, n) => [() => s.opportunity(n), () => s.processModel(n), () => s.designSpace(n), () => s.validation(n), () => s.packageShape(n)], { count: 14000, scale: .82, tilt: .34 });
  return <canvas className="morph-canvas" ref={ref} aria-hidden="true"/>;
}

const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const heatCycle = (t: number) => { const s = t % 10; return ease(1.4, 6.4, s) * (1 - ease(8, 9.8, s)); };

/** The same omega-3 molecule on both routes: heated until it breaks up, or kept whole. */
export function MoleculeStage({ heated = false }: { heated?: boolean }) {
  const ref = useStage(0, (s, n) => [() => s.epa(n)], { count: 8000, scale: .86, tilt: .3, heat: heated ? heatCycle : undefined });
  return <canvas className="morph-canvas molecule-canvas" ref={ref} aria-hidden="true"/>;
}

export function FinalOcean() {
  const host = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useNear(host, () => {
    let lab: LivingLab | undefined, gone = false;
    import("@/lib/ocean/living-lab").then(({ LivingLab }) => { if (!gone && canvas.current && host.current?.parentElement) lab = new LivingLab(canvas.current, host.current.parentElement, { surface: true }); }).catch(() => { /* gradient background remains */ });
    return () => { gone = true; lab?.destroy(); };
  });
  return <div className="final-ocean" ref={host} aria-hidden="true"><canvas ref={canvas}/></div>;
}

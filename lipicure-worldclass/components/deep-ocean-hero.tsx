"use client";

import { useEffect, useRef, useState } from "react";
import type { LivingLab } from "@/lib/ocean/living-lab";

const stations = [
  { title: "Assay station concept", text: "Robotic handling and sensor-led observation support reproducible marine-bioprocess experiments." },
  { title: "Digital observation layer", text: "Live process signals are translated into models, decision support and an auditable evidence trail." },
  { title: "Biomass integrity check", text: "The first principle is preservation: temperature, oxygen exposure and quality risk are monitored before value is lost." },
];

/** Points in the hero photograph (1672 x 941) that each station belongs to. */
const anchors: [number, number][] = [[1049, 498], [1318, 335], [1106, 562]];

export default function DeepOceanHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const depthRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const spots = useRef<(HTMLButtonElement | null)[]>([]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [station, setStation] = useState<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current, hero = heroRef.current;
    if (!canvas || !hero) return;
    let lab: LivingLab | undefined, gone = false, shown = "";
    // hotspots never sit on top of the headline
    const textEdge = { x: 0, y: 0 };
    const measure = () => { const t = textRef.current; if (t) { textEdge.x = t.offsetLeft + t.offsetWidth; textEdge.y = t.offsetTop + t.offsetHeight + 14; } };
    measure(); addEventListener("resize", measure);
    import("@/lib/ocean/living-lab").then(({ LivingLab }) => {
      if (gone) return;
      lab = new LivingLab(canvas, hero, {
        onReady: () => hero.classList.add("is-live"),
        onDepth: (p) => { const d = (38.5 * p).toFixed(1).padStart(5, "0"); if (d !== shown && depthRef.current) depthRef.current.textContent = shown = d; },
        onFrame: (l) => spots.current.forEach((el, i) => {
          if (!el) return;
          const [x, y] = l.project(...anchors[i]);
          const out = x < 24 || x > hero.clientWidth - 24 || y > hero.clientHeight - 110 || (x < textEdge.x && y < textEdge.y);
          el.style.transform = `translate3d(${x - 22}px,${y - 22}px,0)`; el.style.visibility = out ? "hidden" : "visible";
        }),
      });
    }).catch(() => { /* the photograph behind the canvas stays in place */ });
    return () => { gone = true; removeEventListener("resize", measure); lab?.destroy(); };
  }, []);

  useEffect(() => {
    if (station === null) return;
    const opener = spots.current[station]; closeRef.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setStation(null); if (e.key === "Tab") { e.preventDefault(); closeRef.current?.focus(); } };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); opener?.focus({ preventScroll: true }); };
  }, [station]);

  return <section className="ocean-hero" ref={heroRef}>
    <div className="hero-image"/><canvas className="hero-canvas" ref={canvasRef} aria-hidden="true"/><div className="ocean-lens"/>
    <header className="hero-nav"><div className="shell nav-inner"><a href="#top" className="brand">Lipi<span>Cure</span><small>MARINE BIOTECH TRANSLATION</small></a><nav className="nav-links" aria-label="Main navigation"><a href="#lead-project">Live project</a><a href="#pearl-x">PEARL-X</a><a href="#team">Team</a><a href="/ai-biotech-research">AI Research</a><a href="https://www.linkedin.com/company/lipicure-deeptech/" target="_blank" rel="noreferrer">LinkedIn</a><a className="nav-cta" href="/build-together">Build together ↗</a></nav></div></header>
    <div className="depth-readout" aria-label="Hero scene depth from 37 to 40 metres below sea level"><span>− 37 M</span><i/><b>DESCENDING TO THE LIPICURE VISION / <span ref={depthRef}>038.5</span> M</b><i/><span>− 40 M</span></div>
    <div className="shell hero-copy" id="top"><div className="hero-content" ref={textRef}><div className="hero-label"><i/>MARINE BIOTECH TRANSLATION · INDIA</div><h1>Marine Biotech,<span>Translated.</span></h1><p>Scientists, engineers and industry specialists, building India&apos;s marine biotech translation platform — turning ocean science into licensable technologies.</p></div></div>
    {stations.map((item,i)=><button key={item.title} ref={(el)=>{spots.current[i]=el}} className={`hotspot hotspot-${["one","two","three"][i]}`} onClick={()=>setStation(i)} aria-label={`Inspect ${item.title}`}><span className="hotspot-label">{item.title.toUpperCase()}</span></button>)}
    <div className="hero-deck"><div className="shell deck-inner"><div className="lab-status"><div className="status-cell"><span>LEAD PROJECT</span><strong><i/>OMEGA-3 TRANSLATION</strong></div><div className="status-cell"><span>BUILD MODE</span><strong>OPEN · GOVERNED</strong></div><div className="status-cell"><span>MISSION</span><strong>SCIENCE → TECHNOLOGY</strong></div></div><a href="#opportunity" className="scroll-cue">SCROLL TO DESCEND<i/></a></div></div>
    {station!==null&&<div className="lab-modal" role="dialog" aria-modal="true" aria-label={stations[station].title} onClick={()=>setStation(null)}><article className="modal-card" onClick={e=>e.stopPropagation()}><button ref={closeRef} onClick={()=>setStation(null)} aria-label="Close">×</button><span>LAB NODE {String(station+1).padStart(2,"0")}</span><h2>{stations[station].title}</h2><p>{stations[station].text}</p></article></div>}
  </section>;
}

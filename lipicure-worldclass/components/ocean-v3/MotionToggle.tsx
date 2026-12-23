"use client";

import { useEffect, useState } from "react";
import { motionOn, onMotion, setMotion } from "@/lib/ocean/motion";

/** Lets anyone pause or start the page's motion, whatever their device setting is. */
export default function MotionToggle() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => { const sync = () => setOn(motionOn()); sync(); return onMotion(sync); }, []);
  // on phones it steps aside while reading down, and returns on the way up
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let y = scrollY;
    const f = () => { if (Math.abs(scrollY - y) < 8) return; setTucked(scrollY > y && scrollY > innerHeight * .6); y = scrollY; };
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  if (on === null) return null;
  const label = on ? "Pause motion" : "Play motion";
  return <button type="button" className={`motion-toggle${on ? "" : " is-paused"}${tucked && on ? " is-tucked" : ""}`} onClick={() => setMotion(!on)} aria-label={label} title={label}>
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">{on ? <path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/> : <path d="M8 4.8v14.4L19.5 12z"/>}</svg>
    {!on && <span>{label}</span>}
  </button>;
}

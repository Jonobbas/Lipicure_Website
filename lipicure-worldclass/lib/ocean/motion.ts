/**
 * One switch for all decorative motion on the site.
 * Follows the visitor's "reduce motion" setting until they choose for themselves.
 */
const KEY = "lipicure-motion";
const EVENT = "lipicure:motion";

export function motionOn() {
  if (typeof document === "undefined") return true;
  const set = document.documentElement.dataset.motion;
  if (set) return set === "on";
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setMotion(on: boolean) {
  document.documentElement.dataset.motion = on ? "on" : "off";
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage unavailable */ }
  dispatchEvent(new CustomEvent(EVENT));
}

export function onMotion(fn: () => void) {
  addEventListener(EVENT, fn);
  return () => removeEventListener(EVENT, fn);
}

/** Runs before first paint so the page never flashes the wrong state. */
export const motionBoot = `(function(){var d=document.documentElement,v;try{v=localStorage.getItem("${KEY}")}catch(e){}d.dataset.motion=v||(matchMedia("(prefers-reduced-motion: reduce)").matches?"off":"on")})()`;

import { useSettings } from "./useSettings.js";

const { shipLaunch } = useSettings();

const STAGGER_MS = 1500;

const announced = new Set();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let listener = null;

function onLaunch(fn) {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

function launch(rocket) {
  if (!reducedMotion.matches) listener?.(rocket);
}

function announce(rockets) {
  const fresh = rockets.filter((r) => !announced.has(r.id));
  for (const r of fresh) announced.add(r.id);
  if (!shipLaunch.value) return;
  fresh.forEach((rocket, n) =>
    setTimeout(() => launch(rocket), n * STAGGER_MS),
  );
}

function replay(rocket) {
  if (shipLaunch.value) launch(rocket);
}

export function useShipLaunch() {
  return { announce, launch, replay, onLaunch };
}

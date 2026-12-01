import { ref } from "vue";

const VISIBLE_MS = 8000;
const STAGGER_MS = 1500;
const MAX_VISIBLE = 4;

const toasts = ref([]);
const announced = new Set();
let seq = 0;

function dismiss(key) {
  toasts.value = toasts.value.filter((t) => t.key !== key);
}

// Each showing gets its own key, so replaying an issue that is still on
// screen restarts its toast instead of stacking a duplicate.
function show(issue) {
  const toast = { ...issue, key: ++seq };
  toasts.value = [
    ...toasts.value.filter((t) => t.id !== issue.id),
    toast,
  ].slice(-MAX_VISIBLE);
  setTimeout(() => dismiss(toast.key), VISIBLE_MS);
}

function announce(issues) {
  const fresh = issues.filter((i) => !announced.has(i.id));
  for (const i of fresh) announced.add(i.id);
  fresh.forEach((issue, n) => setTimeout(() => show(issue), n * STAGGER_MS));
}

export function useShipToasts() {
  return { toasts, announce, show, dismiss };
}

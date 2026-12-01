import { markRaw } from "vue";
import { toast } from "vue-sonner";
import ShipToast from "../components/ShipToast.vue";

const VISIBLE_MS = 8000;
const STAGGER_MS = 1500;

const announced = new Set();
const shown = new Map();
let seq = 0;

// Each showing gets its own toast id, so replaying an issue that is still on
// screen restarts its toast instead of stacking a duplicate.
function show(issue) {
  if (shown.has(issue.id)) toast.dismiss(shown.get(issue.id));
  const toastId = `${issue.id}:${++seq}`;
  shown.set(issue.id, toastId);
  toast.custom(markRaw(ShipToast), {
    id: toastId,
    duration: VISIBLE_MS,
    unstyled: true,
    componentProps: { issue, toastId },
    onDismiss: () => forget(issue.id, toastId),
    onAutoClose: () => forget(issue.id, toastId),
  });
}

function forget(issueId, toastId) {
  if (shown.get(issueId) === toastId) shown.delete(issueId);
}

function announce(issues) {
  const fresh = issues.filter((i) => !announced.has(i.id));
  for (const i of fresh) announced.add(i.id);
  fresh.forEach((issue, n) => setTimeout(() => show(issue), n * STAGGER_MS));
}

export function useShipToasts() {
  return { announce, show };
}

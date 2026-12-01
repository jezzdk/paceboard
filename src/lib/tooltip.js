// v-tip: lightweight hover tooltip shared by all charts.
// Usage: v-tip="'Text'" — newlines become line breaks. Falsy value disables it.

let el = null;
let active = null;

function tipEl() {
  if (!el) {
    el = document.createElement("div");
    el.className = "pb-tip";
    el.setAttribute("role", "tooltip");
    document.body.appendChild(el);
  }
  return el;
}

function position(target) {
  const tip = tipEl();
  const r = target.getBoundingClientRect();
  const t = tip.getBoundingClientRect();
  const gap = 8;
  let left = r.left + r.width / 2 - t.width / 2;
  left = Math.max(gap, Math.min(left, window.innerWidth - t.width - gap));
  let top = r.top - t.height - gap;
  if (top < gap) top = r.bottom + gap;
  tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

function show(target) {
  const text = target._tip;
  if (!text) return;
  active = target;
  const tip = tipEl();
  tip.textContent = text;
  tip.dataset.open = "true";
  position(target);
}

function hide(target) {
  if (active !== target) return;
  active = null;
  if (el) el.dataset.open = "false";
}

export const tooltip = {
  mounted(target, binding) {
    target._tip = binding.value;
    target._tipShow = () => show(target);
    target._tipHide = () => hide(target);
    target.addEventListener("mouseenter", target._tipShow);
    target.addEventListener("mouseleave", target._tipHide);
    target.addEventListener("focus", target._tipShow);
    target.addEventListener("blur", target._tipHide);
  },
  updated(target, binding) {
    target._tip = binding.value;
    if (active === target) show(target);
  },
  beforeUnmount(target) {
    hide(target);
    target.removeEventListener("mouseenter", target._tipShow);
    target.removeEventListener("mouseleave", target._tipHide);
    target.removeEventListener("focus", target._tipShow);
    target.removeEventListener("blur", target._tipHide);
  },
};

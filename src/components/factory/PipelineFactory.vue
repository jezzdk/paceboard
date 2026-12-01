<template>
  <div class="relative">
    <div
      ref="host"
      class="w-full"
      :style="{ height: `${height}px` }"
    />
    <div
      v-if="hover"
      class="absolute z-10 pointer-events-none max-w-[260px] rounded-[var(--radius-badge)] bg-ink text-panel px-[10px] py-[7px] shadow-[var(--shadow-card)]"
      :style="tooltipStyle"
    >
      <div class="font-mono text-[10.5px] opacity-70">
        {{ hover.item.identifier }} · {{ hover.item.state }}
      </div>
      <div class="text-[12px] font-[600] leading-snug line-clamp-2">
        {{ hover.item.title }}
      </div>
      <div class="font-mono text-[10.5px] opacity-70 mt-[2px]">
        {{ hover.item.owner || "Unassigned" }}{{ age(hover.item) }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";

import { isDark } from "../../composables/useTheme.js";

const DAY = 86_400_000;
const MIN_HEIGHT = 170;
const MAX_HEIGHT = 340;

const props = defineProps({
  items: { type: Array, default: () => [] },
  shipped: { type: Array, default: () => [] },
});

const host = ref(null);
const hover = ref(null);
const height = ref(220);
let scene = null;
// The panel mounts before the first fetch lands; that first real batch is
// placed as-is rather than dropped in crate by crate.
let primed = false;
let disposed = false;

const tooltipStyle = computed(() => {
  const { x, y } = hover.value;
  const flip = x > (host.value?.clientWidth ?? 0) - 270;
  return {
    left: `${flip ? x - 12 : x + 12}px`,
    top: `${y + 12}px`,
    transform: flip ? "translateX(-100%)" : undefined,
  };
});

// Sized to the scene so a wide panel doesn't letterbox a short belt.
function fitHeight(ratio) {
  const next = Math.round(
    Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, host.value.clientWidth * ratio * 1.06)),
  );
  if (Math.abs(next - height.value) > 2) height.value = next;
}

function age(item) {
  if (item.startedAt == null) return "";
  const days = Math.floor((Date.now() - item.startedAt) / DAY);
  return days < 1 ? " · started today" : ` · in progress ${days}d`;
}

onMounted(async () => {
  const { createFactory } = await import("./scene.js");
  if (disposed) return;
  scene = createFactory(host.value, {
    onHover: (h) => (hover.value = h),
    onSelect: (item) => window.open(item.url, "_blank", "noopener"),
    onAspect: fitHeight,
  });
  sync(props.items);
});

function sync(items) {
  if (!scene) return;
  scene.sync(items, primed ? props.shipped : [], { instant: !primed });
  primed ||= items.length > 0;
}

watch(() => props.items, sync);
watch(isDark, () => scene?.setTheme());

onUnmounted(() => {
  disposed = true;
  scene?.dispose();
});
</script>

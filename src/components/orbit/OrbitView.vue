<template>
  <div class="fixed inset-0 bg-[#070b16]">
    <div
      ref="host"
      class="absolute inset-x-0 bottom-0 top-[76px] overflow-hidden"
    />
    <div
      class="absolute left-[28px] bottom-[20px] font-mono text-[11px] text-slate-400 pointer-events-none"
    >
      {{ assigned.length }} in progress · {{ props.members.length }} members ·
      moons turn redder the longer work is in progress
    </div>
    <div
      v-if="hover"
      class="absolute z-10 pointer-events-none max-w-[260px] rounded-[var(--radius-badge)] bg-ink text-panel px-[10px] py-[7px] shadow-[var(--shadow-card)]"
      :style="tooltipStyle"
    >
      <template v-if="hover.item">
        <div class="font-mono text-[10.5px] opacity-70">
          {{ hover.item.identifier }} · {{ hover.item.state }}
        </div>
        <div class="text-[12px] font-[600] leading-snug line-clamp-2">
          {{ hover.item.title }}
        </div>
        <div class="font-mono text-[10.5px] opacity-70 mt-[2px]">
          {{ hover.item.owner || "Unassigned" }}{{ age(hover.item) }}
        </div>
      </template>
      <template v-else>
        <div class="text-[12px] font-[600]">{{ hover.planet.owner }}</div>
        <div class="font-mono text-[10.5px] opacity-70 mt-[2px]">
          {{
            hover.planet.count
              ? `${hover.planet.count} in progress · oldest ${hover.planet.oldest}d`
              : "Nothing in progress"
          }}
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";

const DAY = 86_400_000;

const props = defineProps({
  members: { type: Array, default: () => [] },
  items: { type: Array, default: () => [] },
  shippedIds: { type: Array, default: () => [] },
  shippedToday: { type: Number, default: 0 },
});

const host = ref(null);
const hover = ref(null);
let scene = null;
let disposed = false;
// Opening before the first fetch lands; that first real batch is placed
// as-is rather than popped in moon by moon.
let primed = false;
// Each refresh's ships fly in once, even if members change before the next.
const flown = new Set();

// Positioned against the whole view, while hover coordinates are relative to
// the canvas, which starts below the top bar.
const tooltipStyle = computed(() => {
  const { x, y } = hover.value;
  const top = host.value?.offsetTop ?? 0;
  const flip = x > (host.value?.clientWidth ?? 0) - 270;
  return {
    left: `${flip ? x - 12 : x + 12}px`,
    top: `${y + top + 12}px`,
    transform: flip ? "translateX(-100%)" : undefined,
  };
});

// Only work someone owns gets a moon; there is no planet for unassigned issues.
const assigned = computed(() => props.items.filter((i) => i.ownerId));

function age(item) {
  if (item.startedAt == null) return "";
  const days = Math.floor((Date.now() - item.startedAt) / DAY);
  return days < 1 ? " · started today" : ` · in progress ${days}d`;
}

function sync() {
  if (!scene) return;
  const shipped = props.shippedIds.filter((id) => !flown.has(id));
  shipped.forEach((id) => flown.add(id));
  scene.sync(
    props.members,
    assigned.value,
    primed ? shipped : [],
    props.shippedToday,
    { instant: !primed },
  );
  primed ||= assigned.value.length > 0 || props.members.length > 0;
}

onMounted(async () => {
  const { createOrbit } = await import("./scene.js");
  if (disposed) return;
  scene = createOrbit(host.value, {
    onHover: (h) => (hover.value = h),
    onSelect: (item) => window.open(item.url, "_blank", "noopener"),
  });
  sync();
});

watch(() => [assigned.value, props.members], sync);

onUnmounted(() => {
  disposed = true;
  scene?.dispose();
});
</script>

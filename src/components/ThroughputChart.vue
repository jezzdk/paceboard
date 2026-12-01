<template>
  <div
    class="bg-panel rounded-[var(--radius-card)] px-5 py-4 shadow-[var(--shadow-card)]"
  >
    <div class="flex items-baseline justify-between mb-4">
      <div>
        <div class="text-[13px] font-[600]">Throughput</div>
        <div class="text-[11px] text-faint font-mono mt-[1px]">
          Issues shipped · last 20 workdays
        </div>
      </div>
      <div class="text-[11px] font-mono text-faint">
        avg <span class="text-ink font-[600]">{{ props.baseline }}</span
        >/day
      </div>
    </div>

    <div class="flex items-end gap-[4px] h-[160px] relative">
      <!-- Baseline dashed line -->
      <div
        v-if="baselineY > 0"
        class="absolute left-0 right-0 border-t border-dashed border-blue/40 pointer-events-none"
        :style="{ bottom: baselineY + 'px' }"
      />

      <div
        v-for="(day, i) in props.data"
        :key="day.date"
        v-tip="throughputTip(day)"
        class="flex flex-col items-center justify-end gap-[3px] flex-1 min-w-0 h-full group cursor-default"
      >
        <div
          class="w-full rounded-t-[3px] transition-opacity group-hover:opacity-75"
          :style="{
            height: barHeight(day.count) + 'px',
            background: i >= props.data.length - 5 ? '#1d4ed8' : '#B9C3D6',
          }"
        />
        <div
          class="font-mono text-[9px] text-faint truncate w-full text-center leading-none"
        >
          {{ day.label }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  data: { type: Array, default: () => [] },
  baseline: { type: Number, default: 0 },
});

const max = computed(() => Math.max(...props.data.map((d) => d.count), 1));

const BAR_MAX_H = 148;

function barHeight(count) {
  return Math.max(2, Math.round((count / max.value) * BAR_MAX_H));
}

function throughputTip(day) {
  const n = `${day.count} ${day.count === 1 ? "issue" : "issues"} shipped`;
  if (!props.baseline) return `${day.label}\n${n}`;
  const diff = +(day.count - props.baseline).toFixed(1);
  const vs = diff === 0 ? "at avg" : `${diff > 0 ? "+" : ""}${diff} vs avg`;
  return `${day.label}\n${n} · ${vs}`;
}

const baselineY = computed(() => {
  if (!props.baseline || max.value === 0) return 0;
  return Math.round((props.baseline / max.value) * BAR_MAX_H) + 16;
});
</script>

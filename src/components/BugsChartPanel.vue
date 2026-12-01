<template>
  <div
    class="bg-panel rounded-[var(--radius-card)] px-5 py-4 shadow-[var(--shadow-card)] flex flex-col"
  >
    <div class="flex items-baseline justify-between mb-4">
      <div>
        <div class="text-[13px] font-[600]">Bug activity</div>
        <div class="text-[11px] text-faint font-mono mt-[1px]">
          Created vs fixed · last 5 workdays
        </div>
      </div>
      <div class="flex items-center gap-[14px]">
        <span class="flex items-center gap-[5px] text-[11px] text-faint">
          <span class="w-[8px] h-[8px] rounded-sm bg-red" />created
        </span>
        <span class="flex items-center gap-[5px] text-[11px] text-faint">
          <span class="w-[8px] h-[8px] rounded-sm bg-green" />fixed
        </span>
      </div>
    </div>

    <div
      v-if="!props.data.length"
      class="text-[12px] text-faint py-6 text-center"
    >
      No data
    </div>

    <div v-else class="flex-1 min-h-[140px] flex flex-col">
      <!-- Plot area: bars grow from a shared baseline -->
      <div
        class="flex-1 flex items-stretch gap-[6%] border-b border-line pt-[16px]"
      >
        <div
          v-for="day in props.data"
          :key="day.label"
          v-tip="`${day.label}\nCreated ${day.created} · Fixed ${day.fixed}`"
          class="flex-1 flex justify-center items-end gap-[4px] group cursor-default"
        >
          <div
            v-for="bar in [
              { key: 'created', n: day.created, cls: 'bg-red/80' },
              { key: 'fixed', n: day.fixed, cls: 'bg-green/80' },
            ]"
            :key="bar.key"
            class="relative flex-1 max-w-[32px] h-full flex items-end"
          >
            <div
              :class="[
                'w-full rounded-t-[3px] transition-opacity group-hover:opacity-75',
                bar.cls,
              ]"
              :style="{ height: barPct(bar.n) }"
            >
              <span
                v-if="bar.n > 0"
                class="absolute left-0 right-0 -translate-y-full pb-[2px] text-center font-mono text-[10px] text-muted leading-none"
                >{{ bar.n }}</span
              >
            </div>
          </div>
        </div>
      </div>
      <!-- Day labels -->
      <div class="flex gap-[6%] mt-[6px]">
        <div
          v-for="day in props.data"
          :key="day.label"
          class="flex-1 font-mono text-[10px] text-faint text-center leading-none whitespace-nowrap"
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
});

const max = computed(() =>
  Math.max(...props.data.flatMap((d) => [d.created, d.fixed]), 1),
);

function barPct(n) {
  return n > 0 ? `${(n / max.value) * 100}%` : "2px";
}
</script>

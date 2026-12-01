<template>
  <div
    class="bg-panel rounded-[var(--radius-card)] px-5 py-4 shadow-[var(--shadow-card)]"
  >
    <div class="flex items-baseline justify-between mb-4">
      <div>
        <div class="text-[13px] font-[600]">Pipeline</div>
        <div class="text-[11px] text-faint font-mono mt-[1px]">
          In-progress issues by state
        </div>
      </div>
      <div class="flex items-center gap-[10px]">
        <div
          role="group"
          aria-label="Pipeline view"
          class="flex items-center border border-line rounded-full bg-panel overflow-hidden"
        >
          <button
            v-for="opt in VIEW_OPTIONS"
            :key="opt.value"
            type="button"
            :aria-pressed="pipelineView === opt.value"
            :class="[
              'px-[9px] py-[3px] font-mono text-[10.5px] transition-colors',
              pipelineView === opt.value
                ? 'bg-ink text-panel'
                : 'text-muted hover:text-ink',
            ]"
            @click="setPipelineView(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
        <div class="font-mono text-[13px] font-[600]">
          {{ props.total }}
        </div>
      </div>
    </div>

    <PipelineFactory
      v-if="pipelineView === 'factory'"
      :items="props.items"
      :shipped="props.shipped"
    />

    <div
      v-else-if="props.states.length === 0"
      class="text-[12px] text-faint py-6 text-center"
    >
      No in-progress issues
    </div>

    <div v-else class="flex flex-col gap-[10px]">
      <div
        v-for="state in props.states"
        :key="state.name"
        v-tip="
          `${state.name}\n${state.count} of ${props.total} in progress · ${pct(state.count)}%`
        "
        class="flex flex-col gap-[4px] group cursor-default"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-[6px]">
            <span
              class="w-[8px] h-[8px] rounded-full shrink-0"
              :style="{ background: state.color }"
            />
            <span class="text-[12px] text-muted truncate">{{
              state.name
            }}</span>
          </div>
          <span class="font-mono text-[12px] text-faint ml-2 shrink-0">{{
            state.count
          }}</span>
        </div>
        <div class="h-[5px] rounded-full bg-inset overflow-hidden">
          <div
            class="h-full rounded-full transition-all group-hover:opacity-75"
            :style="{
              width:
                (props.total > 0 ? (state.count / props.total) * 100 : 0) + '%',
              background: state.color,
            }"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import PipelineFactory from "./factory/PipelineFactory.vue";
import { useSettings } from "../composables/useSettings.js";

const VIEW_OPTIONS = [
  { label: "Bars", value: "bars" },
  { label: "3D", value: "factory" },
];

const props = defineProps({
  states: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  items: { type: Array, default: () => [] },
  shipped: { type: Array, default: () => [] },
});

const { pipelineView, setPipelineView } = useSettings();

function pct(n) {
  return props.total > 0 ? Math.round((n / props.total) * 100) : 0;
}
</script>

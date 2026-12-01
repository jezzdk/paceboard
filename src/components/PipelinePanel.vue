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
      <div class="font-mono text-[13px] font-[600]">
        {{ props.total }}
      </div>
    </div>

    <div
      v-if="props.states.length === 0"
      class="text-[12px] text-faint py-6 text-center"
    >
      No in-progress issues
    </div>

    <div v-else class="flex flex-col gap-[10px]">
      <Tooltip v-for="state in props.states" :key="state.name">
        <TooltipTrigger as-child>
          <div class="flex flex-col gap-[4px] group cursor-default">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-[6px]">
                <span
                  class="w-[8px] h-[8px] rounded-full shrink-0"
                  :style="{ background: state.color }"
                />
                <span class="text-[12px] text-muted-foreground truncate">{{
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
                    (props.total > 0 ? (state.count / props.total) * 100 : 0) +
                    '%',
                  background: state.color,
                }"
              />
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          {{ state.name }}<br />{{ state.count }} of {{ props.total }} in
          progress · {{ pct(state.count) }}%
        </TooltipContent>
      </Tooltip>
    </div>
  </div>
</template>

<script setup>
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const props = defineProps({
  states: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
});

function pct(n) {
  return props.total > 0 ? Math.round((n / props.total) * 100) : 0;
}
</script>

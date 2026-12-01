<template>
  <div
    class="bg-panel rounded-[var(--radius-card)] px-5 py-4 shadow-[var(--shadow-card)]"
  >
    <div class="mb-4">
      <div class="text-[13px] font-[600]">Work mix</div>
      <div class="text-[11px] text-faint font-mono mt-[1px]">
        Shipped issues by type
      </div>
    </div>

    <div class="flex gap-[32px] flex-wrap">
      <div
        v-for="period in periods"
        :key="period.label"
        class="flex-1 min-w-[180px]"
      >
        <div class="text-[11px] font-mono text-faint mb-[8px]">
          {{ period.label }}
        </div>

        <div
          v-if="period.items.length === 0"
          class="text-[12px] text-faint py-2"
        >
          No data
        </div>
        <template v-else>
          <!-- Stacked bar -->
          <div
            class="flex h-[10px] rounded-full overflow-hidden gap-[2px] mb-[12px]"
          >
            <Tooltip v-for="item in period.items" :key="item.name">
              <TooltipTrigger as-child>
                <div
                  class="transition-opacity hover:opacity-75 cursor-default"
                  :style="{ width: item.pct + '%', background: item.fill }"
                />
              </TooltipTrigger>
              <TooltipContent>
                {{ item.name }} · {{ period.label.toLowerCase() }}<br />{{
                  item.count
                }}
                shipped · {{ item.pct }}%
              </TooltipContent>
            </Tooltip>
          </div>

          <!-- Legend -->
          <div class="flex flex-col gap-[6px]">
            <div
              v-for="item in period.items"
              :key="item.name"
              class="flex items-center justify-between"
            >
              <div class="flex items-center gap-[6px]">
                <span
                  class="w-[8px] h-[8px] rounded-sm shrink-0"
                  :style="{ background: item.fill }"
                />
                <span class="text-[12px] text-muted-foreground">{{
                  item.name
                }}</span>
              </div>
              <div class="flex items-center gap-[6px]">
                <span class="font-mono text-[11px] text-faint">{{
                  item.count
                }}</span>
                <span
                  class="font-mono text-[11px] text-faint w-[32px] text-right"
                  >{{ item.pct }}%</span
                >
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const props = defineProps({
  mix7: { type: Array, default: () => [] },
  mix30: { type: Array, default: () => [] },
});

const periods = computed(() => [
  { label: "Last 7 days", items: props.mix7 },
  { label: "Last 30 days", items: props.mix30 },
]);
</script>

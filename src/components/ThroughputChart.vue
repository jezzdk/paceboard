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

    <ChartContainer
      :config="chartConfig"
      class="aspect-auto h-[160px] [--vis-axis-tick-label-font-size:9px] [&_[data-vis-xy-container]]:[--vis-font-family:var(--font-mono)] [&_.tick_text]:!fill-faint"
    >
      <VisXYContainer
        :data="rows"
        :margin="{ top: 4 }"
        :y-domain="[0, max]"
        :padding="{ top: 0 }"
      >
        <VisStackedBar
          :x="(d) => d.index"
          :y="(d) => d.count"
          :color="barColor"
          :rounded-corners="3"
          :bar-padding="0.15"
        />
        <VisLine
          v-if="props.baseline > 0"
          :x="(d) => d.index"
          :y="() => props.baseline"
          color="var(--color-baseline)"
          :line-width="1"
          :line-dash-array="[4, 4]"
        />
        <VisAxis
          type="x"
          :tick-format="(i) => rows[i]?.label ?? ''"
          :tick-values="rows.map((r) => r.index)"
          tick-text-fit-mode="trim"
          tick-text-adaptive-sets
          :grid-line="false"
          :tick-line="false"
          :domain-line="false"
        />
        <ChartTooltip />
        <ChartCrosshair :template="tooltipTemplate" color="transparent" />
      </VisXYContainer>
    </ChartContainer>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { VisAxis, VisLine, VisStackedBar, VisXYContainer } from "@unovis/vue";
import {
  ChartContainer,
  ChartCrosshair,
  ChartTooltip,
  ChartTooltipContent,
  componentToString,
} from "@/components/ui/chart";

const props = defineProps({
  data: { type: Array, default: () => [] },
  baseline: { type: Number, default: 0 },
});

const RECENT_DAYS = 5;

const chartConfig = {
  count: { label: "Shipped", color: "var(--color-blue)" },
  vsAvg: { label: "vs avg", color: "var(--color-faint)" },
  earlier: { color: "#B9C3D6" },
  baseline: { color: "color-mix(in srgb, var(--color-blue) 40%, transparent)" },
};

const rows = computed(() =>
  props.data.map((day, index) => ({
    index,
    label: day.label,
    count: day.count,
    vsAvg: props.baseline ? vsAvg(day.count) : undefined,
  })),
);

const max = computed(() =>
  Math.max(...props.data.map((d) => d.count), props.baseline, 1),
);

function barColor(d) {
  return d.index >= rows.value.length - RECENT_DAYS
    ? "var(--color-count)"
    : "var(--color-earlier)";
}

function vsAvg(count) {
  const diff = +(count - props.baseline).toFixed(1);
  if (diff === 0) return "at avg";
  return `${diff > 0 ? "+" : ""}${diff}`;
}

const tooltipTemplate = componentToString(chartConfig, ChartTooltipContent, {
  labelFormatter: (i) => rows.value[i]?.label,
});
</script>

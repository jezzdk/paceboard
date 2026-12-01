<template>
  <div
    class="bg-panel rounded-[var(--radius-card)] shadow-[var(--shadow-card)]"
  >
    <div
      class="flex items-baseline justify-between px-5 py-4 border-b border-line"
    >
      <div>
        <div class="flex items-center gap-[6px] text-[13px] font-[600]">
          Shipped
          <select
            :value="props.days"
            aria-label="Time range"
            class="font-mono text-[11px] font-normal text-muted pl-[8px] pr-[4px] py-[2px] rounded-full border border-line bg-panel hover:text-ink hover:border-muted focus:outline-none focus:border-blue transition-colors cursor-pointer"
            @change="emit('update:days', Number($event.target.value))"
          >
            <option
              v-for="opt in RANGE_OPTIONS"
              :key="opt.days"
              :value="opt.days"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>
        <div class="text-[11px] text-faint font-mono mt-[1px]">
          Issues completed
        </div>
      </div>
      <div class="font-mono text-[13px] font-[600]">
        {{ props.items.length }}
      </div>
    </div>

    <div
      v-if="props.items.length === 0"
      class="px-5 py-10 text-center text-[12px] text-faint"
    >
      {{ emptyMessage }}
    </div>

    <table v-else class="w-full text-[12px]">
      <thead>
        <tr class="border-b border-line">
          <th
            class="text-left font-mono text-[10px] text-faint px-5 py-[9px] uppercase tracking-wider font-normal w-[70px]"
          >
            Done
          </th>
          <th
            class="text-left font-mono text-[10px] text-faint px-3 py-[9px] uppercase tracking-wider font-normal"
          >
            Issue
          </th>
          <th
            class="text-left font-mono text-[10px] text-faint px-3 py-[9px] uppercase tracking-wider font-normal w-[90px]"
          >
            Type
          </th>
          <th
            class="text-left font-mono text-[10px] text-faint px-3 py-[9px] uppercase tracking-wider font-normal hidden sm:table-cell"
          >
            Project
          </th>
          <th
            class="text-left font-mono text-[10px] text-faint px-3 py-[9px] uppercase tracking-wider font-normal hidden md:table-cell"
          >
            Owner
          </th>
          <th
            class="text-right font-mono text-[10px] text-faint px-5 py-[9px] uppercase tracking-wider font-normal w-[90px]"
          >
            Cycle
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="item in props.items"
          :key="item.identifier"
          tabindex="0"
          :aria-label="`Play ship sound for ${item.identifier}`"
          class="border-b border-line/60 hover:bg-panel-2 focus-visible:bg-panel-2 focus-visible:outline-none transition-colors cursor-pointer"
          @click="emit('play', item)"
          @keydown.enter.self="emit('play', item)"
        >
          <td class="font-mono text-faint px-5 py-[10px] whitespace-nowrap">
            {{ item.time }}
          </td>
          <td class="px-3 py-[10px] max-w-[300px]">
            <a
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              class="hover:text-blue transition-colors"
            >
              <span class="font-mono text-faint text-[11px] mr-2">{{
                item.identifier
              }}</span>
              <span class="text-ink truncate">{{ item.title }}</span>
            </a>
          </td>
          <td class="px-3 py-[10px]">
            <span
              class="inline-flex items-center rounded-[var(--radius-badge)] px-[7px] py-[2px] text-[11px] font-mono font-[500]"
              :style="{
                background: item.categoryColor + '22',
                color: item.categoryColor,
              }"
              >{{ item.category }}</span
            >
          </td>
          <td
            class="px-3 py-[10px] text-muted hidden sm:table-cell truncate max-w-[140px]"
          >
            {{ item.area }}
          </td>
          <td
            class="px-3 py-[10px] text-muted hidden md:table-cell truncate max-w-[120px]"
          >
            {{ item.owner }}
          </td>
          <td
            class="px-5 py-[10px] text-right font-mono"
            :class="item.hasCycle ? 'text-muted' : 'text-faint italic'"
          >
            {{ item.cycleTime }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { computed } from "vue";

const RANGE_OPTIONS = [
  { days: 1, label: "Today" },
  { days: 3, label: "Last 3 days" },
  { days: 7, label: "Last 7 days" },
  { days: 14, label: "Last 14 days" },
  { days: 30, label: "Last month" },
];

const props = defineProps({
  items: { type: Array, default: () => [] },
  days: { type: Number, default: 1 },
});

const emit = defineEmits(["update:days", "play"]);

const emptyMessage = computed(() =>
  props.days === 1
    ? "Nothing shipped yet today"
    : `Nothing shipped in the ${RANGE_OPTIONS.find((o) => o.days === props.days).label.toLowerCase()}`,
);
</script>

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
          <Select
            :model-value="props.days"
            @update:model-value="(d) => emit('update:days', d)"
          >
            <SelectTrigger
              size="sm"
              aria-label="Time range"
              class="h-auto data-[size=sm]:h-auto gap-1 pl-[8px] pr-[4px] py-[2px] rounded-full border-line bg-panel dark:bg-panel dark:hover:bg-panel font-mono text-[11px] font-normal text-muted-foreground hover:text-ink hover:border-muted-foreground focus-visible:border-blue focus-visible:ring-0 [&_svg:not([class*=size-])]:size-3"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="opt in RANGE_OPTIONS"
                :key="opt.days"
                :value="opt.days"
                class="font-mono text-[12px]"
              >
                {{ opt.label }}
              </SelectItem>
            </SelectContent>
          </Select>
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

    <Table v-else class="text-[12px]">
      <TableHeader>
        <TableRow class="border-line hover:bg-transparent">
          <TableHead
            class="font-mono text-[10px] text-faint py-[9px] h-auto uppercase tracking-wider font-normal px-5 w-[70px]"
            >Done</TableHead
          >
          <TableHead
            class="font-mono text-[10px] text-faint py-[9px] h-auto uppercase tracking-wider font-normal px-3"
            >Issue</TableHead
          >
          <TableHead
            class="font-mono text-[10px] text-faint py-[9px] h-auto uppercase tracking-wider font-normal px-3 w-[90px]"
            >Type</TableHead
          >
          <TableHead
            class="font-mono text-[10px] text-faint py-[9px] h-auto uppercase tracking-wider font-normal px-3 hidden sm:table-cell"
            >Project</TableHead
          >
          <TableHead
            class="font-mono text-[10px] text-faint py-[9px] h-auto uppercase tracking-wider font-normal px-3 hidden md:table-cell"
            >Owner</TableHead
          >
          <TableHead
            class="font-mono text-[10px] text-faint py-[9px] h-auto uppercase tracking-wider font-normal px-5 w-[90px] text-right"
            >Cycle</TableHead
          >
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow
          v-for="item in props.items"
          :key="item.identifier"
          tabindex="0"
          :aria-label="`Play ship sound for ${item.identifier}`"
          class="border-line/60 hover:bg-panel-2 focus-visible:bg-panel-2 focus-visible:outline-none cursor-pointer"
          @click="emit('play', item)"
          @keydown.enter.self="emit('play', item)"
        >
          <TableCell class="font-mono text-faint px-5 py-[10px]">
            {{ item.time }}
          </TableCell>
          <TableCell class="px-3 py-[10px] w-full max-w-0">
            <a
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-baseline gap-2 hover:text-blue transition-colors"
            >
              <span class="font-mono text-faint text-[11px] shrink-0">{{
                item.identifier
              }}</span>
              <span class="text-ink truncate min-w-0">{{ item.title }}</span>
            </a>
          </TableCell>
          <TableCell class="px-3 py-[10px]">
            <span
              class="inline-flex items-center rounded-[var(--radius-badge)] px-[7px] py-[2px] text-[11px] font-mono font-[500]"
              :style="{
                background: item.categoryColor + '22',
                color: item.categoryColor,
              }"
              >{{ item.category }}</span
            >
          </TableCell>
          <TableCell
            class="px-3 py-[10px] text-muted-foreground hidden sm:table-cell truncate max-w-[140px]"
          >
            {{ item.area }}
          </TableCell>
          <TableCell
            class="px-3 py-[10px] text-muted-foreground hidden md:table-cell truncate max-w-[120px]"
          >
            {{ item.owner }}
          </TableCell>
          <TableCell
            :class="[
              'px-5 py-[10px] text-right font-mono',
              item.hasCycle ? 'text-muted-foreground' : 'text-faint italic',
            ]"
          >
            {{ item.cycleTime }}
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>

<script setup>
import { computed } from "vue";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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

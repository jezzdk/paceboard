<template>
  <div class="border border-line rounded-[10px] overflow-hidden">
    <div
      v-for="category in MIX_CATEGORIES"
      :key="category"
      class="grid grid-cols-[112px_minmax(0,1fr)] items-start gap-[12px] px-[12px] py-[10px] border-b border-line-2"
    >
      <span
        class="flex items-center gap-[8px] min-h-[26px] text-[14px] font-[600]"
      >
        <span
          aria-hidden="true"
          class="w-[10px] h-[10px] rounded-[3px]"
          :style="{ background: CATEGORY_COLORS[category] }"
        />{{ category }}
      </span>
      <span class="flex flex-wrap items-center gap-[6px]">
        <span
          v-for="name in model[category]"
          :key="name"
          class="inline-flex items-center gap-[6px] pl-[9px] pr-[3px] py-[2px] rounded-full bg-panel border border-line text-[12px] font-[500] text-muted-foreground"
        >
          <span
            aria-hidden="true"
            class="w-[8px] h-[8px] rounded-full"
            :style="{ background: colorOf(name) }"
          />{{ name }}
          <Button
            variant="ghost"
            size="icon-xs"
            :aria-label="`Remove ${name} from ${category}`"
            class="size-[20px] rounded-full text-faint"
            @click="remove(category, name)"
          >
            <XIcon class="size-[10px]" />
          </Button>
        </span>
        <Select
          :key="`${category}:${model[category].length}`"
          @update:model-value="(name) => add(category, name)"
        >
          <SelectTrigger
            size="sm"
            :aria-label="`Add a label to ${category}`"
            class="min-h-[26px] h-[26px] max-w-[150px] px-[8px] rounded-full border-dashed border-line bg-transparent dark:bg-transparent text-[12px] text-faint hover:text-ink hover:border-muted-foreground focus-visible:border-blue focus-visible:ring-0"
          >
            <SelectValue placeholder="+ Add label" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="l in unassignedTo(category)"
              :key="l.name"
              :value="l.name"
              class="text-[13px]"
            >
              <span
                aria-hidden="true"
                class="w-[8px] h-[8px] rounded-full shrink-0"
                :style="{ background: colorOf(l.name) }"
              />
              {{ l.name }}
            </SelectItem>
          </SelectContent>
        </Select>
      </span>
    </div>
    <div
      class="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-[12px] px-[12px] py-[10px] bg-panel-2"
    >
      <span
        class="flex items-center gap-[8px] text-[14px] font-[600] text-muted-foreground"
      >
        <span
          aria-hidden="true"
          class="w-[10px] h-[10px] rounded-[3px] outline outline-1 outline-line"
          :style="{ background: CATEGORY_COLORS.Untyped }"
        />Untyped
      </span>
      <span class="text-[13px] text-muted-foreground">Everything else</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { XIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORY_COLORS, MIX_CATEGORIES } from "../../lib/workMix.js";

const model = defineModel({ type: Object, required: true });

const props = defineProps({
  labels: { type: Array, required: true },
});

const colors = computed(
  () => new Map(props.labels.map((l) => [l.name, l.color])),
);

function colorOf(name) {
  return colors.value.get(name) || "var(--color-faint)";
}

function unassignedTo(category) {
  return props.labels.filter((l) => !model.value[category].includes(l.name));
}

function remove(category, name) {
  model.value = {
    ...model.value,
    [category]: model.value[category].filter((n) => n !== name),
  };
}

// A label lives in one category only, so adding it moves it.
function add(category, name) {
  const next = Object.fromEntries(
    MIX_CATEGORIES.map((c) => [c, model.value[c].filter((n) => n !== name)]),
  );
  next[category].push(name);
  model.value = next;
}
</script>

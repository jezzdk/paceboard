<template>
  <Select v-model="selected">
    <SelectTrigger
      v-bind="$attrs"
      class="w-full min-h-[44px] h-auto rounded-[8px] border-line bg-bg dark:bg-bg dark:hover:bg-bg px-[12px] text-ink text-[14px] font-[500] focus-visible:border-blue focus-visible:ring-0"
    >
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem
        v-for="opt in options"
        :key="toKey(opt.value)"
        :value="toKey(opt.value)"
        class="text-[14px] py-[6px]"
      >
        <span
          v-if="opt.color"
          aria-hidden="true"
          class="w-[10px] h-[10px] rounded-full shrink-0"
          :style="{ background: opt.color }"
        />
        {{ opt.label }}
      </SelectItem>
    </SelectContent>
  </Select>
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

defineOptions({ inheritAttrs: false });

const model = defineModel({ type: [String, Number, null], default: null });

const props = defineProps({
  options: { type: Array, required: true },
});

// Reka's Select can't hold null, which settings use for "no filter".
const NULL_KEY = "__null__";

function toKey(value) {
  return value === null ? NULL_KEY : value;
}

const selected = computed({
  get: () => toKey(model.value),
  set: (key) => {
    model.value = props.options.find((o) => toKey(o.value) === key).value;
  },
});
</script>

<template>
  <Toggle
    :model-value="pressed"
    class="min-h-[40px] h-auto gap-[8px] px-[12px] rounded-full border border-line bg-panel text-[13px] font-[500] text-muted-foreground hover:bg-panel hover:border-muted-foreground hover:text-ink data-[state=on]:border-blue data-[state=on]:bg-blue-bg data-[state=on]:text-ink"
  >
    <slot name="lead">
      <span
        v-if="dot"
        aria-hidden="true"
        class="flex-none w-[10px] h-[10px] rounded-full border-2"
        :style="{ borderColor: dot }"
      />
    </slot>
    <slot />
    <span v-if="pressed && check" aria-hidden="true" class="text-blue">✓</span>
  </Toggle>
</template>

<script setup>
import { Toggle } from "@/components/ui/toggle";

defineProps({
  pressed: { type: Boolean, required: true },
  dot: { type: String, default: "" },
  check: { type: Boolean, default: true },
});
</script>

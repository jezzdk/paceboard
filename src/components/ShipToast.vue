<template>
  <div
    class="relative w-[340px] max-w-[calc(100vw-40px)] overflow-hidden bg-panel border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] pl-5 pr-10 py-3 text-ink"
  >
    <span
      aria-hidden="true"
      class="absolute inset-y-0 left-0 w-[4px]"
      :style="{ background: issue.color }"
    />
    <div
      class="font-mono text-[11px] font-[600] uppercase tracking-wider"
      :style="{ color: issue.color }"
    >
      {{ issue.identifier }} · Shipped
    </div>
    <a
      :href="issue.url"
      target="_blank"
      rel="noopener noreferrer"
      class="block mt-[2px] text-[13px] font-[600] text-ink leading-snug line-clamp-2 hover:text-blue transition-colors"
    >
      {{ issue.title }}
    </a>
    <div
      v-if="issue.owner"
      class="font-mono text-[11px] text-faint mt-[3px] truncate"
    >
      by {{ issue.owner }}
    </div>
    <Button
      variant="ghost"
      size="icon-xs"
      :aria-label="`Dismiss ${issue.identifier}`"
      class="absolute top-2 right-2 rounded-full text-faint hover:bg-panel-2"
      @click="toast.dismiss(toastId)"
    >
      <XIcon class="size-[10px]" />
    </Button>
  </div>
</template>

<script setup>
import { XIcon } from "@lucide/vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";

defineProps({
  issue: { type: Object, required: true },
  toastId: { type: String, required: true },
});
</script>

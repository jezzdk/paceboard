<template>
  <div class="relative flex">
    <span
      v-if="dot"
      aria-hidden="true"
      class="absolute left-[14px] top-1/2 -mt-[5px] w-[10px] h-[10px] rounded-full pointer-events-none"
      :style="{ background: dot }"
    />
    <select
      v-bind="$attrs"
      v-model="model"
      :class="[
        'flex-1 min-w-0 min-h-[44px] pr-[36px] appearance-none rounded-[8px] border border-line bg-bg text-ink text-[14px] font-[500] focus:outline-none focus:border-blue disabled:opacity-60',
        dot ? 'pl-[34px]' : 'pl-[12px]',
      ]"
    >
      <slot />
    </select>
    <svg
      aria-hidden="true"
      class="absolute right-[12px] top-1/2 -mt-[7px] text-muted pointer-events-none"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  </div>
</template>

<script setup>
defineOptions({ inheritAttrs: false });

const model = defineModel({ type: [String, Number, null], default: null });

defineProps({
  dot: { type: String, default: "" },
});
</script>

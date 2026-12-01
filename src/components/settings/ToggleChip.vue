<template>
  <button
    type="button"
    :aria-pressed="pressed ? 'true' : 'false'"
    :class="[
      'min-h-[40px] inline-flex items-center gap-[8px] px-[12px] rounded-full border text-[13px] font-[500] transition-colors',
      pressed
        ? 'border-blue bg-blue-bg text-ink'
        : 'border-line bg-panel text-muted hover:border-muted hover:text-ink',
    ]"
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
    <span
      v-if="pressed && check"
      aria-hidden="true"
      class="text-blue"
    >✓</span>
  </button>
</template>

<script setup>
defineProps({
  pressed: { type: Boolean, required: true },
  dot: { type: String, default: "" },
  check: { type: Boolean, default: true },
});
</script>

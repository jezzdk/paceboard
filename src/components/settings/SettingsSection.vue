<template>
  <section class="flex flex-col gap-[10px]">
    <h3 class="text-[15px] font-[700]">
      {{ title }}
    </h3>
    <p
      v-if="$slots.description"
      class="text-[13px] leading-[1.5] text-muted-foreground"
    >
      <slot name="description" />
    </p>
    <slot />
  </section>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
});
</script>

<template>
  <canvas
    ref="canvas"
    aria-hidden="true"
    class="fixed inset-0 -z-10 w-full h-full pointer-events-none"
  />
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from "vue";

import { createSky } from "./sky.js";
import { isDark } from "../../composables/useTheme.js";
import { useBugWeather } from "../../composables/useBugWeather.js";

const props = defineProps({
  storm: { type: Number, required: true },
});

const canvas = ref(null);
const { clearedAt } = useBugWeather();
let sky = null;

function applyTheme() {
  const bg = getComputedStyle(document.documentElement)
    .getPropertyValue("--color-bg")
    .trim();
  sky?.setTheme(isDark.value, bg);
}

onMounted(() => {
  sky = createSky(canvas.value);
  applyTheme();
  sky?.setStorm(props.storm);
});

watch(
  () => props.storm,
  (storm) => sky?.setStorm(storm),
);
// After useTheme has swapped data-theme, so --color-bg is the new value.
watch(isDark, applyTheme, { flush: "post" });
watch(clearedAt, () => sky?.clearSkies());

onUnmounted(() => sky?.dispose());
</script>

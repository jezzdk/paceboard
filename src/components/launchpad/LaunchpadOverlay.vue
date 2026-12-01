<template>
  <div
    ref="host"
    aria-hidden="true"
    class="fixed inset-0 z-[60] pointer-events-none"
  />
</template>

<script setup>
import { onMounted, onUnmounted, ref } from "vue";

import { useShipLaunch } from "../../composables/useShipLaunch.js";

const host = ref(null);
const { onLaunch } = useShipLaunch();

// three.js is only downloaded once the first rocket actually launches.
let scene = null;
let stopListening = () => {};

onMounted(() => {
  stopListening = onLaunch(async (rocket) => {
    scene ??= import("./scene.js").then((m) => m.createLaunchpad(host.value));
    (await scene).launch(rocket);
  });
});

onUnmounted(() => {
  stopListening();
  scene?.then((s) => s.dispose());
});
</script>

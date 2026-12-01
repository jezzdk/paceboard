import { ref } from "vue";

const clearedAt = ref(0);

function clearSkies() {
  clearedAt.value = Date.now();
}

export function useBugWeather() {
  return { clearedAt, clearSkies };
}

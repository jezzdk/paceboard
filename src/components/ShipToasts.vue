<template>
  <div
    aria-live="polite"
    class="fixed bottom-5 right-5 z-[65] flex flex-col items-end gap-[10px] pointer-events-none"
  >
    <TransitionGroup
      enter-active-class="transition duration-300 ease-out motion-reduce:transition-none"
      enter-from-class="opacity-0 translate-y-3"
      leave-active-class="transition duration-200 ease-in motion-reduce:transition-none"
      leave-to-class="opacity-0 translate-x-4"
    >
      <div
        v-for="toast in toasts"
        :key="toast.key"
        role="status"
        class="pointer-events-auto relative w-[340px] max-w-[calc(100vw-40px)] overflow-hidden bg-panel border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] pl-5 pr-10 py-3"
      >
        <span
          aria-hidden="true"
          class="absolute inset-y-0 left-0 w-[4px]"
          :style="{ background: toast.color }"
        />
        <div
          class="font-mono text-[11px] font-[600] uppercase tracking-wider"
          :style="{ color: toast.color }"
        >
          {{ toast.identifier }} · Shipped
        </div>
        <a
          :href="toast.url"
          target="_blank"
          rel="noopener noreferrer"
          class="block mt-[2px] text-[13px] font-[600] text-ink leading-snug line-clamp-2 hover:text-blue transition-colors"
        >
          {{ toast.title }}
        </a>
        <div
          v-if="toast.owner"
          class="font-mono text-[11px] text-faint mt-[3px] truncate"
        >
          by {{ toast.owner }}
        </div>
        <button
          type="button"
          :aria-label="`Dismiss ${toast.identifier}`"
          class="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full text-faint hover:text-ink hover:bg-panel-2 transition-colors"
          @click="dismiss(toast.key)"
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup>
import { useShipToasts } from "../composables/useShipToasts.js";

const { toasts, dismiss } = useShipToasts();
</script>

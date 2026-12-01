<template>
  <SetupScreen v-if="!isConnected || !setupComplete" />

  <template v-else>
    <OrbitView
      v-if="orbitMode"
      :members="flow.teamMembers.value"
      :items="flow.inProgressItems.value"
      :shipped-ids="shippedIds"
      :shipped-today="flow.shippedToday.value"
    />
    <div
      class="flex flex-col min-h-full gap-[18px] px-[28px] py-[20px] text-ink"
    >
      <!-- Header -->
      <header
        :class="[
          'flex flex-wrap items-center justify-between gap-4',
          orbitMode &&
            'relative z-10 bg-panel/90 backdrop-blur rounded-[var(--radius-card)] px-4 py-2 shadow-[var(--shadow-card)]',
        ]"
      >
        <div class="flex items-center gap-3">
          <span
            aria-hidden="true"
            class="h-9 flex items-center shrink-0 text-[22px] leading-none tracking-[-0.12em] select-none"
            >🏃‍♂️💨</span
          >
          <div class="flex flex-col leading-[1.2]">
            <span class="text-[16px] font-[650] tracking-[-0.01em]"
              >Paceboard</span
            >
            <span class="font-mono text-[11px] text-faint"
              >Delivery metrics · ENG</span
            >
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-[12px]">
          <span
            v-if="flow.truncated.value"
            class="font-mono text-[11px] text-amber bg-amber-bg border border-amber/40 px-[9px] py-[4px] rounded-full whitespace-nowrap"
            title="More than 2 000 issues matched the query. Older issues were dropped."
            >⚠ results truncated</span
          >

          <button
            type="button"
            :disabled="flow.loading.value"
            class="font-mono text-[12px] text-muted px-[11px] py-[6px] border border-line rounded-full bg-panel hover:text-ink hover:border-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            @click="refreshNow"
          >
            {{ flow.loading.value ? "Refreshing…" : "Refresh" }}
            <span
              v-if="!flow.loading.value && countdown"
              class="text-faint tabular-nums"
              :title="`Next automatic refresh in ${countdown}`"
              >· {{ countdown }}</span
            >
          </button>

          <span
            class="flex items-center gap-[6px] font-mono text-[12px] text-faint whitespace-nowrap"
          >
            <span
              class="w-[7px] h-[7px] rounded-full bg-green shadow-[0_0_0_3px_var(--color-green-bg)] animate-pulse"
            />
            {{ clock }}
          </span>

          <span
            v-if="bugWeather && !orbitMode"
            class="font-mono text-[12px] text-faint whitespace-nowrap"
            :title="`Bug weather · net ${bugNet > 0 ? '+' : ''}${bugNet} bugs over 7 days`"
          >
            {{ weather.icon }} {{ weather.label }}
          </span>

          <!-- Theme switcher: auto / light / dark -->
          <div
            class="flex items-center border border-line rounded-full bg-panel overflow-hidden"
          >
            <button
              v-for="opt in themeOptions"
              :key="opt.value"
              type="button"
              :class="[
                'px-[10px] py-[5px] font-mono text-[11px] transition-colors',
                theme === opt.value
                  ? 'bg-ink text-panel'
                  : 'text-muted hover:text-ink',
              ]"
              @click="setTheme(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>

          <button
            type="button"
            aria-label="Orbit"
            :aria-pressed="orbitMode"
            title="Orbit: show the team as a solar system"
            :class="[
              'w-8 h-8 flex items-center justify-center rounded-full border text-[14px] leading-none transition-colors',
              orbitMode
                ? 'bg-ink border-ink'
                : 'border-line bg-panel hover:border-muted',
            ]"
            @click="setOrbitMode(!orbitMode)"
          >
            🪐
          </button>

          <button
            type="button"
            title="Settings"
            class="w-8 h-8 flex items-center justify-center rounded-full border border-line bg-panel text-muted hover:text-ink hover:border-muted transition-colors"
            @click="settingsOpen = true"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="12" cy="12" r="3" />
              <path
                d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
              />
            </svg>
          </button>

          <button
            type="button"
            title="Disconnect"
            class="w-8 h-8 flex items-center justify-center rounded-full border border-line bg-panel text-muted hover:text-red hover:border-red transition-colors"
            @click="onDisconnect"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
              <line x1="12" y1="2" x2="12" y2="12" />
            </svg>
          </button>
        </div>
      </header>

      <template v-if="!orbitMode">
        <!-- KPI strip -->
        <div
          class="grid gap-[14px]"
          style="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr))"
        >
          <article
            class="bg-panel rounded-[var(--radius-card)] px-5 py-4 shadow-[var(--shadow-card)]"
          >
            <div
              class="text-[11px] font-mono text-faint uppercase tracking-wider mb-1"
            >
              Shipped today
            </div>
            <div class="text-[32px] font-[650] leading-none tracking-tight">
              {{ flow.shippedToday.value }}
            </div>
            <div class="text-[12px] text-muted mt-1">issues completed</div>
          </article>

          <article
            class="bg-panel rounded-[var(--radius-card)] px-5 py-4 shadow-[var(--shadow-card)]"
          >
            <div
              class="text-[11px] font-mono text-faint uppercase tracking-wider mb-1"
            >
              Cycle time today
            </div>
            <div class="text-[32px] font-[650] leading-none tracking-tight">
              {{
                flow.cycleCountWithStart.value > 0
                  ? flow.cycleMedianToday.value + "d"
                  : "—"
              }}
            </div>
            <div class="text-[12px] text-muted mt-1">
              median · {{ flow.cycleCountWithStart.value }}/{{
                flow.cycleCountToday.value
              }}
              with start
            </div>
          </article>

          <article
            class="bg-panel rounded-[var(--radius-card)] px-5 py-4 shadow-[var(--shadow-card)]"
          >
            <div
              class="text-[11px] font-mono text-faint uppercase tracking-wider mb-1"
            >
              Cycle time 7d
            </div>
            <div class="flex items-end gap-2">
              <div class="text-[32px] font-[650] leading-none tracking-tight">
                {{
                  flow.cycleMedian7.value > 0
                    ? flow.cycleMedian7.value + "d"
                    : "—"
                }}
              </div>
              <div
                v-if="
                  flow.cycleMedian7.value > 0 && flow.cycleMedianPrev7.value > 0
                "
                :class="[
                  'font-mono text-[12px] mb-[3px]',
                  cycleTimeDelta <= 0 ? 'text-green' : 'text-red',
                ]"
              >
                {{ cycleTimeDelta > 0 ? "+" : "" }}{{ cycleTimeDelta }}d vs prev
              </div>
            </div>
            <div class="text-[12px] text-muted mt-1">median over last 7d</div>
          </article>

          <article
            class="bg-panel rounded-[var(--radius-card)] px-5 py-4 shadow-[var(--shadow-card)]"
          >
            <div
              class="text-[11px] font-mono text-faint uppercase tracking-wider mb-1"
            >
              Bugs 7d
            </div>
            <div class="flex items-end gap-2">
              <div class="text-[32px] font-[650] leading-none tracking-tight">
                <span class="text-red">{{ flow.bugsCreated7.value }}</span
                ><span class="text-faint font-[400] mx-[6px]">/</span
                ><span class="text-green">{{ flow.bugsFixed7.value }}</span>
              </div>
              <div
                :class="[
                  'font-mono text-[12px] mb-[3px]',
                  bugNet <= 0 ? 'text-green' : 'text-red',
                ]"
              >
                net {{ bugNet > 0 ? "+" : "" }}{{ bugNet }}
              </div>
            </div>
            <div class="text-[12px] text-muted mt-1">
              created / fixed over last 7d
            </div>
          </article>
        </div>

        <!-- Charts row 1: Throughput + Pipeline -->
        <div class="flex gap-[14px] flex-wrap">
          <ThroughputChart
            :data="flow.dailyThroughput.value"
            :baseline="flow.throughputBaseline.value"
            class="flex-[999_1_640px] min-w-0"
          />
          <PipelinePanel
            :states="flow.pipelineStates.value"
            :total="flow.pipelineTotal.value"
            class="flex-[1_1_340px] min-w-0"
          />
        </div>

        <!-- Charts row 2: WorkMix + Bugs -->
        <div class="flex gap-[14px] flex-wrap">
          <WorkMixPanel
            :mix7="flow.workMix7.value"
            :mix30="flow.workMix30.value"
            class="flex-[1_1_520px] min-w-0"
          />
          <BugsChartPanel
            :data="flow.bugsPerWorkday.value"
            class="flex-[1_1_520px] min-w-0"
          />
        </div>

        <!-- Changelog -->
        <ChangelogTable
          v-model:days="flow.changelogDays.value"
          :items="flow.changelog.value"
          @play="onReplay"
        />

        <footer
          class="text-center font-mono text-[10.5px] text-faint leading-relaxed pt-1 pb-2"
        >
          Paceboard runs entirely in your browser — no servers, no database, no
          tracking. Linear data is fetched live and never stored; your access
          token stays in localStorage and is sent only to api.linear.app.
        </footer>
      </template>
    </div>

    <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />

    <WeatherSky v-if="bugWeather && !orbitMode" :storm="weather.storm" />
    <ShipToasts />
    <LaunchpadOverlay />
  </template>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from "vue";

import SetupScreen from "./components/SetupScreen.vue";
import SettingsModal from "./components/SettingsModal.vue";
import ThroughputChart from "./components/ThroughputChart.vue";
import PipelinePanel from "./components/PipelinePanel.vue";
import WorkMixPanel from "./components/WorkMixPanel.vue";
import BugsChartPanel from "./components/BugsChartPanel.vue";
import ChangelogTable from "./components/ChangelogTable.vue";
import LaunchpadOverlay from "./components/launchpad/LaunchpadOverlay.vue";
import ShipToasts from "./components/ShipToasts.vue";
import WeatherSky from "./components/weather/WeatherSky.vue";
import OrbitView from "./components/orbit/OrbitView.vue";

import { useLinearAuth } from "./composables/useLinearAuth.js";
import { useFlowData } from "./composables/useFlowData.js";
import { useSettings } from "./composables/useSettings.js";
import { useTheme } from "./composables/useTheme.js";
import { useShipSound } from "./composables/useShipSound.js";
import { useShipLaunch } from "./composables/useShipLaunch.js";
import { useShipToasts } from "./composables/useShipToasts.js";
import { useBugWeather } from "./composables/useBugWeather.js";
import { weatherFor } from "./lib/weather.js";

const { isConnected, disconnect, ensureFreshToken } = useLinearAuth();
const flow = useFlowData();
const {
  pollIntervalMs,
  setupComplete,
  clearSetupComplete,
  selectedTeamId,
  shippedStates,
  bugWeather,
  orbitMode,
  setOrbitMode,
} = useSettings();
const { theme, setTheme } = useTheme();
const shipSound = useShipSound();
const shipLaunch = useShipLaunch();
const shipToasts = useShipToasts();
const skies = useBugWeather();

watch(flow.fetchedAt, () => {
  shipSound.announce(flow.newlyShipped.value);
  const shipped = flow.newlyShipped.value.map((issue) => ({
    id: issue.id,
    identifier: issue.identifier,
    title: issue.title,
    url: issue.url,
    color: flow.categoryColorOf(issue),
    owner: issue.assignee?.displayName || issue.assignee?.name || "",
  }));
  shipToasts.announce(shipped);
  if (shipped.length) skies.clearSkies();
  shipLaunch.announce(shipped);
});

function onReplay(item) {
  shipSound.play(item.gitHubUserId);
  const shipped = {
    id: item.id,
    identifier: item.identifier,
    title: item.title,
    url: item.url,
    color: item.categoryColor,
    owner: item.owner === "—" ? "" : item.owner,
  };
  shipToasts.show(shipped);
  shipLaunch.replay(shipped);
}

const themeOptions = [
  { label: "Auto", value: "auto" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
];

const settingsOpen = ref(false);
const clock = ref("");
const now = ref(Date.now());
const nextRefreshAt = ref(null);

const countdown = computed(() => {
  if (!nextRefreshAt.value) return "";
  const s = Math.max(0, Math.ceil((nextRefreshAt.value - now.value) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
});

const cycleTimeDelta = computed(
  () => +(flow.cycleMedian7.value - flow.cycleMedianPrev7.value).toFixed(1),
);

const bugNet = computed(() => flow.bugsCreated7.value - flow.bugsFixed7.value);

const shippedIds = computed(() => flow.newlyShipped.value.map((i) => i.id));

const weather = computed(() =>
  weatherFor(flow.bugsCreated7.value, flow.bugsFixed7.value),
);

function tick() {
  now.value = Date.now();
  clock.value = new Date(now.value).toLocaleTimeString([], {
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
  });
}

function onDisconnect() {
  if (
    confirm(
      "Disconnect Linear? Your API key will be removed from this browser.",
    )
  ) {
    disconnect();
  }
}

let clockTimer;
let pollTimer;

// The next automatic refresh is always one full interval after the last one
// finished, manual or not, so the countdown in the header stays truthful.
async function refreshNow() {
  clearTimeout(pollTimer);
  nextRefreshAt.value = null;
  try {
    if (await ensureFreshToken()) await flow.refresh();
  } finally {
    schedulePoll();
  }
}

function schedulePoll() {
  clearTimeout(pollTimer);
  now.value = Date.now();
  nextRefreshAt.value = now.value + pollIntervalMs.value;
  pollTimer = setTimeout(refreshNow, pollIntervalMs.value);
}

watch(pollIntervalMs, schedulePoll);
// Both change the issue query itself (team filter, issue history), not just
// how already-fetched issues are counted.
watch([selectedTeamId, () => shippedStates.value !== null], () => {
  if (setupComplete.value) refreshNow();
});
watch(isConnected, (connected) => {
  if (connected) refreshNow();
  else clearSetupComplete();
});

onMounted(() => {
  tick();
  clockTimer = setInterval(tick, 1000);
  if (isConnected.value) refreshNow();
  else schedulePoll();
});

onUnmounted(() => {
  clearInterval(clockTimer);
  clearTimeout(pollTimer);
});

function onKeyDown(e) {
  if (e.key !== "Escape") return;
  if (settingsOpen.value) settingsOpen.value = false;
  else setOrbitMode(false);
}
onMounted(() => window.addEventListener("keydown", onKeyDown));
onUnmounted(() => window.removeEventListener("keydown", onKeyDown));
</script>

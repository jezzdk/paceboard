<template>
  <TooltipProvider :delay-duration="150">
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
            orbitMode && 'relative z-10',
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
            <Tooltip v-if="flow.truncated.value">
              <TooltipTrigger as-child>
                <span
                  tabindex="0"
                  class="font-mono text-[11px] text-amber bg-amber-bg border border-amber/40 px-[9px] py-[4px] rounded-full whitespace-nowrap"
                  >⚠ results truncated</span
                >
              </TooltipTrigger>
              <TooltipContent>
                More than 2 000 issues matched the query. Older issues were
                dropped.
              </TooltipContent>
            </Tooltip>

            <Tooltip :disabled="flow.loading.value || !countdown">
              <TooltipTrigger as-child>
                <Button
                  variant="outline"
                  :disabled="flow.loading.value"
                  class="h-auto rounded-full font-mono text-[12px] font-normal text-muted-foreground px-[11px] py-[6px] gap-1"
                  @click="refreshNow"
                >
                  {{ flow.loading.value ? "Refreshing…" : "Refresh" }}
                  <span
                    v-if="!flow.loading.value && countdown"
                    class="text-faint tabular-nums"
                    >· {{ countdown }}</span
                  >
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Next automatic refresh in {{ countdown }}
              </TooltipContent>
            </Tooltip>

            <span
              class="flex items-center gap-[6px] font-mono text-[12px] text-faint whitespace-nowrap"
            >
              <span
                class="w-[7px] h-[7px] rounded-full bg-green shadow-[0_0_0_3px_var(--color-green-bg)] animate-pulse"
              />
              {{ clock }}
            </span>

            <Tooltip v-if="bugWeather && !orbitMode">
              <TooltipTrigger as-child>
                <span
                  tabindex="0"
                  class="font-mono text-[12px] text-faint whitespace-nowrap"
                >
                  {{ weather.icon }} {{ weather.label }}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                Bug weather · net {{ bugNet > 0 ? "+" : "" }}{{ bugNet }} bugs
                over 7 days
              </TooltipContent>
            </Tooltip>

            <ToggleGroup
              type="single"
              :model-value="theme"
              aria-label="Theme"
              class="rounded-full border border-line bg-panel overflow-hidden"
              @update:model-value="(v) => v && setTheme(v)"
            >
              <ToggleGroupItem
                v-for="opt in themeOptions"
                :key="opt.value"
                :value="opt.value"
                class="h-auto px-[10px] py-[5px] rounded-none font-mono text-[11px] font-normal text-muted-foreground hover:bg-transparent hover:text-ink data-[state=on]:bg-ink data-[state=on]:text-panel"
              >
                {{ opt.label }}
              </ToggleGroupItem>
            </ToggleGroup>

            <Tooltip>
              <TooltipTrigger as-child>
                <Toggle
                  :model-value="orbitMode"
                  aria-label="Orbit"
                  class="size-8 min-w-8 p-0 rounded-full border border-line bg-panel text-[14px] leading-none hover:bg-panel hover:border-muted-foreground data-[state=on]:bg-ink data-[state=on]:border-ink"
                  @update:model-value="setOrbitMode"
                >
                  🪐
                </Toggle>
              </TooltipTrigger>
              <TooltipContent
                >Orbit: show the team as a solar system</TooltipContent
              >
            </Tooltip>

            <Tooltip>
              <TooltipTrigger as-child>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Settings"
                  class="rounded-full text-muted-foreground"
                  @click="settingsOpen = true"
                >
                  <SettingsIcon class="size-[14px]" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Settings</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger as-child>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Disconnect"
                  class="rounded-full text-muted-foreground hover:text-red hover:border-red"
                  @click="onDisconnect"
                >
                  <PowerIcon class="size-[14px]" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Disconnect</TooltipContent>
            </Tooltip>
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
              <div class="text-[12px] text-muted-foreground mt-1">
                issues completed
              </div>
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
              <div class="text-[12px] text-muted-foreground mt-1">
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
                    flow.cycleMedian7.value > 0 &&
                    flow.cycleMedianPrev7.value > 0
                  "
                  :class="[
                    'font-mono text-[12px] mb-[3px]',
                    cycleTimeDelta <= 0 ? 'text-green' : 'text-red',
                  ]"
                >
                  {{ cycleTimeDelta > 0 ? "+" : "" }}{{ cycleTimeDelta }}d vs
                  prev
                </div>
              </div>
              <div class="text-[12px] text-muted-foreground mt-1">
                median over last 7d
              </div>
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
              <div class="text-[12px] text-muted-foreground mt-1">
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
            Paceboard runs entirely in your browser — no servers, no database,
            no tracking. Linear data is fetched live and never stored; your
            access token stays in localStorage and is sent only to
            api.linear.app.
          </footer>
        </template>
      </div>

      <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />

      <WeatherSky v-if="bugWeather && !orbitMode" :storm="weather.storm" />
      <ShipToasts />
      <LaunchpadOverlay />
    </template>
  </TooltipProvider>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from "vue";
import { PowerIcon, SettingsIcon } from "@lucide/vue";

import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

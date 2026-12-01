<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-fade-in"
    @click.self="$emit('close')"
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      class="bg-panel border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] w-[528px] max-w-full max-h-[92vh] flex flex-col text-ink"
    >
      <header
        class="flex items-center justify-between pl-6 pr-4 pt-4 pb-3 border-b border-line-2 shrink-0"
      >
        <h2 id="settings-title" class="text-[18px] font-[700]">Settings</h2>
        <button
          ref="closeButton"
          type="button"
          aria-label="Close settings"
          class="w-11 h-11 flex items-center justify-center rounded-[8px] text-muted hover:text-ink hover:bg-inset transition-colors"
          @click="$emit('close')"
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div class="overflow-y-auto flex-1 px-6 pt-5 pb-2 flex flex-col gap-7">
        <p
          v-if="catalog.error.value"
          class="flex items-center gap-3 text-[13px] text-red bg-red-bg rounded-[8px] px-3 py-2"
        >
          {{ catalog.error.value }}
          <button
            type="button"
            class="ml-auto font-[600] underline"
            @click="catalog.load(draft.teamId)"
          >
            Retry
          </button>
        </p>

        <SettingsSection title="Linear team">
          <template #description>
            Workflow states and labels below come from this team.
          </template>
          <SettingsSelect
            v-model="draft.teamId"
            aria-label="Linear team"
            @update:model-value="onTeamChange"
          >
            <option :value="null">All teams</option>
            <option v-for="t in catalog.teams.value" :key="t.id" :value="t.id">
              {{ t.name }} ({{ t.key }})
            </option>
          </SettingsSelect>
        </SettingsSection>

        <SettingsSection title="Team members">
          <template #description>
            Only issues assigned to selected members are included in all
            metrics. Deselect members outside your team to keep numbers
            accurate.
          </template>
          <p
            v-if="catalog.loading.value && !catalog.members.value.length"
            class="text-[13px] text-faint"
          >
            Loading members…
          </p>
          <div class="flex flex-wrap gap-2">
            <ToggleChip
              v-for="m in catalog.members.value"
              :key="m.id"
              :pressed="isOn('memberIds', m.id, allMemberIds)"
              @click="toggle('memberIds', m.id, allMemberIds)"
            >
              <template #lead>
                <img
                  v-if="m.avatarUrl"
                  :src="m.avatarUrl"
                  alt=""
                  class="w-5 h-5 rounded-full shrink-0"
                />
                <span
                  v-else
                  aria-hidden="true"
                  class="w-5 h-5 rounded-full bg-blue-bg text-blue text-[10px] font-[700] flex items-center justify-center shrink-0"
                  >{{ m.name.charAt(0).toUpperCase() }}</span
                >
              </template>
              {{ m.name }}
            </ToggleChip>
          </div>
        </SettingsSection>

        <SettingsSection title="Pipeline states">
          <template #description>
            Started states shown in
            <strong class="text-ink">Pipeline now</strong>.
          </template>
          <div class="flex flex-wrap gap-2">
            <ToggleChip
              v-for="s in startedStates"
              :key="s.name"
              :dot="s.color"
              :pressed="isOn('pipeline', s.name, startedNames)"
              @click="toggle('pipeline', s.name, startedNames)"
            >
              {{ s.name }}
            </ToggleChip>
          </div>
        </SettingsSection>

        <SettingsSection title="Shipped states">
          <template #description>
            An issue counts as shipped the moment it enters one of these states.
            Drives
            <strong class="text-ink">Shipped today</strong>, the throughput
            chart and the changelog.
          </template>
          <div class="flex flex-wrap gap-2">
            <ToggleChip
              v-for="s in shippedOptions"
              :key="s.name"
              :dot="s.color"
              :pressed="isOn('shipped', s.name, completedNames)"
              @click="toggle('shipped', s.name, completedNames)"
            >
              {{ s.name }}
            </ToggleChip>
          </div>
        </SettingsSection>

        <SettingsSection title="Cycle time">
          <template #description>
            Measured from the first time an issue enters a
            <em>started</em> state until it is shipped.
          </template>
          <fieldset class="flex flex-col gap-1">
            <legend class="text-[13px] font-[600] text-muted mb-[6px]">
              Issues that skip straight to Done
            </legend>
            <label
              v-for="opt in cycleOptions"
              :key="opt.value"
              class="flex items-center gap-[10px] min-h-[40px] text-[14px] cursor-pointer"
            >
              <input
                v-model="draft.cycleNoStart"
                type="radio"
                name="cycle-no-start"
                :value="opt.value"
                class="w-[18px] h-[18px] m-0 accent-blue"
              />
              {{ opt.label }}
              <span
                v-if="opt.value === SETTING_DEFAULTS.cycleNoStart"
                class="text-[12px] text-muted"
                >(default)</span
              >
            </label>
          </fieldset>
        </SettingsSection>

        <SettingsSection title="Bug label">
          <template #description>
            Issues with this label feed
            <strong class="text-ink">Bugs created vs fixed</strong>.
          </template>
          <SettingsSelect
            v-model="draft.bugLabel"
            aria-label="Bug label"
            :dot="bugLabelColor"
          >
            <option v-for="l in bugLabelOptions" :key="l.name" :value="l.name">
              {{ l.name }}
            </option>
          </SettingsSelect>
        </SettingsSection>

        <SettingsSection title="Work mix categories">
          <template #description>
            Map Linear labels to the categories in
            <strong class="text-ink">Work mix</strong>. An issue matching
            several takes the first category from the top. Issues matching none
            are counted as Untyped.
          </template>
          <WorkMixEditor v-model="mixMapping" :labels="catalog.labels.value" />
        </SettingsSection>

        <SettingsSection title="Baseline">
          <template #description>
            The dashed line on the throughput chart: average issues shipped per
            workday over this window.
          </template>
          <div class="grid grid-cols-2 gap-3">
            <div class="flex flex-col gap-[6px]">
              <label
                for="settings-window"
                class="text-[13px] font-[600] text-muted"
                >Window</label
              >
              <SettingsSelect
                id="settings-window"
                v-model="draft.baselineWorkdays"
              >
                <option v-for="n in BASELINE_OPTIONS" :key="n" :value="n">
                  Last {{ n }} workdays
                </option>
              </SettingsSelect>
            </div>
            <div class="flex flex-col gap-[6px]">
              <label for="settings-tz" class="text-[13px] font-[600] text-muted"
                >Day starts in</label
              >
              <SettingsSelect id="settings-tz" v-model="draft.dayTimezone">
                <option value="local">
                  {{ localTimezone }}
                </option>
                <option value="UTC">UTC</option>
              </SettingsSelect>
            </div>
          </div>
          <fieldset class="flex flex-col gap-[6px]">
            <legend class="text-[13px] font-[600] text-muted mb-[6px]">
              Workdays
            </legend>
            <div class="flex flex-wrap gap-[6px]">
              <ToggleChip
                v-for="d in WEEKDAYS"
                :key="d.value"
                :pressed="draft.workdays.includes(d.value)"
                :check="false"
                class="min-w-[52px] justify-center"
                @click="toggle('workdays', d.value, [])"
              >
                {{ d.label }}
              </ToggleChip>
            </div>
          </fieldset>
        </SettingsSection>

        <SettingsSection title="Ship sound">
          <template #description>
            Plays when an issue ships. An assignee whose Linear account is
            linked to GitHub can pick their own by adding
            <code class="text-ink">shipped.mp3</code> to a public
            <code class="text-ink">[username]/paceboard-sounds</code> repo
            (first 10 seconds play).
          </template>
          <div class="flex flex-wrap gap-2">
            <ToggleChip
              :pressed="draft.shipSound"
              @click="draft.shipSound = !draft.shipSound"
            >
              Play sound
            </ToggleChip>
            <ToggleChip
              :pressed="draft.shipSound && draft.shipSoundCustom"
              :disabled="!draft.shipSound"
              class="disabled:opacity-50 disabled:pointer-events-none"
              @click="draft.shipSoundCustom = !draft.shipSoundCustom"
            >
              Use assignee's own sound
            </ToggleChip>
          </div>
        </SettingsSection>

        <SettingsSection title="Launchpad">
          <template #description>
            A rocket carrying the issue lifts off and bursts into fireworks when
            it ships. Click a row in the Shipped table to launch it again.
          </template>
          <div class="flex flex-wrap gap-2">
            <ToggleChip
              :pressed="draft.shipLaunch"
              @click="draft.shipLaunch = !draft.shipLaunch"
            >
              Launch a rocket
            </ToggleChip>
          </div>
        </SettingsSection>

        <SettingsSection title="Bug weather">
          <template #description>
            The sky behind the dashboard follows the last 7 days of bugs: clear
            when more are fixed than created, rain when they pile up. Every
            shipped issue breaks the clouds for a moment.
          </template>
          <div class="flex flex-wrap gap-2">
            <ToggleChip
              :pressed="draft.bugWeather"
              @click="draft.bugWeather = !draft.bugWeather"
            >
              Show bug weather
            </ToggleChip>
          </div>
        </SettingsSection>

        <SettingsSection title="Refresh interval">
          <template #description>
            How often Paceboard pulls fresh data from Linear.
          </template>
          <SettingsSelect
            v-model="draft.pollIntervalMs"
            aria-label="Refresh interval"
          >
            <option
              v-for="opt in pollOptions"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </SettingsSelect>
        </SettingsSection>
      </div>

      <footer
        class="flex items-center justify-between gap-3 px-6 py-4 mt-3 border-t border-line-2 shrink-0"
      >
        <button
          type="button"
          class="min-h-[44px] px-1 text-[14px] font-[500] text-muted hover:text-ink transition-colors"
          @click="resetDefaults"
        >
          Reset to defaults
        </button>
        <div class="flex gap-[10px]">
          <button
            type="button"
            class="min-h-[44px] px-4 rounded-[8px] border border-line bg-panel text-[14px] font-[500] hover:border-muted transition-colors"
            @click="$emit('close')"
          >
            Cancel
          </button>
          <button
            type="button"
            class="min-h-[44px] px-[18px] rounded-[8px] bg-blue text-panel text-[14px] font-[600] hover:opacity-90 transition-opacity"
            @click="save"
          >
            Save
          </button>
        </div>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from "vue";
import SettingsSection from "./settings/SettingsSection.vue";
import SettingsSelect from "./settings/SettingsSelect.vue";
import ToggleChip from "./settings/ToggleChip.vue";
import WorkMixEditor from "./settings/WorkMixEditor.vue";
import {
  useSettings,
  SETTING_DEFAULTS,
  BASELINE_OPTIONS,
} from "../composables/useSettings.js";
import { useTeamCatalog } from "../composables/useTeamCatalog.js";
import { useShipSound } from "../composables/useShipSound.js";
import { useShipLaunch } from "../composables/useShipLaunch.js";
import { CATEGORY_COLORS, defaultMixMapping } from "../lib/workMix.js";

const props = defineProps({
  open: { type: Boolean, required: true },
});
const emit = defineEmits(["close"]);

const settings = useSettings();
const { pollOptions } = settings;
const catalog = useTeamCatalog();
const shipSound = useShipSound();
const shipLaunch = useShipLaunch();

const WEEKDAYS = [
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
  { label: "Sun", value: 0 },
];

const cycleOptions = [
  { value: "exclude", label: "Exclude from cycle time" },
  { value: "created", label: "Measure from created date instead" },
];

const localTimezone =
  Intl.DateTimeFormat().resolvedOptions().timeZone || "Local time";

const closeButton = ref(null);
let opener = null;

// Edits stay in this draft until Save. For memberIds, pipeline, shipped and
// workMix, null means "the default for this team" rather than an explicit list.
const draft = reactive({
  teamId: null,
  memberIds: null,
  pipeline: null,
  shipped: null,
  cycleNoStart: SETTING_DEFAULTS.cycleNoStart,
  bugLabel: "Bug",
  workMix: null,
  baselineWorkdays: SETTING_DEFAULTS.baselineWorkdays,
  dayTimezone: SETTING_DEFAULTS.dayTimezone,
  workdays: [...SETTING_DEFAULTS.workdays],
  shipSound: SETTING_DEFAULTS.shipSound,
  shipSoundCustom: SETTING_DEFAULTS.shipSoundCustom,
  shipLaunch: SETTING_DEFAULTS.shipLaunch,
  bugWeather: SETTING_DEFAULTS.bugWeather,
  pollIntervalMs: settings.pollDefault,
});

function loadDraft() {
  Object.assign(draft, {
    teamId: settings.selectedTeamId.value,
    memberIds: settings.selectedMemberIds.value?.length
      ? [...settings.selectedMemberIds.value]
      : null,
    pipeline: settings.pipelineStates.value && [
      ...settings.pipelineStates.value,
    ],
    shipped: settings.shippedStates.value && [...settings.shippedStates.value],
    cycleNoStart: settings.cycleNoStart.value,
    bugLabel: settings.bugLabel.value,
    workMix: settings.workMix.value && structuredClone(settings.workMix.value),
    baselineWorkdays: settings.baselineWorkdays.value,
    dayTimezone: settings.dayTimezone.value,
    workdays: [...settings.workdays.value],
    shipSound: settings.shipSound.value,
    shipSoundCustom: settings.shipSoundCustom.value,
    shipLaunch: settings.shipLaunch.value,
    bugWeather: settings.bugWeather.value,
    pollIntervalMs: settings.pollIntervalMs.value,
  });
}

watch(
  () => props.open,
  async (open) => {
    if (!open) {
      opener?.focus();
      opener = null;
      return;
    }
    opener = document.activeElement;
    loadDraft();
    catalog.load(draft.teamId);
    await nextTick();
    closeButton.value?.focus();
  },
  { immediate: true },
);

// State names differ between teams, so selections tied to the old team reset.
function onTeamChange(teamId) {
  draft.memberIds = null;
  draft.pipeline = null;
  draft.shipped = null;
  catalog.load(teamId);
}

const allMemberIds = computed(() => catalog.members.value.map((m) => m.id));
const startedStates = computed(() =>
  catalog.states.value.filter((s) => s.type === "started"),
);
const startedNames = computed(() => startedStates.value.map((s) => s.name));
const completedNames = computed(() =>
  catalog.states.value.filter((s) => s.type === "completed").map((s) => s.name),
);
const shippedOptions = computed(() => [
  ...catalog.states.value.filter((s) => s.type === "completed"),
  ...startedStates.value,
]);

function isOn(key, value, defaults) {
  return (draft[key] ?? defaults).includes(value);
}

// The last remaining selection can't be turned off: an empty list would hide
// every issue rather than mean "none configured".
function toggle(key, value, defaults) {
  const current = draft[key] ?? defaults;
  const next = current.includes(value)
    ? current.filter((v) => v !== value)
    : [...current, value];
  if (next.length) draft[key] = next;
}

function sameSet(a, b) {
  return a.length === b.length && a.every((x) => b.includes(x));
}

function orDefault(list, defaults) {
  return list && !sameSet(list, defaults) ? list : null;
}

const bugLabelOptions = computed(() => {
  const labels = catalog.labels.value;
  return labels.some((l) => l.name === draft.bugLabel)
    ? labels
    : [{ name: draft.bugLabel, color: "" }, ...labels];
});

const bugLabelColor = computed(
  () =>
    catalog.labels.value.find((l) => l.name === draft.bugLabel)?.color || "",
);

const mixMapping = computed({
  get: () =>
    draft.workMix ??
    defaultMixMapping(
      catalog.labels.value.map((l) => l.name),
      draft.bugLabel,
    ),
  set: (mapping) => {
    draft.workMix = mapping;
  },
});

function resetDefaults() {
  Object.assign(draft, {
    memberIds: null,
    pipeline: SETTING_DEFAULTS.pipelineStates,
    shipped: SETTING_DEFAULTS.shippedStates,
    cycleNoStart: SETTING_DEFAULTS.cycleNoStart,
    bugLabel: "Bug",
    workMix: SETTING_DEFAULTS.workMix,
    baselineWorkdays: SETTING_DEFAULTS.baselineWorkdays,
    dayTimezone: SETTING_DEFAULTS.dayTimezone,
    workdays: [...SETTING_DEFAULTS.workdays],
    shipSound: SETTING_DEFAULTS.shipSound,
    shipSoundCustom: SETTING_DEFAULTS.shipSoundCustom,
    shipLaunch: SETTING_DEFAULTS.shipLaunch,
    bugWeather: SETTING_DEFAULTS.bugWeather,
    pollIntervalMs: settings.pollDefault,
  });
}

function save() {
  settings.setSelectedTeamId(draft.teamId);
  settings.setSelectedMemberIds(orDefault(draft.memberIds, allMemberIds.value));
  settings.setPipelineStates(orDefault(draft.pipeline, startedNames.value));
  settings.setShippedStates(orDefault(draft.shipped, completedNames.value));
  settings.setCycleNoStart(draft.cycleNoStart);
  settings.setBugLabel(draft.bugLabel);
  settings.setWorkMix(draft.workMix);
  settings.setBaselineWorkdays(draft.baselineWorkdays);
  settings.setDayTimezone(draft.dayTimezone);
  settings.setWorkdays(draft.workdays);
  settings.setPollIntervalMs(draft.pollIntervalMs);
  if (draft.shipSound && !settings.shipSound.value) shipSound.play();
  settings.setShipSound(draft.shipSound);
  settings.setShipSoundCustom(draft.shipSoundCustom);
  if (draft.shipLaunch && !settings.shipLaunch.value) {
    shipLaunch.launch({
      id: "preview",
      identifier: "PACE-1",
      title: "Launchpad is go",
      color: CATEGORY_COLORS.Feature,
      owner: "",
    });
  }
  settings.setShipLaunch(draft.shipLaunch);
  settings.setBugWeather(draft.bugWeather);
  emit("close");
}
</script>

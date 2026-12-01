<template>
  <Dialog :open="open" @update:open="(v) => !v && $emit('close')">
    <DialogContent
      :show-close-button="false"
      class="bg-panel border border-line ring-0 rounded-[var(--radius-card)] shadow-[var(--shadow-card)] w-[528px] max-w-[calc(100%-2rem)] sm:max-w-[528px] h-[min(720px,92vh)] flex flex-col gap-0 p-0 text-ink"
    >
      <Tabs v-model="activeTab" class="flex-1 min-h-0 gap-0">
        <header class="shrink-0 border-b border-line-2">
          <div class="flex items-center justify-between pl-6 pr-4 pt-4 pb-1">
            <DialogTitle class="text-[18px] font-[700] leading-normal">
              Settings
            </DialogTitle>
            <DialogDescription class="sr-only">
              Configure which Linear data Paceboard tracks and how it is shown.
            </DialogDescription>
            <DialogClose as-child>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close settings"
                class="size-11 rounded-[8px]"
              >
                <XIcon class="size-[18px]" />
              </Button>
            </DialogClose>
          </div>
          <TabsList
            variant="line"
            aria-label="Settings categories"
            class="gap-5 p-0 px-6 group-data-horizontal/tabs:h-auto"
          >
            <TabsTrigger
              v-for="tab in TABS"
              :key="tab.value"
              :value="tab.value"
              class="flex-none h-auto px-0 pt-2 pb-3 rounded-none text-[14px] font-[600] group-data-horizontal/tabs:after:bottom-[-1px]"
            >
              {{ tab.label }}
            </TabsTrigger>
          </TabsList>
        </header>

        <div class="overflow-y-auto flex-1 px-6 pt-5 pb-2 flex flex-col gap-7">
          <p
            v-if="catalog.error.value"
            class="flex items-center gap-3 text-[13px] text-red bg-red-bg rounded-[8px] px-3 py-2"
          >
            {{ catalog.error.value }}
            <Button
              variant="link"
              class="ml-auto h-auto p-0 font-[600] text-red underline"
              @click="catalog.load(draft.teamId)"
            >
              Retry
            </Button>
          </p>

          <TabsContent value="team" class="flex flex-col gap-7">
            <SettingsSection title="Linear team">
              <template #description>
                Workflow states and labels on the Metrics tab come from this
                team.
              </template>
              <SettingsSelect
                v-model="draft.teamId"
                aria-label="Linear team"
                :options="teamOptions"
                @update:model-value="onTeamChange"
              />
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

            <SettingsSection title="Refresh interval">
              <template #description>
                How often Paceboard pulls fresh data from Linear.
              </template>
              <SettingsSelect
                v-model="draft.pollIntervalMs"
                aria-label="Refresh interval"
                :options="pollOptions"
              />
            </SettingsSection>
          </TabsContent>

          <TabsContent value="metrics" class="flex flex-col gap-7">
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
                An issue counts as shipped the moment it enters one of these
                states. Drives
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
                <legend
                  class="text-[13px] font-[600] text-muted-foreground mb-[6px]"
                >
                  Issues that skip straight to Done
                </legend>
                <RadioGroup v-model="draft.cycleNoStart" class="gap-0">
                  <Label
                    v-for="opt in cycleOptions"
                    :key="opt.value"
                    class="flex items-center gap-[10px] min-h-[40px] text-[14px] font-normal cursor-pointer"
                  >
                    <RadioGroupItem :value="opt.value" class="size-[18px]" />
                    {{ opt.label }}
                    <span
                      v-if="opt.value === SETTING_DEFAULTS.cycleNoStart"
                      class="text-[12px] text-muted-foreground"
                      >(default)</span
                    >
                  </Label>
                </RadioGroup>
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
                :options="bugLabelOptions"
              />
            </SettingsSection>

            <SettingsSection title="Work mix categories">
              <template #description>
                Map Linear labels to the categories in
                <strong class="text-ink">Work mix</strong>. An issue matching
                several takes the first category from the top. Issues matching
                none are counted as Untyped.
              </template>
              <WorkMixEditor
                v-model="mixMapping"
                :labels="catalog.labels.value"
              />
            </SettingsSection>

            <SettingsSection title="Baseline">
              <template #description>
                The dashed line on the throughput chart: average issues shipped
                per workday over this window.
              </template>
              <div class="grid grid-cols-2 gap-3">
                <div class="flex flex-col gap-[6px]">
                  <Label
                    for="settings-window"
                    class="text-[13px] font-[600] text-muted-foreground"
                    >Window</Label
                  >
                  <SettingsSelect
                    id="settings-window"
                    v-model="draft.baselineWorkdays"
                    :options="baselineOptions"
                  />
                </div>
                <div class="flex flex-col gap-[6px]">
                  <Label
                    for="settings-tz"
                    class="text-[13px] font-[600] text-muted-foreground"
                    >Day starts in</Label
                  >
                  <SettingsSelect
                    id="settings-tz"
                    v-model="draft.dayTimezone"
                    :options="timezoneOptions"
                  />
                </div>
              </div>
              <fieldset class="flex flex-col gap-[6px]">
                <legend
                  class="text-[13px] font-[600] text-muted-foreground mb-[6px]"
                >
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
          </TabsContent>

          <TabsContent value="effects" class="flex flex-col gap-7">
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
                  @click="draft.shipSoundCustom = !draft.shipSoundCustom"
                >
                  Use assignee's own sound
                </ToggleChip>
              </div>
            </SettingsSection>

            <SettingsSection title="Launchpad">
              <template #description>
                A rocket carrying the issue lifts off and bursts into fireworks
                when it ships. Click a row in the Shipped table to launch it
                again.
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
                The sky behind the dashboard follows the last 7 days of bugs:
                clear when more are fixed than created, rain when they pile up.
                Every shipped issue breaks the clouds for a moment.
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
          </TabsContent>
        </div>
      </Tabs>

      <footer
        class="flex items-center justify-between gap-3 px-6 py-4 mt-3 border-t border-line-2 shrink-0"
      >
        <Button
          variant="ghost"
          class="min-h-[44px] h-auto px-1 text-[14px] font-[500] hover:bg-transparent"
          @click="resetDefaults"
        >
          Reset to defaults
        </Button>
        <div class="flex gap-[10px]">
          <Button
            variant="outline"
            class="min-h-[44px] h-auto px-4 rounded-[8px] text-[14px] font-[500]"
            @click="$emit('close')"
          >
            Cancel
          </Button>
          <Button
            class="min-h-[44px] h-auto px-[18px] rounded-[8px] text-[14px] font-[600]"
            @click="save"
          >
            Save
          </Button>
        </div>
      </footer>
    </DialogContent>
  </Dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { XIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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

const TABS = [
  { value: "team", label: "Team" },
  { value: "metrics", label: "Metrics" },
  { value: "effects", label: "Effects" },
];
const activeTab = ref(TABS[0].value);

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
  (open) => {
    if (!open) return;
    activeTab.value = TABS[0].value;
    loadDraft();
    catalog.load(draft.teamId);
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

const teamOptions = computed(() => [
  { value: null, label: "All teams" },
  ...catalog.teams.value.map((t) => ({
    value: t.id,
    label: `${t.name} (${t.key})`,
  })),
]);

const bugLabelOptions = computed(() => {
  const labels = catalog.labels.value;
  const all = labels.some((l) => l.name === draft.bugLabel)
    ? labels
    : [{ name: draft.bugLabel, color: "" }, ...labels];
  return all.map((l) => ({ value: l.name, label: l.name, color: l.color }));
});

const baselineOptions = BASELINE_OPTIONS.map((n) => ({
  value: n,
  label: `Last ${n} workdays`,
}));

const timezoneOptions = [
  { value: "local", label: localTimezone },
  { value: "UTC", label: "UTC" },
];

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

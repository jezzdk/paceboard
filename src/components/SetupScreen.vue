<template>
  <div
    class="flex items-center justify-center min-h-screen px-6 py-8 text-ink bg-bg"
  >
    <div class="w-full max-w-[480px] flex flex-col gap-6">
      <!-- Logo -->
      <div class="flex items-center gap-3">
        <span
          aria-hidden="true"
          class="h-9 flex items-center shrink-0 text-[22px] leading-none tracking-[-0.12em] select-none"
          >🏃‍♂️💨</span
        >
        <span class="text-[17px] font-[650] tracking-[-0.01em]">Paceboard</span>
      </div>

      <!-- Stepper -->
      <ol
        aria-label="Setup progress"
        class="self-center flex flex-wrap items-center justify-center gap-[10px] font-mono text-[12px] text-muted"
      >
        <template v-for="(label, i) in STEP_LABELS" :key="i">
          <li
            :aria-current="i + 1 === step ? 'step' : undefined"
            :class="[
              'flex items-center gap-2',
              i + 1 === step ? 'text-ink font-[500]' : '',
            ]"
          >
            <span
              :class="[
                'w-[22px] h-[22px] rounded-full flex items-center justify-center transition-colors',
                i + 1 < step
                  ? 'bg-green-bg text-green'
                  : i + 1 === step
                    ? 'bg-ink text-panel'
                    : 'border border-faint/50',
              ]"
            >
              <svg
                v-if="i + 1 < step"
                aria-hidden="true"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M5 12l5 5L20 7" />
              </svg>
              <template v-else>{{ i + 1 }}</template>
            </span>
            {{ label }}
          </li>
          <li
            v-if="i < STEP_LABELS.length - 1"
            aria-hidden="true"
            class="w-7 h-px bg-faint/50"
          />
        </template>
      </ol>

      <!-- Card -->
      <div
        class="bg-panel border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] p-8 flex flex-col gap-5"
      >
        <!-- Step 1: Connect -->
        <template v-if="step === 1">
          <div>
            <h1 class="text-[18px] font-[650] tracking-[-0.01em] leading-tight">
              Connect Linear
            </h1>
            <p class="text-[13px] text-muted mt-1">
              Paceboard needs read-only access to your workspace.
            </p>
          </div>

          <div class="flex flex-col gap-2 text-[12.5px] text-muted">
            <div class="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <circle
                  cx="8"
                  cy="8"
                  r="7"
                  stroke="#22c55e"
                  stroke-width="1.5"
                />
                <polyline
                  points="5 8 7 10 11 6"
                  stroke="#22c55e"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              Runs entirely in your browser — no servers, no telemetry
            </div>
            <div class="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <circle
                  cx="8"
                  cy="8"
                  r="7"
                  stroke="#22c55e"
                  stroke-width="1.5"
                />
                <polyline
                  points="5 8 7 10 11 6"
                  stroke="#22c55e"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              Read-only access — Paceboard never writes to Linear
            </div>
          </div>

          <div v-if="oauthAvailable" class="flex flex-col gap-3">
            <div
              v-if="oauthStatus === 'exchanging'"
              class="flex items-center justify-center gap-2 py-3 text-[13px] font-mono text-muted"
            >
              <span
                class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
              />
              Completing authorization…
            </div>
            <button
              v-else
              type="button"
              class="w-full px-4 py-[11px] rounded-[10px] bg-ink text-panel text-[13.5px] font-[600] hover:opacity-90 transition-opacity"
              @click="startOAuth"
            >
              Connect with Linear
            </button>
            <div
              v-if="oauthStatus === 'error' && oauthError"
              class="text-[12px] text-red bg-red-bg px-3 py-2 rounded-[8px] font-mono"
            >
              {{ oauthError }}
            </div>
            <button
              type="button"
              class="self-center text-[12px] font-mono text-faint hover:text-ink transition-colors"
              @click="patOpen = !patOpen"
            >
              {{
                patOpen ? "Hide manual key entry" : "Or use a personal API key"
              }}
            </button>
          </div>

          <template v-if="patOpen || !oauthAvailable">
            <div class="border border-line rounded-[10px] overflow-hidden">
              <button
                type="button"
                class="w-full flex items-center justify-between px-4 py-3 text-left text-[12.5px] font-[550]"
                @click="helpOpen = !helpOpen"
              >
                <span>How to get a Linear personal API key</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 20 20"
                  fill="none"
                  :class="[
                    'transition-transform text-muted',
                    helpOpen ? 'rotate-180' : '',
                  ]"
                >
                  <path
                    d="M5 7l5 6 5-6"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
              <div
                v-if="helpOpen"
                class="px-4 pb-4 text-[12px] text-muted leading-relaxed"
              >
                <ol class="list-decimal pl-4 flex flex-col gap-1">
                  <li>
                    Open
                    <a
                      class="text-blue underline"
                      href="https://linear.app/settings/api"
                      target="_blank"
                      rel="noreferrer"
                      >Linear → Settings → API</a
                    >.
                  </li>
                  <li>
                    Under <strong>Personal API keys</strong>, click
                    <em>Create key</em>.
                  </li>
                  <li>Set scope to <strong>Read</strong> only.</li>
                  <li>Copy the key and paste it below.</li>
                </ol>
              </div>
            </div>

            <form class="flex flex-col gap-3" @submit.prevent="onSubmitPat">
              <label class="flex flex-col gap-[6px]">
                <span class="text-[11.5px] font-mono text-faint"
                  >Personal API key</span
                >
                <input
                  v-model="patInput"
                  type="text"
                  autocomplete="off"
                  autocapitalize="off"
                  autocorrect="off"
                  spellcheck="false"
                  placeholder="lin_api_…"
                  class="w-full px-3 py-[9px] bg-bg border border-line rounded-[8px] text-[13px] font-mono focus:outline-none focus:border-blue"
                  :disabled="patLoading"
                />
              </label>
              <div
                v-if="patError"
                class="text-[12px] text-red bg-red-bg px-3 py-2 rounded-[8px] font-mono"
              >
                {{ patError }}
              </div>
              <button
                type="submit"
                class="w-full px-4 py-[11px] rounded-[10px] bg-ink text-panel text-[13.5px] font-[600] disabled:opacity-50 hover:opacity-90 transition-opacity"
                :disabled="patLoading || !patInput.trim()"
              >
                {{ patLoading ? "Verifying…" : "Connect" }}
              </button>
            </form>
          </template>

          <p class="text-[11px] text-faint font-mono leading-[1.5]">
            Your token is stored in this browser's localStorage and sent only to
            api.linear.app.
          </p>
        </template>

        <!-- Step 2: Team -->
        <template v-else-if="step === 2">
          <div>
            <h1 class="text-[18px] font-[650] tracking-[-0.01em] leading-tight">
              Pick a team
            </h1>
            <p class="text-[13px] text-muted mt-1">
              Filter metrics to a specific Linear team, or include everything.
            </p>
          </div>

          <div
            v-if="teamsLoading"
            class="flex items-center gap-2 py-2 text-[13px] font-mono text-muted"
          >
            <span
              class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
            />
            Loading teams…
          </div>
          <div
            v-else-if="teamsError"
            class="text-[12px] text-red bg-red-bg px-3 py-2 rounded-[8px] font-mono"
          >
            {{ teamsError }}
          </div>
          <div v-else class="flex flex-wrap gap-[8px]">
            <button
              v-for="t in teams"
              :key="t.id"
              type="button"
              :class="[
                'flex items-center gap-[6px] px-[10px] py-[6px] rounded-full border text-[12.5px] transition-colors',
                localTeamId === t.id
                  ? 'border-blue bg-blue-bg text-blue font-[550]'
                  : 'border-line bg-panel-2 text-muted hover:border-muted hover:text-ink',
              ]"
              @click="localTeamId = localTeamId === t.id ? null : t.id"
            >
              <span
                v-if="t.icon && /\p{Emoji_Presentation}/u.test(t.icon)"
                class="text-[13px]"
                >{{ t.icon }}</span
              >
              {{ t.name }}
            </button>
          </div>

          <div class="flex items-center justify-between pt-1">
            <button
              type="button"
              class="text-[12px] font-mono text-faint hover:text-ink transition-colors"
              @click="step = 1"
            >
              ← Back
            </button>
            <button
              type="button"
              class="px-[16px] py-[8px] rounded-[10px] bg-ink text-panel text-[13px] font-[600] hover:opacity-90 transition-opacity disabled:opacity-50"
              :disabled="teamsLoading"
              @click="onTeamContinue"
            >
              Continue →
            </button>
          </div>
        </template>

        <!-- Step 3: Members -->
        <template v-else-if="step === 3">
          <div>
            <h1 class="text-[18px] font-[650] tracking-[-0.01em] leading-tight">
              Pick your team
            </h1>
            <p class="text-[13px] text-muted mt-1">
              Filter metrics to specific people, or leave all deselected to
              include everyone.
            </p>
          </div>

          <div
            v-if="membersLoading"
            class="flex items-center gap-2 py-2 text-[13px] font-mono text-muted"
          >
            <span
              class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
            />
            Loading members…
          </div>
          <div v-else class="flex flex-wrap gap-[8px]">
            <button
              v-for="m in availableMembers"
              :key="m.id"
              type="button"
              :class="[
                'flex items-center gap-[6px] px-[10px] py-[6px] rounded-full border text-[12.5px] transition-colors',
                localMemberIds !== null && localMemberIds.includes(m.id)
                  ? 'border-blue bg-blue-bg text-blue font-[550]'
                  : 'border-line bg-panel-2 text-muted hover:border-muted hover:text-ink',
              ]"
              @click="toggleMember(m.id)"
            >
              <img
                v-if="m.avatarUrl"
                :src="m.avatarUrl"
                :alt="m.name"
                class="w-4 h-4 rounded-full shrink-0"
              />
              <span
                v-else
                class="w-4 h-4 rounded-full bg-line text-[8px] font-[650] text-muted flex items-center justify-center shrink-0 leading-none"
                >{{ m.name.slice(0, 1).toUpperCase() }}</span
              >
              {{ m.name }}
            </button>
            <button
              v-if="localMemberIds !== null"
              type="button"
              class="px-[10px] py-[6px] rounded-full border border-line text-[12px] text-faint hover:text-ink transition-colors"
              @click="localMemberIds = null"
            >
              Clear
            </button>
          </div>

          <div class="flex items-center justify-between pt-1">
            <button
              type="button"
              class="text-[12px] font-mono text-faint hover:text-ink transition-colors"
              @click="step = 2"
            >
              ← Back
            </button>
            <button
              type="button"
              class="px-[16px] py-[8px] rounded-[10px] bg-ink text-panel text-[13px] font-[600] hover:opacity-90 transition-opacity"
              @click="onMembersContinue"
            >
              Continue →
            </button>
          </div>
        </template>

        <!-- Step 4: Sync -->
        <template v-else-if="step === 4">
          <div class="flex flex-col gap-[6px]">
            <h1 class="text-[22px] font-[700] leading-tight">
              {{
                syncStatus === "done"
                  ? "Your baseline is ready"
                  : "Building your baseline"
              }}
            </h1>
            <p class="text-[14px] leading-[1.5] text-muted">
              {{ syncSummary }}
            </p>
          </div>

          <div class="flex flex-col gap-2">
            <div
              role="progressbar"
              aria-label="Sync progress"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="syncPercent"
              class="h-2 rounded-full bg-inset overflow-hidden"
            >
              <div
                class="h-full rounded-full bg-ink transition-[width] duration-300"
                :style="{ width: syncPercent + '%' }"
              />
            </div>
            <p class="flex justify-between font-mono text-[12px] text-muted">
              <span>{{ syncPercent }}%</span>
              <span>{{ syncStatusLabel }}</span>
            </p>
          </div>

          <ul class="flex flex-col border border-line-2 rounded-[10px]">
            <li
              v-for="s in syncSteps"
              :key="s.name"
              class="flex items-center gap-3 px-[14px] py-3 border-b border-line-2 last:border-b-0"
            >
              <span
                v-if="s.state === 'done'"
                class="flex-none w-[22px] h-[22px] rounded-full bg-green-bg text-green flex items-center justify-center"
              >
                <svg
                  role="img"
                  aria-label="Done"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M5 12l5 5L20 7" />
                </svg>
              </span>
              <span
                v-else-if="s.state === 'running'"
                role="img"
                aria-label="In progress"
                class="flex-none w-[22px] h-[22px] rounded-full border-2 border-ink border-r-line animate-spin"
              />
              <span
                v-else
                role="img"
                aria-label="Waiting"
                class="flex-none w-[22px] h-[22px] rounded-full border border-dashed border-faint"
              />
              <span
                :class="[
                  'flex-auto text-[14px]',
                  s.state === 'waiting' ? 'text-muted' : 'text-ink',
                  s.state === 'running' ? 'font-[600]' : '',
                ]"
                >{{ s.name }}</span
              >
              <span class="font-mono text-[12px] text-muted">{{
                s.detail
              }}</span>
            </li>
          </ul>

          <div
            v-if="syncStatus === 'error'"
            class="text-[12px] text-red bg-red-bg px-3 py-2 rounded-[8px] font-mono"
          >
            {{ syncError }}
          </div>

          <div class="flex items-center justify-between gap-3">
            <button
              type="button"
              class="min-h-[44px] px-1 text-[14px] font-[500] text-muted hover:text-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="syncStatus === 'running'"
              @click="step = 3"
            >
              Back
            </button>
            <button
              v-if="syncStatus === 'error'"
              type="button"
              class="min-h-[48px] px-[22px] rounded-[10px] bg-ink text-panel text-[15px] font-[600] hover:opacity-90 transition-opacity"
              @click="runSync"
            >
              Try again
            </button>
            <button
              v-else
              type="button"
              :class="[
                'min-h-[48px] px-[22px] rounded-[10px] text-[15px] font-[600] transition-opacity',
                syncStatus === 'done'
                  ? 'bg-ink text-panel hover:opacity-90'
                  : 'bg-inset border border-line text-muted cursor-not-allowed',
              ]"
              :disabled="syncStatus !== 'done'"
              @click="markSetupComplete"
            >
              Open dashboard
            </button>
          </div>
        </template>
      </div>

      <p
        v-if="step === 4"
        class="self-center max-w-[480px] text-center font-mono text-[12px] leading-[1.6] text-muted"
      >
        Data is fetched straight from api.linear.app into this browser and never
        stored on a server.
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useLinearAuth } from "../composables/useLinearAuth.js";
import { useSettings } from "../composables/useSettings.js";
import { useFlowData } from "../composables/useFlowData.js";
import {
  fetchTeams,
  fetchTeamMembers,
  fetchWorkspaceMembers,
  MAX_PAGES,
} from "../lib/linear.js";

const STEP_LABELS = ["Connect", "Team", "Members", "Sync"];

const {
  connect,
  startOAuth,
  oauthAvailable,
  oauthStatus,
  oauthError,
  isConnected,
  completeOAuth,
} = useLinearAuth();
const { setSelectedTeamId, setSelectedMemberIds, markSetupComplete } =
  useSettings();
const flow = useFlowData();

// step state
const step = ref(isConnected.value ? 2 : 1);

// Step 1
const patOpen = ref(!oauthAvailable);
const helpOpen = ref(false);
const patInput = ref("");
const patLoading = ref(false);
const patError = ref("");

// Step 2
const teams = ref([]);
const teamsLoading = ref(false);
const teamsError = ref("");
const localTeamId = ref(null);

// Step 3
const availableMembers = ref([]);
const membersLoading = ref(false);
const localMemberIds = ref(null);

async function onSubmitPat() {
  patError.value = "";
  patLoading.value = true;
  try {
    await connect(patInput.value.trim());
  } catch (e) {
    patError.value = e.message || "Could not connect to Linear";
    return;
  } finally {
    patLoading.value = false;
  }
  // Advance explicitly: after "Back" from step 2 we're already connected, so
  // the isConnected watcher won't fire when the token is swapped for a PAT.
  await goToTeams();
}

async function goToTeams() {
  if (step.value !== 1) return;
  step.value = 2;
  await loadTeams();
}

async function loadTeams() {
  teamsLoading.value = true;
  teamsError.value = "";
  try {
    teams.value = await fetchTeams();
  } catch (e) {
    teamsError.value = e.message || "Failed to load teams";
  } finally {
    teamsLoading.value = false;
  }
}

async function loadMembers(teamId) {
  membersLoading.value = true;
  try {
    if (teamId) {
      availableMembers.value = await fetchTeamMembers(teamId);
    } else {
      availableMembers.value = await fetchWorkspaceMembers();
    }
  } catch {
    availableMembers.value = [];
  } finally {
    membersLoading.value = false;
  }
}

function toggleMember(id) {
  if (localMemberIds.value === null) {
    localMemberIds.value = [id];
    return;
  }
  const idx = localMemberIds.value.indexOf(id);
  if (idx >= 0) {
    const next = localMemberIds.value.filter((x) => x !== id);
    localMemberIds.value = next.length ? next : null;
  } else {
    localMemberIds.value = [...localMemberIds.value, id];
  }
}

function onTeamContinue() {
  setSelectedTeamId(localTeamId.value);
  step.value = 3;
  loadMembers(localTeamId.value);
}

async function onMembersContinue() {
  setSelectedMemberIds(localMemberIds.value);
  step.value = 4;
  await runSync();
}

// Step 4: sync progress. Linear's connections expose no total count, so the
// issue phase is measured against the paginator's page cap and snaps to the
// end when the last page arrives.
const syncStatus = ref("idle"); // idle | running | done | error
const syncError = ref("");
const membersFetched = ref(null);
const issuePages = ref(0);
const issuesFetched = ref(0);
const issuesDone = ref(false);

async function runSync() {
  syncStatus.value = "running";
  syncError.value = "";
  membersFetched.value = null;
  issuePages.value = 0;
  issuesFetched.value = 0;
  issuesDone.value = false;
  await flow.refresh({
    onProgress(p) {
      if (p.phase === "members") membersFetched.value = p.count;
      if (p.phase === "issues") {
        issuePages.value = p.page;
        issuesFetched.value = p.fetched;
        if (!p.hasNextPage) issuesDone.value = true;
      }
    },
  });
  if (flow.error.value) {
    syncStatus.value = "error";
    syncError.value = flow.error.value;
  } else {
    issuesDone.value = true;
    syncStatus.value = "done";
  }
}

const selectedTeam = computed(
  () => teams.value.find((t) => t.id === localTeamId.value) || null,
);

const syncSummary = computed(() => {
  const scope = selectedTeam.value
    ? `${selectedTeam.value.name} (${selectedTeam.value.key})`
    : "all teams";
  const n = localMemberIds.value?.length;
  const who = n ? `${n} ${n === 1 ? "person" : "people"}` : "everyone";
  return syncStatus.value === "done"
    ? `Pulled the last 12 weeks of ${scope} for ${who}.`
    : `Pulling the last 12 weeks of ${scope} for ${who}. This usually takes under a minute.`;
});

const trackedPeople = computed(
  () =>
    localMemberIds.value?.length ||
    availableMembers.value.length ||
    membersFetched.value ||
    0,
);

const syncSteps = computed(() => {
  const done = syncStatus.value === "done";
  const issuesState = issuesDone.value
    ? "done"
    : syncStatus.value === "running"
      ? "running"
      : "waiting";
  const derived = done ? "done" : "waiting";
  return [
    {
      // The fetch loads the whole workspace (for names/avatars), but the count
      // shown is the people the dashboard will actually cover.
      name: "Team members",
      state:
        membersFetched.value != null
          ? "done"
          : syncStatus.value === "running"
            ? "running"
            : "waiting",
      detail:
        membersFetched.value != null ? `${trackedPeople.value} people` : "",
    },
    {
      name: "Issues from the last 12 weeks",
      state: issuesState,
      detail: issuePages.value ? `${issuesFetched.value} issues` : "",
    },
    {
      name: "Open work in the pipeline",
      state: derived,
      detail: done ? `${flow.pipelineTotal.value} in progress` : "",
    },
    {
      name: "Bugs created & fixed",
      state: derived,
      detail: done
        ? `${flow.bugsCreated7.value} / ${flow.bugsFixed7.value} last 7 d`
        : "",
    },
    {
      name: "Baseline & cycle times",
      state: derived,
      detail: done
        ? `${flow.throughputBaseline.value}/day · ${flow.cycleMedian7.value} d`
        : "",
    },
  ];
});

const syncPercent = computed(() => {
  if (syncStatus.value === "done") return 100;
  const members = membersFetched.value != null ? 10 : 0;
  const issues = issuesDone.value
    ? 85
    : Math.round((issuePages.value / MAX_PAGES) * 85);
  return Math.min(99, 5 + members + issues);
});

const syncStatusLabel = computed(() => {
  if (syncStatus.value === "done") return "done";
  if (syncStatus.value === "error") return "stopped";
  if (issuesDone.value) return "finishing…";
  if (!issuePages.value) return "connecting…";
  return `page ${issuePages.value + 1}…`;
});

// When OAuth connect or PAT connect succeeds, advance to step 2
watch(isConnected, async (connected) => {
  if (connected) await goToTeams();
});

onMounted(async () => {
  await completeOAuth();
  if (isConnected.value) {
    if (step.value === 1) step.value = 2;
    await loadTeams();
  }
});
</script>

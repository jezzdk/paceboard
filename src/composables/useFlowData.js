import { ref, computed } from "vue";
import {
  linearPaginate,
  fetchWorkspaceMembers,
  labelFullName,
} from "../lib/linear.js";
import { CATEGORY_COLORS, categorize, isBugLabel } from "../lib/workMix.js";
import { useSettings } from "./useSettings.js";

const {
  selectedMemberIds,
  bugLabel,
  selectedTeamId,
  pipelineStates,
  shippedStates,
  cycleNoStart,
  workMix,
  baselineWorkdays,
  dayTimezone,
  workdays,
} = useSettings();

const DAY = 86400000;
const WEEKS_BACK = 12;
const WEEK = 7 * DAY;
const CHART_WORKDAYS = 20;
const CLOCK_SKEW = 60_000;

function inUtc() {
  return dayTimezone.value === "UTC";
}

function startOfDay(t) {
  const d = new Date(t);
  if (inUtc()) d.setUTCHours(0, 0, 0, 0);
  else d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// Half-day steps land in the neighbouring day even across 23h/25h DST days.
function nextDay(dayStart) {
  return startOfDay(dayStart + DAY + DAY / 2);
}

function previousDay(dayStart) {
  return startOfDay(dayStart - DAY / 2);
}

function dayOfWeek(t) {
  const d = new Date(t);
  return inUtc() ? d.getUTCDay() : d.getDay();
}

const HOUR = 3600000;

// Under an hour in minutes, under a day in hours, otherwise days.
function formatDuration(ms) {
  if (ms < HOUR) return Math.round(ms / 60000) + " min";
  if (ms < DAY) return (ms / HOUR).toFixed(1) + " h";
  return (ms / DAY).toFixed(1) + " d";
}

function formatDay(t, options) {
  return new Date(t).toLocaleString("en", {
    ...options,
    timeZone: inUtc() ? "UTC" : undefined,
  });
}

function getLastWorkdays(n) {
  const allowed = new Set(workdays.value);
  const days = [];
  let t = startOfDay(Date.now());
  while (days.length < n) {
    if (allowed.has(dayOfWeek(t))) days.unshift(t);
    t = previousDay(t);
  }
  return days;
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function isMemberIncluded(issue) {
  const ids = selectedMemberIds.value;
  if (!ids || !ids.length) return true;
  const s = new Set(ids);
  const aid = issue.assignee?.id;
  // include unassigned issues so throughput counts all shipped work
  return !aid || s.has(aid);
}

function issueLabels(issue) {
  return (issue.labels?.nodes || []).map(labelFullName);
}

function classifyIssue(issue) {
  return categorize(issueLabels(issue), workMix.value, bugLabel.value || "Bug");
}

function isBugIssue(issue) {
  return issueLabels(issue).some((n) => isBugLabel(n, bugLabel.value || "Bug"));
}

// With custom shipped states the moment of shipping is the first transition
// into one of them, which only the issue history records.
function shippedAt(issue) {
  const names = shippedStates.value;
  if (!names)
    return issue.completedAt ? new Date(issue.completedAt).getTime() : null;
  const set = new Set(names);
  const entries = (issue.history?.nodes || [])
    .filter((h) => set.has(h.toState?.name))
    .map((h) => new Date(h.createdAt).getTime());
  if (entries.length) return Math.min(...entries);
  if (issue.completedAt && set.has(issue.state?.name))
    return new Date(issue.completedAt).getTime();
  return null;
}

function cycleStart(issue) {
  if (issue.startedAt) return new Date(issue.startedAt).getTime();
  if (cycleNoStart.value === "created" && issue.createdAt)
    return new Date(issue.createdAt).getTime();
  return null;
}

function flowQuery(teamId, withHistory) {
  const teamFilter = teamId ? "team: { id: { eq: $teamId } }" : "";
  const teamVar = teamId ? ", $teamId: ID!" : "";
  return `
    query FlowIssues($since: DateTimeOrDuration!, $after: String${teamVar}) {
      issues(
        first: ${withHistory ? 50 : 100}
        after: $after
        filter: {
          ${teamFilter}
          or: [
            { startedAt: { gte: $since } }
            { completedAt: { gte: $since } }
            { state: { type: { eq: "started" } } }
          ]
        }
      ) {
        nodes {
          id identifier title createdAt startedAt completedAt url
          state { name type color }
          assignee { id name displayName avatarUrl gitHubUserId }
          labels(first: 10) { nodes { name color parent { name } } }
          project { name }
          ${withHistory ? "history(first: 50) { nodes { createdAt toState { name } } }" : ""}
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  `;
}

const issues = ref([]);
const workspaceMembers = ref([]);
const loading = ref(false);
const error = ref("");
const fetchedAt = ref(null);
const truncated = ref(false);
const changelogDays = ref(1);
const newShipsSince = ref(null);
let lastFetchStartedAt = null;
let inflight = null;
let inflightKey = null;

function weeksAgo(n) {
  return new Date(Date.now() - n * WEEK).toISOString();
}

// onProgress({ phase: "members" | "issues", ... }) lets the setup screen show
// live sync progress. A fetch for the same team/query shape joins the one in
// flight; a changed one waits for it and then runs.
async function fetchFlow({ onProgress } = {}) {
  const teamId = selectedTeamId.value;
  const withHistory = shippedStates.value !== null;
  const key = `${teamId}|${withHistory}`;
  if (inflight) {
    if (inflightKey === key) return inflight;
    await inflight;
    return fetchFlow({ onProgress });
  }
  loading.value = true;
  error.value = "";
  inflightKey = key;
  inflight = (async () => {
    const startedAt = Date.now();
    try {
      const vars = {
        since: weeksAgo(WEEKS_BACK),
        ...(teamId ? { teamId } : {}),
      };
      const [result, members] = await Promise.all([
        linearPaginate(
          flowQuery(teamId, withHistory),
          vars,
          (d) => d.issues,
          (p) => onProgress?.({ phase: "issues", ...p }),
        ),
        fetchWorkspaceMembers().then((m) => {
          onProgress?.({ phase: "members", count: m.length });
          return m;
        }),
      ]);
      issues.value = result.nodes;
      truncated.value = result.truncated;
      workspaceMembers.value = members;
      fetchedAt.value = Date.now();
      newShipsSince.value = lastFetchStartedAt;
      lastFetchStartedAt = startedAt;
    } catch (e) {
      error.value = e.message || "Failed to load Linear data";
    } finally {
      loading.value = false;
      inflight = null;
      inflightKey = null;
    }
  })();
  return inflight;
}

export function useFlowData() {
  const activeIssues = computed(() => {
    const names = pipelineStates.value ? new Set(pipelineStates.value) : null;
    return issues.value.filter(
      (i) =>
        i.state?.type === "started" &&
        (!names || names.has(i.state.name)) &&
        isMemberIncluded(i),
    );
  });

  const shipped = computed(() => {
    const out = [];
    for (const issue of issues.value) {
      if (!isMemberIncluded(issue)) continue;
      const at = shippedAt(issue);
      if (at != null) out.push({ issue, at });
    }
    return out;
  });

  function shippedBetween(from, to = Infinity) {
    return shipped.value.filter((s) => s.at >= from && s.at < to);
  }

  // Empty after the first fetch, so opening the dashboard doesn't replay the day.
  const newlyShipped = computed(() =>
    newShipsSince.value == null
      ? []
      : shippedBetween(newShipsSince.value - CLOCK_SKEW).map(
          ({ issue }) => issue,
        ),
  );

  function cycleDays(entries) {
    const cycles = [];
    for (const { issue, at } of entries) {
      const start = cycleStart(issue);
      if (start == null) continue;
      const c = (at - start) / DAY;
      if (c >= 0) cycles.push(c);
    }
    return cycles;
  }

  const todayStart = computed(() => startOfDay(Date.now()));

  const todayShipped = computed(() => shippedBetween(todayStart.value));

  const shippedToday = computed(() => todayShipped.value.length);

  const cycleCountToday = computed(() => todayShipped.value.length);

  const cyclesToday = computed(() => cycleDays(todayShipped.value));

  const cycleCountWithStart = computed(() => cyclesToday.value.length);

  const cycleMeanToday = computed(() => +mean(cyclesToday.value).toFixed(1));
  const cycleMedianToday = computed(
    () => +median(cyclesToday.value).toFixed(1),
  );

  const cycleMedian7 = computed(
    () => +median(cycleDays(shippedBetween(Date.now() - 7 * DAY))).toFixed(1),
  );

  const cycleMedianPrev7 = computed(
    () =>
      +median(
        cycleDays(shippedBetween(Date.now() - 14 * DAY, Date.now() - 7 * DAY)),
      ).toFixed(1),
  );

  function bugsCreatedSince(from) {
    let n = 0;
    for (const i of issues.value) {
      if (!isMemberIncluded(i)) continue;
      if (!i.createdAt) continue;
      if (!isBugIssue(i)) continue;
      if (new Date(i.createdAt).getTime() >= from) n++;
    }
    return n;
  }

  function bugsFixedBetween(from, to) {
    return shippedBetween(from, to).filter((s) => isBugIssue(s.issue)).length;
  }

  const bugsCreatedToday = computed(() => bugsCreatedSince(todayStart.value));
  const bugsFixedToday = computed(() => bugsFixedBetween(todayStart.value));
  const bugsCreated7 = computed(() => bugsCreatedSince(Date.now() - 7 * DAY));
  const bugsFixed7 = computed(() => bugsFixedBetween(Date.now() - 7 * DAY));

  function throughputFor(n) {
    return getLastWorkdays(n).map((dayStart) => ({
      date: dayStart,
      label: formatDay(dayStart, { day: "numeric", month: "short" }),
      count: shippedBetween(dayStart, nextDay(dayStart)).length,
    }));
  }

  const dailyThroughput = computed(() => throughputFor(CHART_WORKDAYS));

  const throughputBaseline = computed(() => {
    const days = throughputFor(baselineWorkdays.value);
    if (!days.length) return 0;
    const total = days.reduce((s, d) => s + d.count, 0);
    return +(total / days.length).toFixed(1);
  });

  const pipelineStateCounts = computed(() => {
    const byState = new Map();
    for (const i of activeIssues.value) {
      const name = i.state?.name || "Unknown";
      const color = i.state?.color || "#8A909C";
      if (!byState.has(name)) byState.set(name, { name, color, count: 0 });
      byState.get(name).count++;
    }
    return [...byState.values()].sort((a, b) => b.count - a.count);
  });

  const pipelineTotal = computed(() => activeIssues.value.length);

  // The chosen members, or without a choice everyone assigned to fetched
  // work, so a large workspace doesn't list every user it has.
  const teamMembers = computed(() => {
    const ids = selectedMemberIds.value;
    const keep = ids?.length
      ? new Set(ids)
      : new Set(issues.value.map((i) => i.assignee?.id).filter(Boolean));
    return workspaceMembers.value.filter((m) => keep.has(m.id));
  });

  const inProgressItems = computed(() =>
    activeIssues.value.map((i) => ({
      id: i.id,
      identifier: i.identifier,
      title: i.title,
      url: i.url,
      ownerId: i.assignee?.id ?? null,
      owner: i.assignee?.displayName || i.assignee?.name || "",
      state: i.state?.name || "",
      startedAt: i.startedAt ? Date.parse(i.startedAt) : null,
    })),
  );

  function buildWorkMix(days) {
    const counts = { Bug: 0, Feature: 0, Support: 0, Chore: 0, Untyped: 0 };
    for (const { issue } of shippedBetween(Date.now() - days * DAY)) {
      counts[classifyIssue(issue)]++;
    }
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return Object.entries(counts)
      .filter(([, n]) => n > 0)
      .map(([name, count]) => ({
        name,
        fill: CATEGORY_COLORS[name],
        count,
        pct: total > 0 ? +((count / total) * 100).toFixed(1) : 0,
      }));
  }

  const workMix7 = computed(() => buildWorkMix(7));
  const workMix30 = computed(() => buildWorkMix(30));

  const bugsPerWorkday = computed(() => {
    return getLastWorkdays(5).map((dayStart) => {
      const dayEnd = nextDay(dayStart);
      let created = 0;
      for (const i of issues.value) {
        if (!isMemberIncluded(i)) continue;
        if (!isBugIssue(i)) continue;
        const t = i.createdAt ? new Date(i.createdAt).getTime() : null;
        if (t != null && t >= dayStart && t < dayEnd) created++;
      }
      return {
        label: formatDay(dayStart, {
          weekday: "short",
          day: "numeric",
          month: "short",
        }),
        created,
        fixed: bugsFixedBetween(dayStart, dayEnd),
      };
    });
  });

  const changelog = computed(() => {
    let since = todayStart.value;
    for (let d = 1; d < changelogDays.value; d++) since = previousDay(since);
    return shippedBetween(since)
      .sort((a, b) => b.at - a.at)
      .map(({ issue: i, at }) => {
        const start = cycleStart(i);
        const cycleMs = start != null && at >= start ? at - start : null;
        const category = classifyIssue(i);
        return {
          time:
            at >= todayStart.value
              ? new Date(at).toLocaleTimeString([], {
                  hour: "2-digit",
                  hourCycle: "h23",
                  minute: "2-digit",
                  timeZone: inUtc() ? "UTC" : undefined,
                })
              : formatDay(at, { day: "numeric", month: "short" }),
          id: i.id,
          identifier: i.identifier,
          title: i.title,
          url: i.url,
          category,
          categoryColor: CATEGORY_COLORS[category],
          area: i.project?.name || "—",
          owner: i.assignee?.displayName || i.assignee?.name || "—",
          gitHubUserId: i.assignee?.gitHubUserId || null,
          cycleTime: cycleMs != null ? formatDuration(cycleMs) : "no start",
          hasCycle: cycleMs != null,
        };
      });
  });

  return {
    loading,
    error,
    fetchedAt,
    truncated,
    workspaceMembers,
    shippedToday,
    cycleMeanToday,
    cycleMedianToday,
    cycleCountToday,
    cycleCountWithStart,
    cycleMedian7,
    cycleMedianPrev7,
    bugsCreatedToday,
    bugsFixedToday,
    bugsCreated7,
    bugsFixed7,
    dailyThroughput,
    throughputBaseline,
    pipelineStates: pipelineStateCounts,
    pipelineTotal,
    inProgressItems,
    teamMembers,
    workMix7,
    workMix30,
    bugsPerWorkday,
    changelog,
    changelogDays,
    newlyShipped,
    categoryColorOf: (issue) => CATEGORY_COLORS[classifyIssue(issue)],
    refresh: fetchFlow,
  };
}

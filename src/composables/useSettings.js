import { ref } from "vue";
import { MIX_CATEGORIES } from "../lib/workMix.js";

const POLL_KEY = "paceboard.pollIntervalMs";
const POLL_DEFAULT = 60_000;
const POLL_OPTIONS = [
  { label: "1 minute", value: 60_000 },
  { label: "5 minutes", value: 5 * 60_000 },
  { label: "10 minutes", value: 10 * 60_000 },
  { label: "15 minutes", value: 15 * 60_000 },
  { label: "30 minutes", value: 30 * 60_000 },
];

function loadPollInterval() {
  try {
    const raw = localStorage.getItem(POLL_KEY);
    if (!raw) return POLL_DEFAULT;
    const n = parseInt(raw, 10);
    return POLL_OPTIONS.some((o) => o.value === n) ? n : POLL_DEFAULT;
  } catch {
    return POLL_DEFAULT;
  }
}

const MEMBERS_KEY = "paceboard.selectedMemberIds";
const BUG_LABEL_KEY = "paceboard.bugLabel";
const TEAM_KEY = "paceboard.selectedTeamId";
const SETUP_KEY = "paceboard.setupComplete";

function loadSelectedMemberIds() {
  try {
    const raw = localStorage.getItem(MEMBERS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const pollIntervalMs = ref(loadPollInterval());
const selectedMemberIds = ref(loadSelectedMemberIds());
const bugLabel = ref(localStorage.getItem(BUG_LABEL_KEY) || "Bug");
const selectedTeamId = ref(localStorage.getItem(TEAM_KEY) || null);
const setupComplete = ref(localStorage.getItem(SETUP_KEY) === "1");

function setPollIntervalMs(n) {
  const value = POLL_OPTIONS.some((o) => o.value === n) ? n : POLL_DEFAULT;
  pollIntervalMs.value = value;
  try {
    localStorage.setItem(POLL_KEY, String(value));
  } catch {
    /* ignore */
  }
}

function setSelectedMemberIds(ids) {
  selectedMemberIds.value = ids;
  try {
    if (ids === null) {
      localStorage.removeItem(MEMBERS_KEY);
    } else {
      localStorage.setItem(MEMBERS_KEY, JSON.stringify(ids));
    }
  } catch {
    /* ignore */
  }
}

function setBugLabel(val) {
  bugLabel.value = val || "Bug";
  try {
    localStorage.setItem(BUG_LABEL_KEY, bugLabel.value);
  } catch {
    /* ignore */
  }
}

function setSelectedTeamId(id) {
  selectedTeamId.value = id || null;
  try {
    if (id) localStorage.setItem(TEAM_KEY, id);
    else localStorage.removeItem(TEAM_KEY);
  } catch {
    /* ignore */
  }
}

const isStringList = (v) =>
  v === null || (Array.isArray(v) && v.every((x) => typeof x === "string"));

export const BASELINE_OPTIONS = [20, 40];

export const SETTING_DEFAULTS = {
  pipelineStates: null,
  shippedStates: null,
  cycleNoStart: "exclude",
  workMix: null,
  baselineWorkdays: 20,
  dayTimezone: "local",
  workdays: [1, 2, 3, 4, 5],
  shipSound: false,
  shipSoundCustom: true,
  shipLaunch: false,
  bugWeather: false,
  orbitMode: false,
};

function persisted(key, fallback, isValid) {
  const value = ref(fallback);
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (isValid(parsed)) value.value = parsed;
    }
  } catch {
    /* ignore */
  }
  function set(next) {
    value.value = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  return [value, set];
}

// null means "every started state of the team".
const [pipelineStates, setPipelineStates] = persisted(
  "paceboard.pipelineStates",
  SETTING_DEFAULTS.pipelineStates,
  isStringList,
);
// null means "every completed state", i.e. Linear's own completedAt.
const [shippedStates, setShippedStates] = persisted(
  "paceboard.shippedStates",
  SETTING_DEFAULTS.shippedStates,
  isStringList,
);
const [cycleNoStart, setCycleNoStart] = persisted(
  "paceboard.cycleNoStart",
  SETTING_DEFAULTS.cycleNoStart,
  (v) => v === "exclude" || v === "created",
);
// { [category]: [label full names] }; null means the built-in name heuristics.
const [workMix, setWorkMix] = persisted(
  "paceboard.workMix",
  SETTING_DEFAULTS.workMix,
  (v) =>
    v === null ||
    (typeof v === "object" &&
      MIX_CATEGORIES.every((c) => isStringList(v[c] ?? []))),
);
const [baselineWorkdays, setBaselineWorkdays] = persisted(
  "paceboard.baselineWorkdays",
  SETTING_DEFAULTS.baselineWorkdays,
  (v) => BASELINE_OPTIONS.includes(v),
);
const [dayTimezone, setDayTimezone] = persisted(
  "paceboard.dayTimezone",
  SETTING_DEFAULTS.dayTimezone,
  (v) => v === "local" || v === "UTC",
);
const [workdays, setWorkdays] = persisted(
  "paceboard.workdays",
  SETTING_DEFAULTS.workdays,
  (v) =>
    Array.isArray(v) &&
    v.length > 0 &&
    v.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
);

const isBoolean = (v) => typeof v === "boolean";
const [shipSound, setShipSound] = persisted(
  "paceboard.shipSound",
  SETTING_DEFAULTS.shipSound,
  isBoolean,
);
const [shipSoundCustom, setShipSoundCustom] = persisted(
  "paceboard.shipSoundCustom",
  SETTING_DEFAULTS.shipSoundCustom,
  isBoolean,
);

const [shipLaunch, setShipLaunch] = persisted(
  "paceboard.shipLaunch",
  SETTING_DEFAULTS.shipLaunch,
  isBoolean,
);
const [bugWeather, setBugWeather] = persisted(
  "paceboard.bugWeather",
  SETTING_DEFAULTS.bugWeather,
  isBoolean,
);
const [orbitMode, setOrbitMode] = persisted(
  "paceboard.orbitMode",
  SETTING_DEFAULTS.orbitMode,
  isBoolean,
);

function markSetupComplete() {
  setupComplete.value = true;
  try {
    localStorage.setItem(SETUP_KEY, "1");
  } catch {
    /* ignore */
  }
}

function clearSetupComplete() {
  setupComplete.value = false;
  try {
    localStorage.removeItem(SETUP_KEY);
  } catch {
    /* ignore */
  }
}

export function useSettings() {
  return {
    pollIntervalMs,
    setPollIntervalMs,
    pollOptions: POLL_OPTIONS,
    pollDefault: POLL_DEFAULT,
    selectedMemberIds,
    setSelectedMemberIds,
    bugLabel,
    setBugLabel,
    selectedTeamId,
    setSelectedTeamId,
    setupComplete,
    markSetupComplete,
    clearSetupComplete,
    pipelineStates,
    setPipelineStates,
    shippedStates,
    setShippedStates,
    cycleNoStart,
    setCycleNoStart,
    workMix,
    setWorkMix,
    baselineWorkdays,
    setBaselineWorkdays,
    dayTimezone,
    setDayTimezone,
    workdays,
    setWorkdays,
    shipSound,
    setShipSound,
    shipSoundCustom,
    setShipSoundCustom,
    shipLaunch,
    setShipLaunch,
    bugWeather,
    setBugWeather,
    orbitMode,
    setOrbitMode,
  };
}

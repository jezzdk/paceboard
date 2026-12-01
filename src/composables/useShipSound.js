import shippedUrl from "../assets/shipped.mp3?url";
import { useSettings } from "./useSettings.js";

const { shipSound, shipSoundCustom } = useSettings();

const CUSTOM_SOUND_MAX_SEC = 10;
const STAGGER_MS = 1500;

let audioCtx = null;
const bufferCache = new Map();
const githubLogins = new Map();
const announced = new Set();

function ctx() {
  if (!audioCtx)
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

// Browsers keep audio suspended until the page gets a user gesture, so a
// dashboard left open on a TV needs one click before it can play anything.
function unlock() {
  ctx().resume();
}
window.addEventListener("pointerdown", unlock, { once: true });
window.addEventListener("keydown", unlock, { once: true });

// Failures are cached too, so an assignee without a sounds repo costs one 404.
function loadBuffer(url) {
  if (!bufferCache.has(url)) {
    bufferCache.set(
      url,
      fetch(url).then(async (res) => {
        if (!res.ok) throw new Error(`${url} ${res.status}`);
        return ctx().decodeAudioData(await res.arrayBuffer());
      }),
    );
  }
  return bufferCache.get(url);
}

function playBuffer(buffer, maxDuration) {
  const c = ctx();
  const source = c.createBufferSource();
  source.buffer = buffer;
  source.connect(c.destination);
  source.start(0, 0, maxDuration);
}

// Linear only stores the numeric GitHub id; raw.githubusercontent.com needs the login.
function githubLogin(gitHubUserId) {
  if (!githubLogins.has(gitHubUserId)) {
    githubLogins.set(
      gitHubUserId,
      fetch(`https://api.github.com/user/${gitHubUserId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((user) => user?.login || null)
        .catch(() => null),
    );
  }
  return githubLogins.get(gitHubUserId);
}

async function customSoundUrl(gitHubUserId) {
  if (!shipSoundCustom.value || !gitHubUserId) return null;
  const login = await githubLogin(gitHubUserId);
  return login
    ? `https://raw.githubusercontent.com/${login}/paceboard-sounds/main/shipped.mp3`
    : null;
}

async function playShipped(gitHubUserId) {
  try {
    const customUrl = await customSoundUrl(gitHubUserId);
    if (customUrl) {
      try {
        playBuffer(await loadBuffer(customUrl), CUSTOM_SOUND_MAX_SEC);
        return;
      } catch {
        /* no custom sound for this assignee, fall back to the default */
      }
    }
    playBuffer(await loadBuffer(shippedUrl));
  } catch {
    /* audio not available */
  }
}

function announce(issues) {
  const fresh = issues.filter((i) => !announced.has(i.id));
  for (const i of fresh) announced.add(i.id);
  if (!shipSound.value) return;
  fresh.forEach((issue, n) =>
    setTimeout(() => playShipped(issue.assignee?.gitHubUserId), n * STAGGER_MS),
  );
}

function play(gitHubUserId) {
  unlock();
  playShipped(gitHubUserId);
}

export function useShipSound() {
  return { announce, play };
}

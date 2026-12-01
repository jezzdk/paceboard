import { ref } from "vue";
import {
  fetchTeams,
  fetchTeamConfig,
  fetchTeamMembers,
  fetchWorkspaceMembers,
} from "../lib/linear.js";

export function useTeamCatalog() {
  const teams = ref([]);
  const states = ref([]);
  const labels = ref([]);
  const members = ref([]);
  const loading = ref(false);
  const error = ref("");
  let latest = 0;

  // Switching teams quickly can resolve out of order; only the last request wins.
  async function load(teamId) {
    const request = ++latest;
    loading.value = true;
    error.value = "";
    try {
      const [teamList, config, memberList] = await Promise.all([
        teams.value.length ? teams.value : fetchTeams(),
        fetchTeamConfig(teamId),
        teamId ? fetchTeamMembers(teamId) : fetchWorkspaceMembers(),
      ]);
      if (request !== latest) return;
      teams.value = teamList;
      states.value = config.states;
      labels.value = config.labels;
      members.value = memberList;
    } catch (e) {
      if (request === latest)
        error.value = e.message || "Failed to load team settings from Linear";
    } finally {
      if (request === latest) loading.value = false;
    }
  }

  return { teams, states, labels, members, loading, error, load };
}

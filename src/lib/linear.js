const ENDPOINT = "https://api.linear.app/graphql";
const STORAGE_KEY = "paceboard.linearToken";
const SOURCE_KEY = "paceboard.linearTokenSource";

// OAuth access tokens authenticate as `Bearer <token>`; personal API keys are
// sent verbatim.
function authHeader() {
  const t = localStorage.getItem(STORAGE_KEY);
  if (!t) throw new Error("Not connected to Linear");
  return localStorage.getItem(SOURCE_KEY) === "oauth" ? `Bearer ${t}` : t;
}

export async function linearQuery(query, variables = {}) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authHeader(),
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Linear API ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data;
}

export async function fetchTeams() {
  const data = await linearQuery(`{
    teams(first: 50) {
      nodes { id name key color icon }
    }
  }`);
  return data.teams.nodes;
}

export async function fetchTeamMembers(teamId) {
  const data = await linearQuery(
    `query TeamMembers($id: String!) {
      team(id: $id) {
        members(first: 100) {
          nodes { id name displayName avatarUrl }
        }
      }
    }`,
    { id: teamId },
  );
  return (data.team?.members?.nodes || []).map((u) => ({
    id: u.id,
    name: u.displayName || u.name,
    avatarUrl: u.avatarUrl || null,
  }));
}

export function labelFullName(label) {
  return label.parent?.name
    ? `${label.parent.name} › ${label.name}`
    : label.name;
}

// Without a team, states from every team are merged by name.
export async function fetchTeamConfig(teamId) {
  const data = await linearQuery(
    `query TeamConfig($stateFilter: WorkflowStateFilter, $labelFilter: IssueLabelFilter) {
      workflowStates(first: 250, filter: $stateFilter) {
        nodes { name type color position }
      }
      issueLabels(first: 250, filter: $labelFilter) {
        nodes { name color isGroup parent { name } }
      }
    }`,
    teamId
      ? {
          stateFilter: { team: { id: { eq: teamId } } },
          labelFilter: {
            or: [{ team: { id: { eq: teamId } } }, { team: { null: true } }],
          },
        }
      : {},
  );
  const states = new Map();
  for (const s of [...data.workflowStates.nodes].sort(
    (a, b) => a.position - b.position,
  )) {
    if (!states.has(s.name))
      states.set(s.name, { name: s.name, type: s.type, color: s.color });
  }
  const labels = new Map();
  for (const l of data.issueLabels.nodes) {
    if (l.isGroup) continue;
    const name = labelFullName(l);
    if (!labels.has(name)) labels.set(name, { name, color: l.color });
  }
  return {
    states: [...states.values()],
    labels: [...labels.values()].sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export async function fetchWorkspaceMembers() {
  const data = await linearQuery(`{
    users(filter: { active: { eq: true } }, first: 250) {
      nodes { id name displayName avatarUrl }
    }
  }`);
  return data.users.nodes.map((u) => ({
    id: u.id,
    name: u.displayName || u.name,
    avatarUrl: u.avatarUrl || null,
  }));
}

export const MAX_PAGES = 20;

export async function linearPaginate(query, variables, pickConnection, onPage) {
  const all = [];
  let cursor = null;
  for (let i = 0; i < MAX_PAGES; i++) {
    const data = await linearQuery(query, { ...variables, after: cursor });
    const conn = pickConnection(data);
    all.push(...conn.nodes);
    onPage?.({
      page: i + 1,
      fetched: all.length,
      hasNextPage: conn.pageInfo.hasNextPage,
    });
    if (!conn.pageInfo.hasNextPage) return { nodes: all, truncated: false };
    cursor = conn.pageInfo.endCursor;
  }
  return { nodes: all, truncated: true };
}

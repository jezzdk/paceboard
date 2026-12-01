export const MIX_CATEGORIES = ["Bug", "Feature", "Support", "Chore"];

export const CATEGORY_COLORS = {
  Bug: "#EB5757",
  Feature: "#BB87FC",
  Support: "#F2C94C",
  Chore: "#95A2B3",
  Untyped: "#C9CDD5",
};

const DEFAULT_PATTERNS = {
  Feature: ["feature", "improvement"],
  Support: ["support", "data"],
  Chore: ["chore", "refactor", "spike"],
};

// Matches "Bug" against both a plain "Bug" label and a grouped "Type › Bug".
export function isBugLabel(name, bugLabel) {
  const n = name.toLowerCase();
  const b = bugLabel.toLowerCase();
  return n === b || n.endsWith(` › ${b}`);
}

function defaultCategory(name, bugLabel) {
  if (isBugLabel(name, bugLabel)) return "Bug";
  const n = name.toLowerCase();
  return (
    MIX_CATEGORIES.find((c) =>
      DEFAULT_PATTERNS[c]?.some((p) => n.includes(p)),
    ) ?? null
  );
}

export function defaultMixMapping(labelNames, bugLabel) {
  const mapping = Object.fromEntries(MIX_CATEGORIES.map((c) => [c, []]));
  for (const name of labelNames) {
    const c = defaultCategory(name, bugLabel);
    if (c) mapping[c].push(name);
  }
  return mapping;
}

// An issue with labels in several categories takes the first in MIX_CATEGORIES.
export function categorize(labelNames, mapping, bugLabel) {
  const hits = new Set(
    labelNames.map((n) =>
      mapping
        ? MIX_CATEGORIES.find((c) => mapping[c]?.includes(n))
        : defaultCategory(n, bugLabel),
    ),
  );
  return MIX_CATEGORIES.find((c) => hits.has(c)) ?? "Untyped";
}

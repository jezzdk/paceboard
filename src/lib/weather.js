const CONDITIONS = [
  { max: 0.25, label: "Clear", icon: "☀️" },
  { max: 0.5, label: "Fair", icon: "🌤️" },
  { max: 0.75, label: "Cloudy", icon: "☁️" },
  { max: Infinity, label: "Rain", icon: "🌧️" },
];

// 0 = bugs are being fixed much faster than they arrive, 1 = they're piling
// up. Scaled by volume so a net +3 matters more on a quiet week than a busy one.
function bugStorm(created, fixed) {
  const scale = Math.max(3, (created + fixed) / 4);
  return 0.5 + 0.5 * Math.tanh((created - fixed) / scale);
}

export function weatherFor(created, fixed) {
  const storm = bugStorm(created, fixed);
  return { storm, ...CONDITIONS.find((c) => storm < c.max) };
}

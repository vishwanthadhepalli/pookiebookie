// Usage counts in PostHog. Names and small facts only: never book text, answers, names or emails.
// With no key on the server, nothing here does anything.
let ready = Promise.resolve(null);

export function startTracking(settings) {
  if (!settings) return;
  ready = import("posthog-js").then(({ default: posthog }) => {
    posthog.init(settings.key, {
      api_host: settings.host,
      // No screen recording or click capture: they would pick up book pages and answers.
      autocapture: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      person_profiles: "identified_only",
    });
    return posthog;
  }).catch(() => null); // blocked or offline: the app carries on
}

const tell = (act) => ready.then((posthog) => posthog && act(posthog)).catch(() => {});

export const track = (event, facts) => tell((p) => p.capture(event, facts));
export const identify = (id, facts) => tell((p) => p.identify(id, facts));
export const forget = () => tell((p) => p.reset());

// Which server calls count as something the student did, and what to note about each.
const EVENTS = [
  ["POST", /^\/api\/learnings$/, "learning_created"],
  ["POST", /\/chapters$/, "book_uploaded", (res, query) => ({ language: query.get("language") })],
  ["POST", /\/suggest$/, "part_marked", (res) => ({ suggested: res.tool })],
  ["POST", /\/recall$/, "recall_answered", (res) => ({ done: res.done, have: res.have, total: res.total })],
  ["POST", /^\/api\/teach$/, "teach_back", (res) => ({ stars_score: res.score })],
  ["POST", /^\/api\/ask$/, "doubt_asked", (res) => ({ in_book: res.in_book, saw_picture: res.saw_picture })],
  ["POST", /\/answer$/, "paper_marked"],
  ["POST", /\/done$/, "level_finished"],
];

// The route with ids blanked out, so failures group together.
const route = (path) => path.replace(/(learnings|chapters|lessons)\/[^/]+/g, "$1/*").replace(/\/\d+(?=\/|$)/g, "/*");

export function trackCall(method, url, ok, status, res) {
  const [path, query] = url.split("?");
  if (!ok) return track("request_failed", { route: route(path), status });
  const found = EVENTS.find(([m, pattern]) => m === method && pattern.test(path));
  if (found) track(found[2], found[3]?.(res, new URLSearchParams(query)));
}

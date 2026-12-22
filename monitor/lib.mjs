// The monitor's rules, as pure functions so they're tested offline (node --test).
// Which titles count as deployment work, where a role is, whether it's open to a new
// graduate, and which news stories are about AI agents and deployment.

// ------------------------------------------------------------------ roles

// A title matches the first kind whose pattern it fits. Order matters: "Forward Deployed
// Solutions Engineer" is forward deployed, not solutions.
export const KINDS = [
  ["Forward deployed", /forward[\s-]?deployed|\bfde\b/i],
  ["Deployment", /\bdeployment (strategist|engineer|lead|manager|specialist|consultant|architect)|\b(ai|agent) deployment\b|\bstrategic deployments\b|\bimplementation (engineer|lead|manager|specialist|consultant|strategist|architect)|\b(ai|agent) implementation\b/i],
  ["Solutions", /\bsolutions? (engineer|architect|consultant)|\bfield engineer|\bcustomer engineer|\bapplied ai (architect|engineer|delivery|strategist|consultant|solutions)|\bagent (engineer|architect|designer|product manager|pm)\b|\bai strategist\b/i],
  ["Operations", /\b(ai|agent|agentic) (operations|ops)\b|\bstrategy (&|and) operations\b|\bbusiness operations\b|\bbiz ?ops\b|\bstrategic operations\b|\bfounder'?s? associate\b|\bspecial projects\b|\bstrategic projects\b/i],
];

// Titles that share a word with the work but aren't it. The second list is only for kinds
// other than forward deployed, whose own titles include "Forward Deployed Software Engineer".
const NOT_THE_JOB = /\bintern(ship)?s?\b|\bco-?op\b|\brecruit|\btalent\b|\bsales development\b|\baccount executive\b|\bdata center\b|\bfacilities\b|\bworkplace\b|\bsupply chain\b|\bmanufacturing\b|\bhardware\b/i;
const NOT_THIS_KIND = /\bsoftware engineer|\bresearch|\bmember of technical staff\b|\bpeople\b|\bfinance\b|\bpayroll\b|\btax\b|\bcash\b|\blegal\b|\bprivacy\b|\bpolicy\b|\bsanctions\b|\bprocurement\b|\bsecurity operations\b|\bit operations\b|\b(sales|revenue|marketing|deal|partnerships?|gtm) (strategy (&|and) )?operations\b|\bmarketing\b/i;

export function kindOf(title) {
  if (NOT_THE_JOB.test(title)) return null;
  for (const [kind, pattern] of KINDS) {
    if (!pattern.test(title)) continue;
    return kind !== "Forward deployed" && NOT_THIS_KIND.test(title) ? null : kind;
  }
  return null;
}

const SENIOR = /\bsenior\b|\bsr\.?\b|\bstaff\b|\bprincipal\b|\bdirector\b|\bhead of\b|\bvp\b|\bvice president\b|\bchief\b|\bdistinguished\b|\bmanager\b|\blead\b|\biii\b|\biv\b/i;
const NEW_GRAD_TITLE = /new[ -]?grad|university grad|college grad|recent grad|\bgraduates?\b|early[ -]career|entry[ -]level|campus|class of 20\d\d|rotational/i;
const JUNIOR_TITLE = /\bjunior\b|\bjr\b|\bassociate\b|\bapprentice\b/i;
const NEW_GRAD_TEXT = /(?<!not a )(?<!not an )(?<!mentor )(?<!mentoring )(?<!hire )\b(new[ -]grads?\b|recent (college |university )?grad(uate)?s?\b|entry[ -]level (role|position|candidate|opportunit)|class of 2027|graduat\w+ (in|by|between)\b.{0,30}2027|2027 grad)/i;

const NUMS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const N = "(\\d{1,2}|" + Object.keys(NUMS).join("|") + ")";
const YEARS = new RegExp("(?<![\\d$.,])\\b" + N + "\\s*(?:\\(\\d+\\))?\\s*\\+?\\s*(?:(?:[-\\u2010-\\u2015]|to|or)\\s*" + N + ")?\\s*\\+?\\s*(?:or more\\s*)?(?:years?|yrs?)\\b", "gi");
const NOT_BEFORE = /\b(under|last|past|next|every|first|within|over the|after|in|previous|recent|less than|fewer than|including|founded|combined|only|just)\s+(?:the\s+)?$/i;
const NOT_AFTER = /^\W*(ago|old|since|in a row|from now|vest|cliff|of (age|growth|runway|combined|collective))/i;
const IS_EXPERIENCE = /^.{0,120}\bexperience|^\W*(of|in|as|into|post|professional|relevant|\w+ing)\b/i;
const num = (s) => (s.toLowerCase() in NUMS ? NUMS[s.toLowerCase()] : parseInt(s, 10));

/** The fewest years of experience a posting asks for, or null when it states none. */
export function minYears(text) {
  let low = null;
  for (const m of text.matchAll(YEARS)) {
    const before = text.slice(Math.max(0, m.index - 40), m.index);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 140);
    if (NOT_BEFORE.test(before) || NOT_AFTER.test(after)) continue;
    if (/\b(vest|salary|compensation|per year)/i.test(after.slice(0, 25))) continue;
    if (!IS_EXPERIENCE.test(after) && !/experience\W{0,4}$/i.test(before)) continue;
    const n = /up to\s+$/i.test(before) ? 0 : num(m[1]);
    if (n > 20) continue;
    if (low === null) low = n;   // the first ask is the role's own; later ones are often "nice to have"
  }
  return low;
}

/**
 * Is the role open to someone graduating now? "yes" when the title or text says new grad,
 * or the posting asks for at most one year. "no" when the title is senior or it asks for
 * more. "unstated" when the posting gives nothing to go on.
 */
export function earlyCareer(title, text) {
  if (NEW_GRAD_TITLE.test(title)) return "yes";
  if (SENIOR.test(title)) return "no";
  const years = minYears(text);
  if (years !== null) return years <= 1 ? "yes" : "no";
  if (JUNIOR_TITLE.test(title) || NEW_GRAD_TEXT.test(text)) return "yes";
  return "unstated";
}

// ------------------------------------------------------------------ places

const UPSTATE = /\b(rochester|buffalo|albany|syracuse|rome|utica|ithaca|binghamton|malta|saratoga springs|schenectady|poughkeepsie|plattsburgh|niagara falls)\s*,\s*(new york|ny)\b/gi;
const PLACES = [
  ["New York", /\bnew york\b|\bnyc\b|\bmanhattan\b|\bbrooklyn\b/i],
  ["San Francisco Bay Area", /\bsan francisco\b|\bsf\b|\bbay area\b|\bpalo alto\b|\bmountain view\b|\bsan mateo\b|\bmenlo park\b|\bredwood city\b|\bsunnyvale\b|\bsan jose\b|\bsanta clara\b|\boakland\b|\bberkeley\b|\bfoster city\b|\bsouth san francisco\b|\bburlingame\b/i],
  ["Chicago", /\bchicago\b/i],
];
const US_WORDS = /\bunited states\b|\bu\.?s\.?a?\b|\bnorth america\b|\b(alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming|boston|seattle|austin|denver|los angeles|atlanta|miami|dallas|houston|philadelphia|nashville|phoenix|san diego|detroit|pittsburgh|salt lake city|minneapolis|raleigh|charlotte|ann arbor)\b/i;
const US_STATE = /,\s*(A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])\b/;   // case matters: ", IN" is Indiana, ", in" isn't

/** The places a role is counted under: any of New York, San Francisco Bay Area, Chicago, Remote (US), Elsewhere in the US, Outside the US. */
export function placesOf(locations, { remote = false, country = "" } = {}) {
  const joined = locations.filter(Boolean).join("; ").replace(UPSTATE, "Upstate, NY");   // Rochester, New York isn't New York City
  const found = PLACES.filter(([, p]) => p.test(joined)).map(([name]) => name);
  const inUS = found.length > 0 || US_WORDS.test(joined) || US_STATE.test(joined) || /^(united states|us|usa)$/i.test(country.trim());
  const isRemote = remote || /\bremote\b/i.test(joined);
  const rest = joined.replace(/\bremote\b|\bhybrid\b|[^\w\s.,;/]/gi, " ").replace(/^[\s,;/.]+|[\s,;/.]+$/g, "");
  if (isRemote && (inUS || (!rest && !country))) found.push("Remote (US)");
  if (!found.length) found.push(inUS ? "Elsewhere in the US" : "Outside the US");
  return found;
}

// ------------------------------------------------------------------ news

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#8217": "\u2019", "#8216": "\u2018", "#8220": "\u201c", "#8221": "\u201d", "#8211": "\u2013", "#8212": "\u2014", "#038": "&", "#39": "'" };
export function plain(s) {
  let t = String(s ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  for (let i = 0; i < 2; i++) {
    t = t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e in ENT) return ENT[e];
      if (e[0] === "#") { const c = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(c) ? String.fromCodePoint(c) : m; }
      return m;
    });
  }
  return t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/** Items of an RSS or Atom feed: [{title, url, published (ISO or ""), summary}]. */
export function parseFeed(xml) {
  const items = [];
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) ?? [];
  for (const b of blocks) {
    const tag = (name) => b.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i"))?.[1] ?? "";
    const title = plain(tag("title"));
    let url = plain(tag("link"));
    if (!url) {
      const links = [...b.matchAll(/<link\b([^>]*)\/?>(?:<\/link>)?/gi)].map((m) => m[1]);
      const alt = links.find((a) => /rel=["']alternate["']/.test(a)) ?? links.find((a) => !/rel=/.test(a)) ?? links[0] ?? "";
      url = plain(alt.match(/href=["']([^"']+)["']/)?.[1] ?? "");
    }
    const when = plain(tag("pubDate") || tag("published") || tag("updated") || tag("dc:date"));
    const date = when ? new Date(when) : null;
    const summary = plain(tag("description") || tag("summary") || tag("content:encoded") || tag("content")).slice(0, 400);
    if (title && /^https?:\/\//.test(url)) items.push({ title, url, published: date && !isNaN(date) ? date.toISOString() : "", summary });
  }
  return items;
}

// A story is kept when it's about AI and fits at least one topic. Topics are matched on the
// title and the feed's own summary, never on the article body.
const ABOUT_AI = /\bA\.?I\.?\b|\bartificial intelligence\b|\bLLMs?\b|\bagents?\b|\bagentic\b|\bOpenAI\b|\bAnthropic\b|\bClaude\b|\bGPT\b|\bChatGPT\b|\bGemini\b|\bcopilot\b|\bmodel context protocol\b|\bMCP\b|\bmachine learning\b/;
export const TOPICS = [
  ["Agents", /\bagents?\b|\bagentic\b|\bMCP\b|\bmodel context protocol\b|\bcomputer use\b|\btool use\b|\bcoding assistant|\bcopilot\b/i],
  ["Deployment", /\bforward[\s-]deployed\b|\bdeploy(s|ed|ing|ment|ments)?\b|\broll(s|ed|ing)? out\b|\brollout\b|\bin production\b|\benterprise(s)?\b|\bpilot(s)?\b|\bimplementation\b|\badoption\b|\bcustomers?\b|\bworkflows?\b/i],
  ["Funding", /\braises?\b|\braised\b|\bfunding\b|\bseries [A-H]\b|\bseed round\b|\bvaluation\b|\bvalued at\b|\bacquires?\b|\bacquisition\b|\bacquired\b|\bIPO\b/i],
  ["Evals", /\bevals?\b|\bevaluation(s)?\b|\bbenchmark(s)?\b|\breliab|\bhallucinat|\bguardrails?\b|\bfailure(s)?\b/i],
  ["Jobs", /\bhiring\b|\bjobs?\b|\bworkforce\b|\blayoffs?\b|\bnew grads?\b|\bentry[\s-]level\b|\bengineers?\b(?=.{0,40}\b(role|hire|demand)\b)/i],
];
export function topicsOf(title, summary = "") {
  const text = `${title}. ${summary}`;
  if (!ABOUT_AI.test(text)) return [];
  // The title carries more than the summary: a topic counts when the title has it, or the
  // summary has it and the title is about AI.
  return TOPICS.filter(([, p]) => p.test(title) || (ABOUT_AI.test(title) && p.test(summary))).map(([name]) => name);
}

/** One key per story so the same link from two feeds, or with tracking tags, is one story. */
export function storyKey(url) {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|ref$|source$|guccounter|fbclid|gclid)/i.test(k)) u.searchParams.delete(k);
    return (u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "") + (u.search || "")).toLowerCase();
  } catch { return url; }
}

// ------------------------------------------------------------------ history

/** The calendar date in New York for a moment, as YYYY-MM-DD: one history row per day. */
export function dayOf(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** One row of counts for today's open roles. */
export function countRow(date, roles, boards) {
  const by = (f) => roles.reduce((acc, r) => { for (const k of [].concat(f(r))) acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
  return {
    date: dayOf(date), open: roles.length, companies: new Set(roles.map((r) => r.company)).size,
    earlyCareer: roles.filter((r) => r.early === "yes").length,
    byKind: by((r) => r.kind), byPlace: by((r) => r.places), boardsRead: boards.read, boardsFailed: boards.failed,
  };
}

/** History keeps one row per day: today's row replaces an earlier one from the same day. */
export function withToday(history, row) {
  return [...history.filter((h) => h.date !== row.date), row].sort((a, b) => a.date.localeCompare(b.date));
}

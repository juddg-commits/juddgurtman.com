// The projects shown on Home and Work. Every number here was measured; the case
// study pages say which run or replay it came from.

export type Result = { label: string; value: string };
export type Project = {
  slug?: string;          // has its own case study page at /work/<slug>/
  title: string;
  when: string;
  stack: string;
  summary: string;
  results?: Result[];
  cta?: { label: string; href: string };      // a page on this site to try it
  shots?: { src: string; alt: string }[];     // small screenshots under the summary
  links: { label: string; href: string }[];
};

const repo = "https://github.com/juddg-commits/year-of-ai/tree/main/apps";

export const aiProjects: Project[] = [
  {
    title: "Catering quote tool (prototype)",
    when: "Dec 2026",
    stack: "AI agents · TypeScript · blind tests",
    summary:
      "A joint prototype with a friend, whose side wrote and graded the blind tests. It reads a catering inquiry, prices it from the published menu, checks the business's published rules and drafts a reply for a person to approve. Most early misses were fixed rules overruling a correct AI reading, so now the AI copies out the words it relied on and code checks them. AI agents wrote the code. Every test inquiry was invented, and no restaurant has used it.",
    results: [
      { label: "Messages read right, last blind test (type, plus headcount and date on quote requests; not price or food)", value: "40 / 40" },
      { label: "The two blind tests before it", value: "33 / 36, 38 / 40" },
    ],
    links: [],
  },
  {
    slug: "lead-router",
    title: "Lead router on Palantir Foundry",
    when: "Oct 2026",
    stack: "Ontology · AIP Logic · AIP Evals · Workshop · TypeScript · Claude",
    summary:
      "A lead router for a made-up plumbing and heating shop. A classifier labels each lead by category, urgency and safety hazard, a drafting step writes a reply from the shop's own records, and every draft waits in a queue for a person to approve, edit or reject. The data is fictional, and nothing is sent.",
    results: [
      { label: "False safety openings, runs 1 to 5 → run 6", value: "15 → 0" },
      { label: "Hazards caught in a blind test: AI vs. my rule", value: "12 vs. 6 of 12" },
      { label: "Edits that cut or swapped the safety steps, let through by my first check", value: "64 / 64" },
      { label: "The new check, test cases right", value: "144 / 144" },
      { label: "Calls with every field right, run 3 → run 5", value: "79 → 99 of 168" },
    ],
    links: [],
  },
  {
    slug: "coach",
    title: "Coach",
    when: "Aug to Sept 2026",
    stack: "Python · FastAPI · Claude API · installable web app",
    summary:
      "A full-stack AI fitness app. You talk to it like a trainer and it acts: an agent logs workouts, meals and weigh-ins through 7 tools and writes each day's session from the weights you actually lifted. Under it: a FastAPI backend, a phone app you can install, and a simulator that runs a fake user through ten days to test every change.",
    results: [
      { label: "Tools the agent can call", value: "7" },
      { label: "Offline tests", value: "41" },
      { label: "Scorecard, run 1 → 3 of the last 5 runs", value: "7 → 13 of 13" },
      { label: "Cost of a 10-day test run, run 1 → run 16", value: "$2.07 → $1.35" },
    ],
    shots: [
      { src: "/images/coach-chat.jpg", alt: "Coach tab: the test user reports a workout and the coach logs it with the log_workout tool" },
      { src: "/images/coach-workout.jpg", alt: "Workout tab: today's session, with bench press set at 165 lb because the last logged session was 160" },
      { src: "/images/coach-journey.jpg", alt: "Journey tab: level 4, XP and daily quests computed from the logs" },
    ],
    links: [{ label: "Code", href: `${repo}/health-coach#readme` }],
  },
  {
    slug: "research-agent",
    title: "Research agent",
    when: "Sept 2026",
    stack: "Python · Claude API · web search",
    summary:
      "Ask it a hard question. It splits the question into smaller ones and researches them in parallel. A second model checks each claim against the quote it came from, and the agent writes a short brief that cites its sources.",
    results: [
      { label: "Weakly supported claims, saved replay", value: "66% → 54%" },
      { label: "Sentences with a citation, tuned run", value: "45 / 46" },
      { label: "Invented sources, every saved run", value: "0" },
      { label: "Cost per question, first → tuned run", value: "$1.68 → $1.25" },
    ],
    links: [{ label: "Code", href: `${repo}/research-agent#readme` }],
  },
  {
    slug: "code-fixer",
    title: "Code fixer",
    when: "Oct 2026",
    stack: "Python · Claude API · Docker",
    summary:
      "Point it at a small Python repo whose tests fail. It copies the repo, runs the tests in a locked-down container, lets Claude find and fix the bug with five tools, and checks the result in a fresh container. It never edits your repo: you get a patch to review and a trace of every step.",
    results: [
      { label: "Held-out bugs fixed, run once (Oct 2), re-graded Oct 5", value: "9 / 10" },
      { label: "Cost per fix, held-out run", value: "$0.078" },
      { label: "Time per fix, held-out run", value: "43 s" },
      { label: "Eval cases, each verified before it counts", value: "29" },
    ],
    links: [{ label: "Code", href: `${repo}/code-fixer#readme` }],
  },
  {
    slug: "agent-fleet",
    title: "Agent fleet",
    when: "Sept 2026",
    stack: "Python · MCP · orchestration",
    summary:
      "One orchestrator runs my other agents as tools through an MCP server. Anything that spends money has a cap and waits for a person to approve it, and a stuck job gets shut down so it stops costing money.",
    results: [
      { label: "Agents connected so far", value: "2" },
      { label: "Search cap per question", value: "4 × 3" },
    ],
    links: [{ label: "Code", href: `${repo}/fleet-mcp#readme` }],
  },
  {
    title: "Judd Bot",
    when: "Sept 2026",
    stack: "JavaScript · Cloudflare Workers · Claude API",
    summary:
      "The assistant on this site. Ask it about my work by voice or text: it answers only from a public list of facts and the text of this site's pages, cites a source for every answer, takes you to any page you ask for, and says it doesn't know rather than guess. Code checks every answer before a visitor sees it.",
    results: [
      { label: "Eval questions passed, run of Dec 13", value: "112 / 113" },
      { label: "Questions per visitor per minute", value: "6" },
    ],
    cta: { label: "Try it", href: "/ask/" },
    links: [{ label: "Code", href: "https://github.com/juddg-commits/juddgurtman.com/tree/main/bot" }],
  },
];

// Home shows three projects, each with at most two results in plain words. Work shows every
// project with all its results. The numbers are the same ones the case studies give a run for.
const homeResults: Record<string, Result[]> = {
  "Lead router on Palantir Foundry": [
    { label: "False safety warnings per run", value: "15 → 0" },
    { label: "Hazards caught in a blind test: AI vs. my rule", value: "12 vs. 6 of 12" },
  ],
  "Catering quote tool (prototype)": [
    { label: "Messages read right, last blind test (type, plus headcount and date on quote requests; not price or food)", value: "40 / 40" },
    { label: "The two blind tests before it", value: "33 / 36, 38 / 40" },
  ],
  "Code fixer": [
    { label: "Held-out bugs fixed", value: "9 of 10" },
    { label: "Real GitHub bugs where the fix behaves like the maintainers'", value: "5 of 6" },
  ],
};

export const homeProjects: Project[] = Object.keys(homeResults).map((title) => ({
  ...aiProjects.find((p) => p.title === title)!,
  results: homeResults[title],
}));

// The work with real customers and colleagues comes before the projects on Home.
export const homeExperience: Project[] = [
  {
    title: "Data Analytics Intern, TrueSource",
    when: "Summer 2026",
    stack: "Remote, six weeks",
    summary:
      "After my audit, the analytics team put disclaimers on its live dashboards and flagged one for a rebuild. My first failure-rate estimate looked alarming. I took it to the person who owned the process, learned much of it was routing working as designed, and corrected it.",
    results: [
      { label: "KPIs checked, on 4 dashboards", value: "29" },
      { label: "Mismatches documented", value: "7" },
      { label: "Consolidation recommendations", value: "8" },
    ],
    links: [],
  },
  {
    title: "Founder, Labor for a Neighbor",
    when: "Summer 2024",
    stack: "Aspen",
    summary: "I started and ran my own window washing, yard work and hauling business.",
    results: [
      { label: "Customers in one summer", value: "20 to 40" },
      { label: "Crew", value: "3 to 5" },
    ],
    links: [],
  },
  {
    title: "Valet, now valet lead, Jay's Valet",
    when: "2022 to now",
    stack: "Aspen, part-time",
    summary:
      "I lead shifts at events that need anywhere from 2 or 3 valets to more than 10. In summer 2025 I also ran food at Bosq, a Michelin-starred restaurant.",
    links: [],
  },
];

export const dataProjects: Project[] = [
  {
    title: "Fuel price volatility",
    when: "Apr 2026",
    stack: "Python · pandas · EIA data",
    summary:
      "30+ years of weekly U.S. gasoline and diesel prices (26,000+ observations): how volatile they are, how regional prices drift apart, and which shocks drove the biggest swings. A rolling 12-week window, because shorter windows tracked the seasons and longer ones flattened the 2022 shock.",
    links: [{ label: "Code", href: "https://github.com/juddg-commits/fuel-price-volatility" }],
  },
  {
    title: "Movie ratings",
    when: "Dec 2025",
    stack: "Python · APIs · SQLite",
    summary:
      "A pipeline that pulls film data from the TMDb and OMDb APIs into SQLite, then compares how TMDb and IMDb rate each genre. On the 85 films both had rated, TMDb ran about half a point higher. The gap was widest on horror (1.2 points) and close to zero on drama.",
    links: [{ label: "Code", href: "https://github.com/juddg-commits/movie-ratings-analysis" }],
  },
];

// Newest first. An href starting with "/" is a page on this site; the rest open GitHub.
export const writing = [
  {
    title: "A lead router on Palantir Foundry, and how I tested it",
    kind: "Case study",
    when: "Oct 2026",
    summary: "Six scored runs, four draft prompts, and a blind test where my keyword safety rule caught 6 of 12 hazards, so I made it flag-only.",
    href: "/work/lead-router/",
  },
  {
    title: "A code fixer that has to prove its fix",
    kind: "Write-up",
    when: "Oct 2026",
    summary: "What broke, including a held-out fix that passed every test it had and fixed the wrong place, and a final run that hung for over half an hour.",
    href: "https://github.com/juddg-commits/year-of-ai/blob/main/apps/code-fixer/WRITEUP.md",
  },
  {
    title: "How the code fixer works, and why",
    kind: "Design notes",
    when: "Oct 2026",
    summary: "The pipeline, what each design choice bought on 19 practice cases, every miss traced to its cause, and the patches checked against upstream's fixes.",
    href: "https://github.com/juddg-commits/year-of-ai/blob/main/apps/code-fixer/DESIGN.md",
  },
  {
    title: "A research agent that cites its sources",
    kind: "Write-up",
    when: "Sept 2026",
    summary: "What broke, starting with zero evidence on the first run, and why the fix I planned was aimed at the wrong cause.",
    href: "https://github.com/juddg-commits/year-of-ai/blob/main/apps/research-agent/WRITEUP.md",
  },
  {
    title: "How the research agent works, and why",
    kind: "Design notes",
    when: "Sept 2026",
    summary: "The six-step pipeline, four layers against made-up answers, and a cost ledger that found where the money went.",
    href: "https://github.com/juddg-commits/year-of-ai/blob/main/apps/research-agent/DESIGN.md",
  },
  {
    title: "How the coach works, and how a fake user tests it",
    kind: "Design notes",
    when: "Sept 2026",
    summary: "The agent loop and its guards, what the model sees, the ten-day simulator, and all 16 runs with their scores.",
    href: "https://github.com/juddg-commits/year-of-ai/blob/main/apps/health-coach/DESIGN.md",
  },
  {
    title: "The shipping log",
    kind: "Log",
    when: "Ongoing",
    summary: "One entry per ship: what it does and the honest version of what broke.",
    href: "https://github.com/juddg-commits/year-of-ai/blob/main/curriculum/log.md",
  },
];

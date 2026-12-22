// Offline tests for the monitor's rules.   node --test monitor/lib.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { countRow, dayOf, earlyCareer, kindOf, minYears, parseFeed, placesOf, storyKey, topicsOf, withToday } from "./lib.mjs";

test("titles sort into one kind of deployment work, or none", () => {
  assert.equal(kindOf("Forward Deployed Software Engineer, New Grad - Commercial"), "Forward deployed");
  assert.equal(kindOf("Forward-Deployed Solutions Engineer"), "Forward deployed");
  assert.equal(kindOf("Associate Deployment Strategist, Future Platforms | Housing"), "Deployment");
  assert.equal(kindOf("Implementation Manager"), "Deployment");
  assert.equal(kindOf("Applied AI Architect, Startups"), "Solutions");
  assert.equal(kindOf("Associate Field Engineer"), "Solutions");
  assert.equal(kindOf("Strategy & Operations, Public Benefit"), "Operations");
  assert.equal(kindOf("Founders Associate"), "Operations");
});

test("titles that only share a word with the work are left out", () => {
  for (const title of [
    "Software Engineer, Applied AI - Evals", "Research Engineer, Beneficial Deployments", "Staff+ Software Engineer, Deployment",
    "Sanctions Operations Analyst", "Deal Operations Analyst", "People AI Operations Specialist", "GTM Strategy & Operations, Commercial",
    "Marketing Strategy & Operations", "Forward Deployed Engineer Intern", "Recruiter, Forward Deployed Engineering",
    "Data Center Deployment Engineer", "Account Executive", "Product Designer",
  ]) assert.equal(kindOf(title), null, title);
});

test("the fewest years a posting asks for comes from its first experience ask", () => {
  assert.equal(minYears("You have 0-2 years of experience in a customer-facing role."), 0);
  assert.equal(minYears("3+ years of professional experience. 5 years preferred in consulting."), 3);
  assert.equal(minYears("Two or more years of experience shipping software."), 2);
  assert.equal(minYears("Founded 4 years ago, we raised a Series B. Equity vests over 4 years."), null);
  assert.equal(minYears("We grew 10x in the last 2 years."), null);
});

test("a role is open to a new graduate when the title says so or it asks for a year or less", () => {
  assert.equal(earlyCareer("Forward Deployed Engineer, New Grad 2027", "5+ years of experience mentoring"), "yes");
  assert.equal(earlyCareer("Deployment Strategist", "0 to 1 years of experience in operations."), "yes");
  assert.equal(earlyCareer("Deployment Strategist", "4+ years of experience in consulting."), "no");
  assert.equal(earlyCareer("Senior Solutions Engineer", "No years stated."), "no");
  assert.equal(earlyCareer("Associate Field Engineer", "Help customers ship."), "yes");
  assert.equal(earlyCareer("Associate Solutions Engineer", "3+ years of experience in pre-sales."), "no");
  assert.equal(earlyCareer("Solutions Engineer", "Help customers ship."), "unstated");
});

test("a role counts under each place it lists", () => {
  assert.deepEqual(placesOf(["New York, NY (HQ)", "San Francisco, CA"]), ["New York", "San Francisco Bay Area"]);
  assert.deepEqual(placesOf(["Rochester, NY"]), ["Elsewhere in the US"]);
  assert.deepEqual(placesOf(["Chicago, IL"]), ["Chicago"]);
  assert.deepEqual(placesOf(["Remote - US"]), ["Remote (US)"]);
  assert.deepEqual(placesOf(["United States (Remote)"]), ["Remote (US)"]);
  assert.deepEqual(placesOf(["Remote"], { country: "" }), ["Remote (US)"]);
  assert.deepEqual(placesOf(["Remote (UK)"]), ["Outside the US"]);
  assert.deepEqual(placesOf(["Tysons, Virginia, United States"]), ["Elsewhere in the US"]);
  assert.deepEqual(placesOf(["London, UK"]), ["Outside the US"]);
  assert.deepEqual(placesOf(["Stockholm, in Sweden"]), ["Outside the US"]);   // ", in" isn't Indiana
  assert.deepEqual(placesOf(["Mercor HQ", "San Francisco, California"]), ["San Francisco Bay Area"]);
  assert.deepEqual(placesOf(["New York City Office"], { remote: true }), ["New York", "Remote (US)"]);
});

test("RSS and Atom items come out with a title, a link and a date", () => {
  const rss = `<rss><channel><item><title><![CDATA[Sierra raises $350M &amp; ships agents]]></title><link>https://example.com/a?utm_source=x</link>
    <pubDate>Mon, 21 Dec 2026 15:00:00 GMT</pubDate><description>&lt;p&gt;An AI agent startup.&lt;/p&gt;</description></item></channel></rss>`;
  assert.deepEqual(parseFeed(rss), [{ title: "Sierra raises $350M & ships agents", url: "https://example.com/a?utm_source=x", published: "2026-12-21T15:00:00.000Z", summary: "An AI agent startup." }]);
  const atom = `<feed><entry><title>Agents in production</title><link rel="self" href="https://example.com/self"/><link rel="alternate" href="https://example.com/b"/>
    <updated>2026-12-20T10:00:00Z</updated><summary>What broke.</summary></entry></feed>`;
  assert.deepEqual(parseFeed(atom), [{ title: "Agents in production", url: "https://example.com/b", published: "2026-12-20T10:00:00.000Z", summary: "What broke." }]);
});

test("a story is kept only when it's about AI and fits a topic", () => {
  assert.deepEqual(topicsOf("Sierra raises $350M to put AI agents in every call center"), ["Agents", "Funding"]);
  assert.deepEqual(topicsOf("OpenAI hires forward deployed engineers for enterprise rollouts"), ["Deployment"]);
  assert.deepEqual(topicsOf("Apple raises iPhone prices"), []);
  assert.deepEqual(topicsOf("New AI model writes poetry", "The startup has customers in 12 countries."), ["Deployment"]);
  assert.deepEqual(topicsOf("Quarterly earnings beat", "Mentions an AI agent in passing."), []);   // the title isn't about AI
});

test("the same link with tracking tags is one story", () => {
  assert.equal(storyKey("https://www.example.com/a/?utm_source=rss&id=7"), storyKey("https://example.com/a?id=7"));
});

test("history keeps one row per New York day", () => {
  assert.equal(dayOf(new Date("2026-12-22T03:30:00Z")), "2026-12-21");
  const roles = [
    { company: "A", kind: "Deployment", places: ["New York", "Remote (US)"], early: "yes" },
    { company: "A", kind: "Solutions", places: ["Chicago"], early: "no" },
  ];
  const row = countRow(new Date("2026-12-21T18:00:00Z"), roles, { read: 9, failed: 1 });
  assert.deepEqual(row, { date: "2026-12-21", open: 2, companies: 1, earlyCareer: 1, byKind: { Deployment: 1, Solutions: 1 },
    byPlace: { "New York": 1, "Remote (US)": 1, Chicago: 1 }, boardsRead: 9, boardsFailed: 1 });
  const history = withToday([{ date: "2026-12-20", open: 5 }, { date: "2026-12-21", open: 1 }], row);
  assert.deepEqual(history.map((h) => [h.date, h.open]), [["2026-12-20", 5], ["2026-12-21", 2]]);
});

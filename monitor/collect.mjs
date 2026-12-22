#!/usr/bin/env node
// Reads the job boards in companies.json and the feeds in feeds.json, and writes what it
// found to a folder:   node monitor/collect.mjs --out <folder>
//
//   roles.json    every open role whose title is deployment work (lib.mjs says which)
//   news.json     the last 21 days of stories about AI agents and deployment
//   history.json  one row of counts per day, so the page can draw a trend
//   status.json   when it last ran, and which boards and feeds it could read
//
// It reads the folder's files from the last run first, so a role keeps the day it was first
// seen and a board that fails once doesn't empty the list. No dependencies, Node 22+.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { countRow, dayOf, earlyCareer, kindOf, minYears, parseFeed, placesOf, plain, storyKey, topicsOf, withToday } from "./lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const read = (path, fallback) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; } };
const UA = "Mozilla/5.0 (compatible; deployment-monitor; +https://juddgurtman.com/monitor/)";
const DAY = 86_400_000;

async function get(url, accept, tries = 3) {
  let error;
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: accept }, signal: AbortSignal.timeout(60_000) });
      if (r.ok) return await r.text();
      error = new Error(`HTTP ${r.status}`);
      if (![429, 500, 502, 503, 504].includes(r.status)) break;
    } catch (e) { error = e; }
    if (i < tries) await new Promise((done) => setTimeout(done, 2000 * i));
  }
  throw error;
}
const getJson = async (url) => JSON.parse(await get(url, "application/json"));

/** Run `work` over `items`, a few at a time. */
async function each(items, limit, work) {
  const queue = [...items.entries()];
  await Promise.all(Array.from({ length: limit }, async () => { for (let next; (next = queue.shift()); ) await work(next[1], next[0]); }));
}

// ------------------------------------------------------------------ boards

const BOARDS = {
  async ashby(slug) {
    const data = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
    return data.jobs.filter((j) => j.isListed !== false).map((j) => ({
      id: j.id, title: j.title, url: j.jobUrl, posted: (j.publishedAt ?? "").slice(0, 10),
      locations: [j.location ?? "", ...(j.secondaryLocations ?? []).map((s) => s.location ?? "")],
      country: j.address?.postalAddress?.addressCountry ?? "",
      // "Mercor HQ" names no city, so the posting's address counts toward where it is.
      address: [j.address?.postalAddress?.addressLocality, j.address?.postalAddress?.addressRegion].filter(Boolean).join(", "),
      remote: j.workplaceType === "Remote",   // isRemote is also true for hybrid roles
      employment: j.employmentType ?? "", text: plain(j.descriptionPlain || j.descriptionHtml),
    }));
  },
  async greenhouse(slug) {
    const data = await getJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
    return data.jobs.map((j) => ({
      id: String(j.id), title: j.title, url: j.absolute_url, posted: (j.first_published ?? j.updated_at ?? "").slice(0, 10),
      locations: (j.location?.name ?? "").split(/[;|]/).map((s) => s.trim()), country: "", remote: false,
      employment: "", text: plain(j.content),
    }));
  },
  async lever(slug) {
    const data = await getJson(`https://api.lever.co/v0/postings/${slug}?mode=json`);
    if (!Array.isArray(data)) throw new Error("unexpected Lever response");
    return data.map((j) => ({
      id: j.id, title: j.text, url: j.hostedUrl, posted: j.createdAt ? new Date(j.createdAt).toISOString().slice(0, 10) : "",
      locations: j.categories?.allLocations ?? [j.categories?.location ?? ""], country: j.country ?? "",
      remote: j.workplaceType === "remote", employment: j.categories?.commitment ?? "",
      text: plain(`${j.descriptionPlain ?? ""} ${(j.lists ?? []).map((l) => `${l.text} ${l.content}`).join(" ")}`),
    }));
  },
};

async function readRoles(companies, before, now) {
  const firstSeen = new Map(before.roles.map((r) => [r.id, r.firstSeen]));
  const roles = [], failed = [], openOnBoard = {};
  await each(companies, 6, async ([company, ats, slug]) => {
    let jobs;
    try { jobs = await BOARDS[ats](slug); }
    catch (e) {
      failed.push(company);
      console.error(`  ! ${company}: ${e.message}`);
      // A board that can't be read keeps the roles it had, for up to three days.
      const last = before.status.boards?.lastRead?.[company];
      if (last && now - new Date(last) < 3 * DAY) roles.push(...before.roles.filter((r) => r.company === company));
      return;
    }
    openOnBoard[company] = jobs.length;
    for (const j of jobs) {
      const kind = kindOf(j.title);
      if (!kind) continue;
      if (j.employment && /intern|part|contract|temp/i.test(j.employment)) continue;
      const id = `${ats}:${slug}:${j.id}`;
      const locations = [...new Set(j.locations.map((l) => l.trim()).filter(Boolean))];
      roles.push({
        id, company, title: j.title.trim(), kind, url: j.url,
        location: locations.join("; "), places: placesOf(j.address ? [...locations, j.address] : locations, j),
        early: earlyCareer(j.title, j.text), years: minYears(j.text),
        posted: j.posted, firstSeen: firstSeen.get(id) ?? dayOf(now),
      });
    }
  });
  roles.sort((a, b) => (b.posted || b.firstSeen).localeCompare(a.posted || a.firstSeen) || a.company.localeCompare(b.company) || a.title.localeCompare(b.title));
  const lastRead = { ...(before.status.boards?.lastRead ?? {}) };
  for (const company of Object.keys(openOnBoard)) lastRead[company] = now.toISOString();
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  return { roles, boards: { total: companies.length, read: companies.length - failed.length, failed: failed.sort(), lastRead: sorted(lastRead), openOnBoard: sorted(openOnBoard) } };
}

// ------------------------------------------------------------------ news

async function readNews(feeds, before, now) {
  const known = new Map(before.stories.map((s) => [storyKey(s.url), s]));
  const failed = [];
  const add = (story) => {
    const key = storyKey(story.url);
    const had = known.get(key);
    // The first feed to carry a story names its source; points from Hacker News are kept current.
    known.set(key, had ? { ...had, points: story.points ?? had.points, discussion: story.discussion ?? had.discussion } : { ...story, firstSeen: now.toISOString() });
  };
  await each(feeds, 6, async ([source, url]) => {
    try {
      const xml = await get(url, "application/rss+xml, application/atom+xml, application/xml, text/xml");
      for (const item of parseFeed(xml)) {
        const topics = topicsOf(item.title, item.summary);
        if (!topics.length) continue;
        if (item.published && now - new Date(item.published) > 21 * DAY) continue;
        add({ title: item.title, url: item.url, source, published: item.published, topics, summary: item.summary.slice(0, 280) });
      }
    } catch (e) { failed.push(source); console.error(`  ! ${source}: ${e.message}`); }
  });
  // Hacker News: stories with 100 points or more from the last week that pass the same topic rule.
  try {
    const since = Math.floor((now - 7 * DAY) / 1000);
    for (const query of ["AI agents", "agent", "LLM", "forward deployed", "Claude", "OpenAI"]) {
      const data = await getJson(`https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=40&query=${encodeURIComponent(query)}&numericFilters=points>=100,created_at_i>=${since}`);
      for (const hit of data.hits ?? []) {
        const topics = topicsOf(hit.title ?? "");
        if (!topics.length) continue;
        const discussion = `https://news.ycombinator.com/item?id=${hit.objectID}`;
        add({ title: hit.title, url: hit.url || discussion, source: "Hacker News", published: hit.created_at, topics, summary: "", points: hit.points, discussion });
      }
    }
  } catch (e) { failed.push("Hacker News"); console.error(`  ! Hacker News: ${e.message}`); }
  const stories = [...known.values()]
    .filter((s) => now - new Date(s.published || s.firstSeen) <= 21 * DAY)
    .sort((a, b) => (b.published || b.firstSeen).localeCompare(a.published || a.firstSeen));
  return { stories, feeds: { total: feeds.length + 1, read: feeds.length + 1 - failed.length, failed: failed.sort() } };
}

// ------------------------------------------------------------------ run

const outAt = process.argv.indexOf("--out");
if (outAt < 0 || !process.argv[outAt + 1]) { console.error("usage: node monitor/collect.mjs --out <folder>"); process.exit(2); }
const out = process.argv[outAt + 1];
mkdirSync(out, { recursive: true });
const now = new Date();
const before = {
  roles: read(join(out, "roles.json"), { roles: [] }).roles,
  stories: read(join(out, "news.json"), { stories: [] }).stories,
  history: read(join(out, "history.json"), []),
  status: read(join(out, "status.json"), {}),
};
const companies = read(join(here, "companies.json"), []);
const feeds = read(join(here, "feeds.json"), []);

const { roles, boards } = await readRoles(companies, before, now);
const { stories, feeds: feedState } = await readNews(feeds, before, now);

// A run that reads under half the boards, or no feed at all, is a network problem, not news:
// it leaves the last good files alone and fails loudly.
if (boards.read < companies.length / 2 || feedState.read === 0) {
  console.error(`Read ${boards.read} of ${companies.length} boards and ${feedState.read} of ${feedState.total} feeds. Keeping the last run's files.`);
  process.exit(1);
}

// Opened and closed since the last run, only on boards read both times, added up over the day.
const readNow = new Set(Object.keys(boards.openOnBoard));
const was = new Set(before.roles.map((r) => r.id)), is = new Set(roles.map((r) => r.id));
const firstRun = before.roles.length === 0;
const opened = firstRun ? 0 : roles.filter((r) => !was.has(r.id)).length;
const closed = before.roles.filter((r) => readNow.has(r.company) && !is.has(r.id)).length;
const today = before.history.find((h) => h.date === dayOf(now));
const row = { ...countRow(now, roles, { read: boards.read, failed: boards.failed.length }), opened: (today?.opened ?? 0) + opened, closed: (today?.closed ?? 0) + closed };

const write = (name, data) => writeFileSync(join(out, name), JSON.stringify(data, null, 1) + "\n");
// roles.json and news.json change only when a role or a story does, so the data branch's
// history shows what changed. The time of the run goes in status.json.
write("roles.json", { roles });
write("news.json", { stories });
write("history.json", withToday(before.history, row));
write("status.json", { updated: now.toISOString(), boards, feeds: feedState });
console.log(`${roles.length} roles at ${row.companies} companies (${boards.read}/${boards.total} boards read, ${opened} opened, ${closed} closed) · ${stories.length} stories (${feedState.read}/${feedState.total} feeds read)`);

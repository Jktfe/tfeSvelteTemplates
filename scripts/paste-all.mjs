#!/usr/bin/env bun
// A tool for running this repo, easier to read without type notes.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
/**
 * Paste-test every catalogue entry, one at a time.
 *
 * WHY: scripts/paste-test.mjs proves ONE component works when pasted into a fresh
 * SvelteKit app. This wrapper runs it over the whole catalogue (or a chosen list),
 * remembers what has already passed, and keeps the results in a file that survives
 * a reboot, so a long run can stop and carry on without repeating itself.
 *
 * USAGE (run the whole script inside ONE queue turn, e.g. through `heavy`):
 *   bun scripts/paste-all.mjs                  # every entry not yet passed
 *   bun scripts/paste-all.mjs --limit 15       # at most 15 entries, then stop (run again for the next 15)
 *   bun scripts/paste-all.mjs "Date Picker" Navbar   # just these entries (names may contain spaces)
 *   bun scripts/paste-all.mjs --fresh          # ignore earlier results and test everything again
 *   bun scripts/paste-all.mjs --retry          # only the entries that did not pass last time
 *   bun scripts/paste-all.mjs --results path.json   # keep results somewhere else
 *
 * CHANGED SINCE LAST PASS: every result stores a short fingerprint (a hash) of what was tested: the
 * component file, every file it imports from our own code (followed all the way down), the catalogue
 * snippet and file list, the versions of the npm packages the entry names, and the paste test itself.
 * A pass is only trusted while that fingerprint still matches; change any of it and the entry is
 * tested again. So after each merge just run the script: it finds what changed by itself.
 * (`--list` prints what WOULD run, and why, without running anything.)
 *
 * ORDER: untested and changed entries run first; ones that failed or errored last time go to the back
 * (so a stubborn failure cannot use up every --limit turn). `--retry` runs only those.
 *
 * RESULT KINDS (each entry gets exactly one):
 *   passed         the paste test printed PASTE TEST PASSED
 *   failed         the paste test printed PASTE TEST FAILED, or exited 1
 *   changed-during-test  the component files, its catalogue snippet or a package version changed while its test ran, so the result is not
 *                  trusted and the entry runs again next time
 *   skipped        the entry is a protected page the test deliberately does not run
 *   diagnostic     check/build passed but the page-open step could not run (exit 3)
 *   browser-closed the test browser closed by itself ("Target page, context or browser has
 *                  been closed"). That points at the test tool, not the component: run it again.
 *   error          anything else (setup problem, timeout, no verdict)
 *
 * It never kills processes by name; it only waits for the one it started.
 * Exit code: 1 if any entry FAILED in this run; 2 if none failed but some could not be judged
 * (error, diagnostic, browser-closed); otherwise 0. Option mistakes also exit 2.
 */
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const args = process.argv.slice(2);
const flags = {
  list: false,
  fresh: false,
  retry: false,
  limit: Infinity,
  results: resolve(root, "scripts/.paste-results.json"),
};
const wanted = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--fresh") flags.fresh = true;
  else if (a === "--list") flags.list = true;
  else if (a === "--retry") flags.retry = true;
  else if (a === "--limit") {
    const v = args[++i];
    if (!/^\d+$/.test(v ?? "")) {
      console.error(`--limit needs a whole number of 0 or more, not "${v}"`);
      process.exit(2);
    }
    flags.limit = Number(v);
  } else if (a === "--results") {
    const v = args[++i];
    if (!v || v.startsWith("--")) {
      console.error("--results needs a file path");
      process.exit(2);
    }
    flags.results = resolve(v);
  } else if (a === "--dump-entries") {
    // handled further down (child mode)
  } else if (a.startsWith("--")) {
    console.error(`Unknown option ${a}`);
    process.exit(2);
  } else wanted.push(a);
}

/** Reads the catalogue and returns one record per entry (what the paste test pastes). */
async function buildEntries() {
  const catalogue = await import(resolve(root, "src/lib/componentCatalog.ts"));
  const map = new Map();
  for (const e of catalogue.componentCatalogEntries) {
    const i = e.item;
    map.set(i.name, {
      source: i.source,
      usage: i.usage,
      files: i.files ?? [],
      dependencies: i.dependencies ?? [],
    });
  }
  return map;
}

// Child mode: print the entries as JSON and stop. The main run uses this to read the catalogue
// afresh (a second import in the same process would hand back the copy it already has).
if (args.includes("--dump-entries")) {
  console.log(JSON.stringify([...(await buildEntries())]));
  process.exit(0);
}
const entries = await buildEntries();
const allNames = [...entries.keys()];

/** A file's raw bytes (what gets hashed: text decoding could hide a changed byte), or null. */
const readBytes = (rel) => {
  try {
    const full = resolve(root, rel);
    return existsSync(full) && statSync(full).isFile()
      ? readFileSync(full)
      : null;
  } catch {
    return null;
  }
};
const readIfFile = (rel) => {
  try {
    const full = resolve(root, rel);
    return existsSync(full) && statSync(full).isFile()
      ? readFileSync(full, "utf8")
      : null;
  } catch {
    return null;
  }
};

/** Turn an import specifier into a file under src/lib, or null for packages and anything else. */
function resolveLocal(spec, fromFile) {
  let base;
  if (spec.startsWith("$lib/") || spec.startsWith("#lib/"))
    base = "src/lib/" + spec.slice(5);
  else if (spec.startsWith("./") || spec.startsWith("../"))
    base = resolve(dirname(resolve(root, fromFile)), spec).replace(
      root + "/",
      "",
    );
  else return null;
  for (const tail of [
    "",
    ".ts",
    ".js",
    ".svelte",
    ".svelte.ts",
    "/index.ts",
    "/index.js",
  ]) {
    const rel = base + tail;
    if (readIfFile(rel) !== null) return rel;
  }
  return null;
}

/** The file plus everything it imports from our own code, followed all the way down. */
function localClosure(startFiles) {
  const seen = new Set();
  const queue = [...startFiles];
  while (queue.length) {
    const f = queue.pop();
    if (seen.has(f)) continue;
    const text = readIfFile(f);
    if (text === null) continue;
    seen.add(f);
    const re = /(?:from|import)\s+['"]([^'"]+)['"]/g;
    let m;
    while ((m = re.exec(text))) {
      const dep = resolveLocal(m[1], f);
      if (dep && !seen.has(dep)) queue.push(dep);
    }
  }
  return [...seen].sort();
}

function readPackageVersions({ strict = false } = {}) {
  const text = readIfFile("package.json");
  // At start-up a missing file just means "no versions known"; around a test it means
  // the reread failed, so the result must not be trusted.
  if (text === null && strict) throw new Error("package.json is missing or unreadable");
  const packageJson = JSON.parse(text ?? "{}");
  return { ...packageJson.dependencies, ...packageJson.devDependencies };
}
const packageVersions = readPackageVersions();

/** The catalogue and package.json read again from disk, for the before/after check around a test. */
function freshSources() {
  const r = spawnSync(
    "bun",
    [fileURLToPath(import.meta.url), "--dump-entries"],
    {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  if (r.status !== 0) return null; // cannot re-read: the caller treats that as "changed"
  try {
    return {
      entries: new Map(JSON.parse(r.stdout.trim().split("\n").pop())),
      versions: readPackageVersions({ strict: true }),
    };
  } catch {
    return null;
  }
}

/** A short hash of everything this entry's paste test depends on. */
function fingerprint(name, src = { entries, versions: packageVersions }) {
  const e = src.entries.get(name);
  if (!e) return "gone";
  const h = createHash("sha256");
  h.update(readBytes("scripts/paste-test.mjs") ?? "missing");
  h.update("\0" + e.usage);
  for (const f of localClosure([e.source, ...e.files].filter(Boolean)))
    h.update("\0" + f + "\0").update(readBytes(f) ?? "missing");
  for (const f of e.files.filter((x) => x.startsWith("static/")))
    h.update("\0" + f + "\0").update(readBytes(f) ?? "missing");
  for (const d of [...e.dependencies].sort())
    h.update("\0" + d + "@" + (src.versions[d] ?? "?"));
  return h.digest("hex").slice(0, 12);
}

let results = {};
if (existsSync(flags.results)) {
  try {
    results = JSON.parse(readFileSync(flags.results, "utf8"));
  } catch (err) {
    // Carrying on would overwrite the only record of earlier passes, so stop and say so.
    // (--fresh, on purpose, starts a new record instead.)
    if (flags.fresh) results = {};
    else {
      console.error(
        `Could not read ${flags.results} (${err.message}).\nFix or move it, or pass --fresh to start again on purpose.`,
      );
      process.exit(2);
    }
  }
}

const commit = spawnSync("git", ["rev-parse", "--short", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).stdout.trim();

for (const w of wanted) {
  if (!allNames.includes(w)) {
    console.error(
      `No catalogue entry called "${w}". Names are matched exactly, spaces included.`,
    );
    process.exit(2);
  }
}

const ANSI = new RegExp(String.fromCharCode(27) + "\\[[0-9;]*m", "g");
const stripAnsi = (s) => s.replace(ANSI, "");
const prints = Object.fromEntries(allNames.map((n) => [n, fingerprint(n)]));
// A pass only counts while the component, its imports, snippet and packages are what was tested.
const settled = (name) =>
  ["passed", "skipped"].includes(results[name]?.status) &&
  results[name]?.fingerprint === prints[name];
const why = (name) =>
  !results[name]
    ? "never run"
    : settled(name)
      ? "up to date"
      : ["passed", "skipped"].includes(results[name].status)
        ? "changed since it was tested"
        : `last result: ${results[name].status}`;
let todo = wanted.length ? wanted : allNames;
if (flags.retry)
  todo = todo.filter(
    (n) => results[n] && !["passed", "skipped"].includes(results[n].status),
  );
else if (!flags.fresh && !wanted.length) todo = todo.filter((n) => !settled(n));
// Entries that failed or errored last time go to the back of the queue: a stubborn failure must
// not use up every --limit turn while untested entries wait. Use --retry to focus on them.
if (!wanted.length && !flags.retry) {
  const unsettledBefore = (n) =>
    results[n] && !["passed", "skipped"].includes(results[n].status);
  todo = [
    ...todo.filter((n) => !unsettledBefore(n)),
    ...todo.filter(unsettledBefore),
  ];
}
todo = todo.slice(0, flags.limit);

if (flags.list) {
  for (const n of todo) console.log(`${n}: ${why(n)} [${prints[n]}]`);
  console.log(`${todo.length} would run, ${allNames.length - todo.length} not`);
  process.exit(0);
}

console.log(
  `paste-all on ${commit}: ${todo.length} to test (${allNames.length} entries in total)`,
);

function classify(res, text) {
  if (/Target page, context or browser has been closed/.test(text))
    return "browser-closed";
  if (/PASTE TEST SKIPPED/.test(text)) return "skipped";
  if (/PASTE TEST PASSED/.test(text) && res.status === 0) return "passed";
  if (/PASTE TEST FAILED/.test(text) || res.status === 1) return "failed";
  if (res.status === 3) return "diagnostic";
  return "error";
}

let failedNow = 0;
let incompleteNow = 0;
for (const name of todo) {
  const started = Date.now();
  // The fingerprint is worked out just before and just after the test: if the files changed in
  // between, we cannot say which version the result is about.
  const fresh1 = freshSources();
  const before = fresh1 ? fingerprint(name, fresh1) : "unreadable-before";
  const res = spawnSync("bun", ["scripts/paste-test.mjs", name], {
    cwd: root,
    encoding: "utf8",
    timeout: 900_000,
  });
  const text = stripAnsi(`${res.stdout ?? ""}\n${res.stderr ?? ""}`);
  const fresh2 = freshSources();
  const after = fresh2 ? fingerprint(name, fresh2) : "unreadable-after";
  const changedDuring = before !== after;
  const verdict = classify(res, text);
  const status =
    changedDuring && ["passed", "skipped"].includes(verdict)
      ? "changed-during-test"
      : verdict;
  const warnings = text.match(/check passed \((\d+) warnings?\)/)?.[1];
  results[name] = {
    status,
    fingerprint: before,
    commit,
    at: new Date().toISOString(),
    seconds: Math.round((Date.now() - started) / 1000),
    ...(warnings ? { checkWarnings: Number(warnings) } : {}),
    ...(status === "passed" || status === "skipped"
      ? {}
      : {
          problems: text
            .split("\n")
            .filter((l) => /[✗⚠] |PASTE TEST|closed|No catalogue/.test(l))
            .map((l) => l.trim().slice(0, 160))
            .slice(0, 12),
        }),
  };
  if (status === "failed") failedNow++;
  else if (
    ["error", "diagnostic", "browser-closed", "changed-during-test"].includes(
      status,
    )
  )
    incompleteNow++;
  // Written after every entry, so a stopped run loses nothing.
  // Via a temporary file and a rename, so a crash mid-write cannot leave half a file.
  writeFileSync(
    `${flags.results}.tmp`,
    JSON.stringify(results, null, 2) + "\n",
  );
  renameSync(`${flags.results}.tmp`, flags.results);
  console.log(`${name}: ${status} (${results[name].seconds}s)`);
}

const counts = {};
for (const name of allNames) {
  const r = results[name];
  const s = !r
    ? "not run"
    : ["passed", "skipped"].includes(r.status) && r.fingerprint !== prints[name]
      ? `${r.status} (but changed since)`
      : r.status;
  counts[s] = (counts[s] ?? 0) + 1;
}
console.log("Summary over every entry:", JSON.stringify(counts));
// 1 = a component failed; 2 = nothing failed but some entries could not be judged (errors, closed browsers).
process.exit(failedNow ? 1 : incompleteNow ? 2 : 0);

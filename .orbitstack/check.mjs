#!/usr/bin/env node
/**
 * Runs the checks listed in .orbitstack/quality.json and writes a report.
 * The same file runs on this PC and in GitHub Actions. Node built-ins only.
 *
 *   node .orbitstack/check.mjs [--only name,name]
 *
 * Phases run in order; steps inside a phase run at the same time. A failing
 * phase stops the later ones. Every step has a timeout and so does the run.
 */
import { spawn, spawnSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const reports = join(here, "reports");
const config = JSON.parse(readFileSync(join(here, "quality.json"), "utf8"));
const limits = { stepTimeoutSec: 300, totalTimeoutSec: 900, ...config.limits };
const only = process.argv.includes("--only")
  ? process.argv[process.argv.indexOf("--only") + 1].split(",")
  : null;
const deadline = Date.now() + limits.totalTimeoutSec * 1000;

const clean = (text) =>
  String(text ?? "")
    .replace(/\u001b\[[0-9;?]*[A-Za-z]/g, "")
    .replace(
      /\b(?:sk|rk|pk|whsec|gh[pousr]|github_pat|sbp|sb_secret|osk|xox[abprs])[-_][A-Za-z0-9_-]{12,}/g,
      "[REDACTED]",
    )
    .replace(/\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]+/g, "[REDACTED]")
    .replace(/(:\/\/[^:\s/@]+):[^@\s]+@/g, "$1:[REDACTED]@");

/** Tests get a normal environment minus anything that looks like a credential. */
function testEnv() {
  const env = {};
  for (const [key, value] of Object.entries(process.env))
    if (!/(TOKEN|SECRET|PASSWORD|PASSWD|API_?KEY|SERVICE_ROLE|CREDENTIAL)/i.test(key))
      env[key] = value;
  return { ...env, ORBIT_CHECK: "1", FORCE_COLOR: "0", NEXT_TELEMETRY_DISABLED: "1" };
}

function stop(child) {
  if (process.platform === "win32")
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true });
  else
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // already gone
    }
}

function run(step) {
  const started = Date.now();
  const budget = Math.min((step.timeoutSec ?? limits.stepTimeoutSec) * 1000, deadline - started);
  if (budget <= 0)
    return Promise.resolve({
      ...step,
      status: "skipped",
      seconds: 0,
      output: "Run time budget used up.",
    });
  return new Promise((done) => {
    let output = "";
    let timedOut = false;
    const child = spawn(step.run, {
      cwd: root,
      shell: true,
      env: testEnv(),
      windowsHide: true,
      detached: process.platform !== "win32",
    });
    const collect = (chunk) => (output = (output + chunk).slice(-60000));
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    const timer = setTimeout(() => {
      timedOut = true;
      stop(child);
    }, budget);
    child.on("error", (error) => collect(error.message));
    child.on("close", (code) => {
      clearTimeout(timer);
      done({
        ...step,
        status: timedOut ? "timeout" : code === 0 ? "passed" : "failed",
        seconds: Math.round((Date.now() - started) / 1000),
        output: clean(output),
      });
    });
  });
}

/** Failing tests from Playwright's JSON report, with their evidence. */
function playwrightFailures() {
  const file = join(reports, "playwright.json");
  if (!existsSync(file)) return { failures: [], counts: null };
  const data = JSON.parse(readFileSync(file, "utf8"));
  const failures = [];
  const walk = (suite, titles) => {
    for (const spec of suite.specs ?? [])
      for (const test of spec.tests ?? []) {
        if (test.status !== "unexpected") continue;
        const result = test.results?.at(-1) ?? {};
        const errors = result.errors?.length ? result.errors : [result.error ?? {}];
        const at = errors.find((entry) => entry.location)?.location;
        const evidence = (name) =>
          result.attachments?.find((entry) => entry.name === name && entry.path)?.path;
        failures.push({
          title: [...titles, spec.title].filter(Boolean).join(" > "),
          project: test.projectName,
          where: `${relative(root, resolve(data.config?.rootDir ?? root, at?.file ?? spec.file)).replace(/\\/g, "/")}:${at?.line ?? spec.line}`,
          error: clean(errors.map((entry) => entry.message ?? "").join("\n"))
            .split("\n")
            .slice(0, 20)
            .join("\n"),
          screenshot: evidence("screenshot"),
          trace: evidence("trace"),
        });
      }
    for (const child of suite.suites ?? []) walk(child, [...titles, child.title]);
  };
  for (const suite of data.suites ?? []) walk(suite, []);
  return { failures, counts: data.stats };
}

/** The errors with the file they belong to, not the last page of warnings. */
function excerpt(output) {
  const all = output.trim().split(/\r?\n/);
  if (all.length <= 40) return all.join("\n");
  const picked = [];
  let file = "";
  for (const line of all) {
    if (/^\S.*\.\w{1,5}$/.test(line)) file = line;
    if (
      !/\berror\b/i.test(line) ||
      /\b0 errors\b/i.test(line) ||
      /^\s*\d+:\d+\s+warning\b/.test(line)
    )
      continue;
    if (file) picked.push(file);
    file = "";
    picked.push(line.replace(/ {3,}/g, "  "));
    if (picked.length >= 30) break;
  }
  return [...picked, "...", ...all.slice(picked.length ? -8 : -40)].join("\n");
}

const short = (path) => (path ? relative(root, path).replace(/\\/g, "/") : null);

const phases = config.phases
  .map((phase) => phase.filter((step) => !only || only.includes(step.name)))
  .filter((phase) => phase.length);
rmSync(reports, { recursive: true, force: true });
mkdirSync(reports, { recursive: true });

const results = [];
let failed = false;
for (const phase of phases) {
  if (failed) {
    results.push(...phase.map((step) => ({ ...step, status: "skipped", seconds: 0, output: "" })));
    continue;
  }
  const done = await Promise.all(phase.map(run));
  results.push(...done);
  failed = done.some((step) => step.status !== "passed");
}
if (results.length === 0) failed = true; // checking nothing is not a pass

const { failures, counts } = playwrightFailures();
const lines = [
  `# Checks ${failed ? "FAILED" : "passed"}: ${config.project ?? ""}`,
  "",
  "| Step | Result | Seconds |",
  "| --- | --- | --- |",
];
for (const step of results) lines.push(`| ${step.name} | ${step.status} | ${step.seconds} |`);
if (counts)
  lines.push(
    "",
    `Browser tests: ${counts.expected} passed, ${counts.unexpected} failed, ${counts.flaky} flaky, ${counts.skipped} skipped.`,
  );
for (const step of results.filter((entry) => ["failed", "timeout"].includes(entry.status))) {
  lines.push("", `## ${step.name} ${step.status}`, "", `Reproduce: \`${step.run}\``);
  if (step.browser && failures.length) {
    for (const failure of failures.slice(0, 5)) {
      lines.push(
        "",
        `### ${failure.title} (${failure.project})`,
        "",
        `- Where: \`${failure.where}\``,
      );
      if (failure.screenshot) lines.push(`- Screenshot: \`${short(failure.screenshot)}\``);
      if (failure.trace)
        lines.push(`- Trace: \`npx playwright show-trace ${short(failure.trace)}\``);
      lines.push("", "```", failure.error, "```");
    }
    if (failures.length > 5) lines.push("", `...and ${failures.length - 5} more failing tests.`);
  } else lines.push("", "```", excerpt(step.output), "```");
}
const report = `${lines.join("\n")}\n`;
writeFileSync(join(reports, "report.md"), report);
writeFileSync(
  join(reports, "summary.json"),
  JSON.stringify(
    {
      ok: !failed,
      partial: Boolean(only),
      at: new Date().toISOString(),
      steps: results.map(({ name, status, seconds }) => ({ name, status, seconds })),
      browser: counts && {
        passed: counts.expected,
        failed: counts.unexpected,
        flaky: counts.flaky,
      },
    },
    null,
    2,
  ),
);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
console.log(report);
process.exit(failed ? 1 : 0);

#!/usr/bin/env node
// SlopSpotter CLI. Flags AI-writing tells in text files or stdin.
// Shares detector.js with the web tool, so they never drift.
// Usage:
//   slopspotter file.md [more...]      check files
//   cat draft.txt | slopspotter        check stdin
//   slopspotter --any file.md          exit nonzero on ANY finding (default: only strong tells)
//   slopspotter --quiet file.md        print nothing when clean
// Exit code: nonzero when failing findings exist (useful as a pre-commit / dogfood gate).
"use strict";
const fs = require("fs");
const { detectTells } = require("./detector.js");

const args = process.argv.slice(2);
const opt = { any: false, quiet: false, files: [] };
for (const a of args) {
  if (a === "--any") opt.any = true;
  else if (a === "--quiet" || a === "-q") opt.quiet = true;
  else if (a === "-h" || a === "--help") { help(); process.exit(0); }
  else opt.files.push(a);
}
function help() {
  console.log("slopspotter [--any] [--quiet] [file...]   (reads stdin if no files)");
}

const C = process.stdout.isTTY
  ? { dim: "\x1b[2m", red: "\x1b[31m", yel: "\x1b[33m", grn: "\x1b[32m", b: "\x1b[1m", x: "\x1b[0m" }
  : { dim: "", red: "", yel: "", grn: "", b: "", x: "" };
const sevColor = { tell: C.red, soft: C.yel, maybe: C.dim };

function lineCol(text, idx) {
  let line = 1, last = 0;
  for (let i = 0; i < idx; i++) if (text[i] === "\n") { line++; last = i + 1; }
  return { line, col: idx - last + 1 };
}

function checkOne(name, text) {
  const findings = detectTells(text);
  const failing = findings.filter((f) => (opt.any ? true : f.severity === "tell"));
  if (findings.length === 0) {
    if (!opt.quiet) console.log(`${C.grn}clean${C.x}  ${name}`);
    return 0;
  }
  console.log(`${C.b}${name}${C.x}  ${findings.length} finding${findings.length > 1 ? "s" : ""}`);
  for (const f of findings) {
    const { line, col } = lineCol(text, f.start);
    const snip = f.match.replace(/\s+/g, " ").trim();
    console.log(`  ${sevColor[f.severity]}${f.severity.padEnd(5)}${C.x} ${C.dim}${line}:${col}${C.x} ${f.label}  ${C.dim}"${snip.length > 60 ? snip.slice(0, 60) + "…" : snip}"${C.x}`);
    console.log(`        ${C.dim}→ ${f.suggestion}${C.x}`);
  }
  return failing.length ? 1 : 0;
}

function run(inputs) {
  let bad = 0;
  for (const [name, text] of inputs) bad += checkOne(name, text);
  process.exit(bad ? 1 : 0);
}

if (opt.files.length) {
  const inputs = [];
  for (const f of opt.files) {
    try { inputs.push([f, fs.readFileSync(f, "utf8")]); }
    catch (e) { console.error(`cannot read ${f}: ${e.message}`); process.exit(2); }
  }
  run(inputs);
} else {
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (d) => (buf += d));
  process.stdin.on("end", () => run([["(stdin)", buf]]));
}

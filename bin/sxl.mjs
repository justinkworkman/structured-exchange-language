#!/usr/bin/env node
import { readFileSync, openSync, closeSync, readSync } from "node:fs";
import { TextDecoder } from "node:util";
import { parse, stringify, toJSON, defaultLimits, ResourceLimitError } from "../dist/index.js";

const help = `Usage: sxl <command> [file|-] [options]

Commands:
  validate    Validate SXL syntax (silent on success)
  format      Normalize SXL to compact output
  from-json   Convert JSON to SXL
  to-json     Convert SXL to JSON

Options:
  --no-tables  Disable tables (format, from-json)
  --pretty     Indent JSON output (to-json)
  --native-as-string  Explicit lossy native payload projection (to-json)
  --help       Show help
  --version    Show package version
  --           End options (for filenames starting with -)

Input defaults to stdin; output goes to stdout.
Exit codes: 0 success, 1 invalid data or I/O error, 2 usage error.
`;

function usage(message) {
  process.stderr.write("sxl: " + message + "\nSee sxl --help.\n");
  return 2;
}
function diagnostic(error, source, input) {
  const message = String(error.message ?? error);
  const match = / at offset (\d+)$/.exec(message);
  if (match && input !== undefined) {
    const offset = Math.min(Number(match[1]), input.length);
    const before = input.slice(0, offset);
    const line = before.split("\n").length;
    const column = offset - before.lastIndexOf("\n");
    return source + ":" + line + ":" + column + ": " + message;
  }
  return source + ": " + message;
}
function boundedRead(file) {
  const stdin = file === undefined || file === "-";
  const fd = stdin ? 0 : openSync(file,"r");
  const chunks = [];
  const scratch = Buffer.allocUnsafe(65536);
  let total = 0;
  try {
    while (true) {
      const n = readSync(fd,scratch,0,Math.min(scratch.length,defaultLimits.maxInputBytes-total+1),null);
      if (!n) break;
      total += n;
      if (total > defaultLimits.maxInputBytes) throw new ResourceLimitError("maxInputBytes");
      chunks.push(Buffer.from(scratch.subarray(0,n)));
    }
    return Buffer.concat(chunks,total);
  } finally { if (!stdin) closeSync(fd); }
}
function main(args) {
  if (args.length === 1 && args[0] === "--help") {
    process.stdout.write(help); return 0;
  }
  if (args.length === 1 && args[0] === "--version") {
    process.stdout.write(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version + "\n"); return 0;
  }
  const command = args.shift();
  if (!["validate","format","from-json","to-json"].includes(command)) return usage("Expected a valid command");
  let file, tables = true, pretty = false, native = "reject", options = true;
  for (const arg of args) {
    if (options && arg === "--") { options = false; continue; }
    if (options && arg === "--help") { process.stdout.write(help); return 0; }
    if (options && arg === "--no-tables" && ["format","from-json"].includes(command)) { tables = false; continue; }
    if (options && arg === "--native-as-string" && command === "to-json") { native = "string"; continue; }
    if (options && arg === "--pretty" && command === "to-json") { pretty = true; continue; }
    if (options && arg.startsWith("-") && arg !== "-") return usage("Unknown or inapplicable option: " + arg);
    if (file !== undefined) return usage("Expected at most one input file");
    file = arg;
  }
  const source = file === undefined || file === "-" ? "<stdin>" : file;
  let input;
  try {
    input = new TextDecoder("utf-8", {fatal:true, ignoreBOM:true}).decode(boundedRead(file));
    if (input.startsWith("\uFEFF")) input = input.slice(1);
    let output;
    if (command === "to-json") {
      output = toJSON(input, {native});
      if (pretty) output = JSON.stringify(JSON.parse(output), null, 2);
    } else {
      const value = command === "from-json" ? JSON.parse(input) : parse(input);
      if (command === "validate") return 0;
      output = stringify(value, tables);
    }
    if (Buffer.byteLength(output) > defaultLimits.maxOutputBytes) throw new ResourceLimitError("maxOutputBytes");
    process.stdout.write(output + "\n");
    return 0;
  } catch (error) {
    process.stderr.write(diagnostic(error, source, input).replace(/[\x00-\x1f\x7f-\x9f]/g, c => JSON.stringify(c).slice(1,-1)) + "\n");
    return 1;
  }
}
process.stdout.on("error", error => {
  if (error.code === "EPIPE") process.exitCode = 1;
  else { process.stderr.write("sxl: output error\n"); process.exitCode = 1; }
});
process.exitCode = main(process.argv.slice(2));

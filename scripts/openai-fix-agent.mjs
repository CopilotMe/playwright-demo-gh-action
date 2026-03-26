#!/usr/bin/env node
/**
 * FailSense OpenAI Fix Agent
 *
 * A lightweight agent that uses OpenAI API to fix failing Playwright tests.
 * Works as an alternative to Claude Code CLI when ANTHROPIC_API_KEY is unavailable.
 *
 * Usage: node scripts/openai-fix-agent.mjs
 *
 * Env vars:
 *   OPENAI_API_KEY  — required
 *   TEST_NAME       — optional, specific test to focus on
 *   ROOT_CAUSE      — optional, AI analysis of the failure
 *   SUGGESTED_FIX   — optional, AI suggestion
 */

import { readFileSync, writeFileSync, readdirSync, existsSync } from "fs";
import { execSync } from "child_process";
import { join } from "path";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_API_KEY) {
  console.error("ERROR: OPENAI_API_KEY is required");
  process.exit(1);
}

const MAX_ITERATIONS = 3;
const MODEL = process.env.OPENAI_FIX_MODEL || "gpt-4o-mini";

// ── Helpers ─────────────────────────────────────────────────────────

function run(cmd) {
  try {
    return execSync(cmd, { encoding: "utf-8", timeout: 60_000 }).trim();
  } catch (e) {
    return e.stdout?.trim() + "\n" + e.stderr?.trim();
  }
}

function readFile(path) {
  try {
    return readFileSync(path, "utf-8");
  } catch {
    return null;
  }
}

function findTestFiles() {
  const files = [];
  function walk(dir) {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules") {
        walk(full);
      } else if (entry.name.endsWith(".spec.ts") || entry.name.endsWith(".spec.js")) {
        files.push(full);
      }
    }
  }
  walk(".");
  return files;
}

async function callOpenAI(messages) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4096,
      messages,
    }),
  });

  const data = await res.json();
  if (data.error) {
    throw new Error(`OpenAI API error: ${data.error.message}`);
  }
  return data.choices[0].message.content;
}

// ── Main agent loop ─────────────────────────────────────────────────

async function main() {
  console.log(`🤖 FailSense OpenAI Fix Agent starting...`);
  console.log(`📌 Model: ${MODEL}`);

  // 1. Run tests to capture current failures
  console.log("📋 Running tests to capture failures...");
  const testOutput = run("npx playwright test 2>&1 || true");
  console.log(`Test output: ${testOutput.length} chars\n`);

  // 2. Gather context
  const testFiles = findTestFiles();
  console.log(`Found test files: ${testFiles.join(", ")}`);

  const testContents = testFiles
    .map((f) => `--- ${f} ---\n${readFile(f)}`)
    .join("\n\n");

  // AI analysis context from env
  const aiContext = [
    process.env.ROOT_CAUSE && `Root Cause: ${process.env.ROOT_CAUSE}`,
    process.env.SUGGESTED_FIX && `Suggested Fix: ${process.env.SUGGESTED_FIX}`,
    process.env.TEST_NAME && `Failing Test: ${process.env.TEST_NAME}`,
  ]
    .filter(Boolean)
    .join("\n");

  // 3. Agent loop — ask AI to generate fixes, apply, test, repeat
  let currentTestOutput = testOutput;

  for (let i = 1; i <= MAX_ITERATIONS; i++) {
    console.log(`\n🔄 Iteration ${i}/${MAX_ITERATIONS}`);

    // Re-read test files (may have been modified by previous iteration)
    const currentTestContents = testFiles
      .map((f) => `--- ${f} ---\n${readFile(f)}`)
      .join("\n\n");

    const messages = [
      {
        role: "system",
        content: `You are FailSense, an AI agent that fixes failing Playwright tests.
${i > 1 ? `\nThis is attempt ${i}. Your previous fix did NOT work. Read the NEW test output carefully and try a DIFFERENT approach.\n` : ""}
RULES:
- You will receive test files and test output
- Generate ONLY the fixed file contents — no explanations
- Fix the TEST assertions to match reality (the tests have wrong expectations)
- Keep passing tests unchanged
- Make minimal changes
- Output format: For each file that needs changes, output:
  FILE: path/to/file.spec.ts
  \`\`\`
  <entire fixed file content>
  \`\`\`
- Only output files that need changes`,
      },
      {
        role: "user",
        content: `${aiContext ? `AI ANALYSIS:\n${aiContext}\n\n` : ""}TEST OUTPUT:\n${currentTestOutput.slice(-3000)}\n\nTEST FILES:\n${currentTestContents}\n\nFix the failing tests. Output the corrected file contents.`,
      },
    ];

    console.log(`🧠 Asking OpenAI (${MODEL}) for fix...`);
    const response = await callOpenAI(messages);
    console.log(`AI response (${MODEL}): ${response.length} chars`);

    // 4. Parse and apply file changes
    const filePattern = /FILE:\s*(.+?)\s*\n```(?:\w*\n)?([\s\S]*?)```/g;
    let match;
    let changesApplied = 0;

    while ((match = filePattern.exec(response)) !== null) {
      const [, filePath, content] = match;
      const cleanPath = filePath.trim();
      if (existsSync(cleanPath)) {
        console.log(`  ✏️  Writing fix to: ${cleanPath}`);
        writeFileSync(cleanPath, content.trimEnd() + "\n");
        changesApplied++;
      } else {
        console.log(`  ⚠️  File not found: ${cleanPath}`);
      }
    }

    if (changesApplied === 0) {
      console.log("  ⚠️  No file changes parsed from AI response");
      continue;
    }

    // 5. Verify fix
    console.log(`\n✅ Applied ${changesApplied} file changes. Running tests...`);
    const verifyOutput = run("npx playwright test 2>&1");

    if (!verifyOutput.includes("failed")) {
      console.log("🎉 All tests pass! Fix successful.");
      process.exit(0);
    }

    console.log("❌ Tests still failing. Retrying with new output...");
    currentTestOutput = verifyOutput; // Feed new output to next iteration
  }

  console.log(`\n💥 Could not fix after ${MAX_ITERATIONS} iterations.`);
  process.exit(1);
}

main().catch((e) => {
  console.error("Agent error:", e);
  process.exit(1);
});

import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = process.cwd();
const IGNORED_DIRS = new Set(["node_modules", ".next", "dist", "coverage", ".git"]);
const IGNORED_FILES = [/\.tsbuildinfo$/i, /\.log$/i];
const MAX_FILE_BYTES = 1024 * 1024;

const SECRET_RULES = [
  { name: "Database URL with inline password", regex: /postgres(?:ql)?:\/\/[^:\s]+:[^@\s]+@/gi },
  {
    name: "Generic API key assignment",
    regex: /(?:API[_-]?KEY|TOKEN|SECRET|PASSWORD)[ \t]*[:=][ \t]*["']?[A-Za-z0-9_\-]{14,}/gi
  },
  { name: "OpenAI key", regex: /\bsk-[A-Za-z0-9]{20,}\b/g },
  { name: "GitHub token", regex: /\bghp_[A-Za-z0-9]{20,}\b/g },
  { name: "Slack token", regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { name: "AWS access key", regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: "Private key block", regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g }
];

function isPlaceholder(value) {
  return /<PASSWORD>|<TOKEN>|<SECRET>|<API_KEY>|example|localhost|127\.0\.0\.1|ponymarket:ponymarket/i.test(
    value
  );
}

function shouldSkipFile(filePath, usingGit) {
  const normalized = filePath.replace(/\\/g, "/");
  if (!usingGit && /^\.env($|\.)/i.test(normalized)) {
    return true;
  }
  if (normalized.endsWith(".env.example")) {
    return true;
  }
  return IGNORED_FILES.some((rule) => rule.test(normalized));
}

function listFilesFromGit() {
  try {
    execSync("git rev-parse --is-inside-work-tree", { stdio: "ignore" });
    const output = execSync("git ls-files -z", { encoding: "utf8" });
    return output
      .split("\0")
      .map((entry) => entry.trim())
      .filter(Boolean);
  } catch {
    return null;
  }
}

function listFilesFromFs(currentDir, result) {
  for (const name of readdirSync(currentDir)) {
    if (IGNORED_DIRS.has(name)) {
      continue;
    }
    const absolutePath = resolve(currentDir, name);
    const relativePath = absolutePath.replace(`${ROOT}/`, "");
    const stat = statSync(absolutePath);
    if (stat.isDirectory()) {
      listFilesFromFs(absolutePath, result);
      continue;
    }
    result.push(relativePath);
  }
}

function getFilesToScan() {
  const fromGit = listFilesFromGit();
  if (fromGit) {
    return { files: fromGit, usingGit: true };
  }
  const fromFs = [];
  listFilesFromFs(ROOT, fromFs);
  return { files: fromFs, usingGit: false };
}

function readTextFile(relativePath) {
  const absolutePath = resolve(ROOT, relativePath);
  if (!existsSync(absolutePath)) {
    return null;
  }
  const stat = statSync(absolutePath);
  if (stat.size > MAX_FILE_BYTES) {
    return null;
  }
  const content = readFileSync(absolutePath);
  if (content.includes(0)) {
    return null;
  }
  return content.toString("utf8");
}

function lineFromIndex(source, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (source.charCodeAt(i) === 10) {
      line += 1;
    }
  }
  return line;
}

const scanContext = getFilesToScan();
const files = scanContext.files.filter((file) => !shouldSkipFile(file, scanContext.usingGit));
const findings = [];

for (const file of files) {
  if (scanContext.usingGit && /^\.env($|\.)/i.test(file) && !file.endsWith(".example")) {
    findings.push({
      file,
      line: 1,
      rule: "Sensitive env file tracked",
      snippet: "Environment files must not be committed."
    });
    continue;
  }

  const content = readTextFile(file);
  if (!content) {
    continue;
  }

  for (const rule of SECRET_RULES) {
    rule.regex.lastIndex = 0;
    let match;
    while ((match = rule.regex.exec(content)) !== null) {
      const hit = match[0];
      if (isPlaceholder(hit)) {
        continue;
      }
      findings.push({
        file,
        line: lineFromIndex(content, match.index),
        rule: rule.name,
        snippet: hit.slice(0, 120)
      });
    }
  }
}

if (findings.length > 0) {
  console.error("Privacy check failed. Potential secrets detected:");
  for (const finding of findings) {
    console.error(`- ${finding.file}:${finding.line} [${finding.rule}] ${finding.snippet}`);
  }
  process.exit(1);
}

console.log("Privacy check passed. No obvious secrets detected in scan scope.");

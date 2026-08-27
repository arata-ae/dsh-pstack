const { readFile, readdir } = require("node:fs/promises");
const { join, dirname } = require("node:path");
const { parse } = require("yaml");

const name = "dsh-pstack";
const inject = ["skills"];
const SKILLS_DIRECTORY = join(__dirname, "skills");

function isRecord(v) { return typeof v === "object" && v !== null && !Array.isArray(v); }

function frontmatterBoolean(data, key) {
  if (!Object.hasOwn(data, key)) return undefined;
  const v = data[key];
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1") return true;
  if (v === 0 || v === "0") return false;
  if (typeof v === "string") {
    const n = v.toLowerCase();
    if (["true","yes","on"].includes(n)) return true;
    if (["false","no","off"].includes(n)) return false;
  }
  throw new TypeError(`frontmatter "${key}" must be boolean`);
}

function parseSkillFrontmatter(raw) {
  const firstLineEnd = raw.indexOf("\n");
  if (firstLineEnd < 0 || raw.slice(0, firstLineEnd).replace(/\r$/, "") !== "---") return undefined;
  let lineStart = firstLineEnd + 1;
  let closing;
  while (lineStart <= raw.length) {
    const lineEnd = raw.indexOf("\n", lineStart);
    const end = lineEnd < 0 ? raw.length : lineEnd;
    if (raw.slice(lineStart, end).replace(/\r$/, "") === "---") {
      closing = { start: lineStart, bodyStart: lineEnd < 0 ? raw.length : lineEnd + 1 };
      break;
    }
    if (lineEnd < 0) return undefined;
    lineStart = lineEnd + 1;
  }
  if (closing === undefined) return undefined;
  const data = parse(raw.slice(firstLineEnd + 1, closing.start));
  if (!isRecord(data) || typeof data.name !== "string" || !data.name.length || typeof data.description !== "string" || !data.description.length) return undefined;
  if (Object.hasOwn(data, "disableModelInvocation") || Object.hasOwn(data, "modelInvocable") || Object.hasOwn(data, "userInvocable")) throw new TypeError("unsupported legacy frontmatter");
  const metadata = isRecord(data.metadata) ? data.metadata : undefined;
  return {
    name: data.name,
    description: data.description,
    ...(typeof data.whenToUse === "string" && data.whenToUse.length ? { whenToUse: data.whenToUse } : {}),
    invocation: {
      modelInvocable: frontmatterBoolean(data, "disable-model-invocation") !== true,
      userInvocable: frontmatterBoolean(data, "user-invocable") !== false
    },
    ...(metadata === undefined ? {} : { metadata }),
    content: raw.slice(closing.bodyStart).trim()
  };
}

async function readSkill(path, signal) {
  const raw = await readFile(path, { encoding: "utf8", signal });
  return parseSkillFrontmatter(raw);
}

function createSkillProvider() {
  return {
    name: "dsh-pstack",
    async list({ signal } = {}) {
      let entries;
      try { entries = await readdir(SKILLS_DIRECTORY, { withFileTypes: true }); } catch (e) { if (e && e.code === "ENOENT") return []; throw e; }
      const candidates = await Promise.all(entries.filter(e => e.isDirectory()).map(async (entry) => {
        const path = join(SKILLS_DIRECTORY, entry.name, "SKILL.md");
        try {
          const parsed = await readSkill(path, signal);
          if (!parsed) return undefined;
          return {
            name: parsed.name,
            description: parsed.description,
            ...(parsed.whenToUse === undefined ? {} : { whenToUse: parsed.whenToUse }),
            invocation: parsed.invocation,
            source: "bundled",
            provider: "dsh-pstack",
            rank: 600,
            locator: { path, directory: dirname(path) },
            resourceBase: { kind: "directory", path: dirname(path) },
            path,
            ...(parsed.metadata === undefined ? {} : { metadata: parsed.metadata })
          };
        } catch (e) { if (e && e.code === "ENOENT") return undefined; throw e; }
      }));
      return candidates.filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name));
    },
    async get(candidate, { signal } = {}) {
      const locator = candidate.locator;
      if (!isRecord(locator) || typeof locator.path !== "string") return undefined;
      let parsed;
      try { parsed = await readSkill(locator.path, signal); } catch (e) { if (e && e.code === "ENOENT") return undefined; throw e; }
      if (!parsed) return undefined;
      return {
        name: parsed.name,
        description: parsed.description,
        ...(parsed.whenToUse === undefined ? {} : { whenToUse: parsed.whenToUse }),
        invocation: parsed.invocation,
        source: "bundled",
        provider: "dsh-pstack",
        resourceBase: { kind: "directory", path: locator.directory },
        path: locator.path,
        ...(parsed.metadata === undefined ? {} : { metadata: parsed.metadata }),
        content: parsed.content
      };
    }
  };
}

function apply(ctx) {
  ctx.skills.registerProvider((control) => createSkillProvider());
}

module.exports = { name, inject, apply, parseSkillFrontmatter, createSkillProvider };

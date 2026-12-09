// Code-standards audit: heuristic scan of src/ for size, duplication and untranslated text. Run with `npm run audit`.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = join(import.meta.dirname, '..', 'src');
const MAX_FILE_LINES = 300;
const MAX_FUNCTION_LINES = 60;
const UI_DIRS = ['ui'];
const TEXT_DIRS = ['ui', 'render'];
const CLASS_LITERAL = /(className\s*=\s*|classList\.(add|remove|toggle)\()\s*['"`]/;
const SENTENCE_LITERAL = /(['"`])([A-Z][a-z]+[^'"`\n]*\s[^'"`\n]*)\1/g;
const FUNCTION_START =
  /^\s*(export\s+)?((async\s+)?function\s+\w+|(private|public|protected|static|readonly|async)\s+[\w\s]*\(|(?!(if|for|while|switch|catch)\b)\w+\s*\([^)]*\)\s*(:[^{]+)?\{\s*$|const\s+\w+\s*=\s*(async\s+)?\([^)]*\)\s*(:[^=]+)?=>\s*\{?\s*$)/;

type Finding = { file: string; line: number; message: string };
type Walk = { path: string; rel: string; lines: string[] };

function walk(dir: string): Walk[] {
  const out: Walk[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      out.push(...walk(path));
    } else if (/\.(ts|tsx)$/.test(name)) {
      out.push({ path, rel: relative(ROOT, path).split(sep).join('/'), lines: readFileSync(path, 'utf8').split(/\r?\n/) });
    }
  }
  return out;
}

function inDirs(rel: string, dirs: readonly string[]): boolean {
  return dirs.some((d) => rel.startsWith(`${d}/`));
}

function checkFileSize(file: Walk): Finding[] {
  const count = file.lines.filter((l) => l.trim() !== '').length;
  return count > MAX_FILE_LINES
    ? [{ file: file.rel, line: 1, message: `${count} non-blank lines (max ${MAX_FILE_LINES})` }]
    : [];
}

/** Returns the index of the line that closes the block opened at `start`, or -1. */
function blockEnd(lines: string[], start: number): number {
  let depth = 0;
  let opened = false;
  for (let j = start; j < lines.length && j - start <= MAX_FUNCTION_LINES * 4; j++) {
    const code = (lines[j] ?? '').replace(/(['"`]).*?\1/g, '');
    for (const ch of code) {
      if (ch === '{') {
        depth++;
        opened = true;
      } else if (ch === '}') depth--;
    }
    if (opened && depth <= 0) return j;
  }
  return -1;
}

/** Reports outermost functions only, so nested callbacks are not counted twice. */
function checkFunctionSize(file: Walk): Finding[] {
  const findings: Finding[] = [];
  let skipUntil = -1;
  file.lines.forEach((line, i) => {
    if (i <= skipUntil || !FUNCTION_START.test(line)) return;
    const end = blockEnd(file.lines, i);
    if (end < 0) return;
    skipUntil = end;
    const length = end - i + 1;
    if (length > MAX_FUNCTION_LINES) {
      findings.push({ file: file.rel, line: i + 1, message: `function ${length} lines (max ${MAX_FUNCTION_LINES})` });
    }
  });
  return findings;
}

function checkRawClasses(file: Walk): Finding[] {
  if (!inDirs(file.rel, UI_DIRS)) return [];
  return file.lines.flatMap((line, i) =>
    CLASS_LITERAL.test(line) ? [{ file: file.rel, line: i + 1, message: `raw CSS class string: ${line.trim()}` }] : [],
  );
}

function checkUntranslated(file: Walk): Finding[] {
  if (!inDirs(file.rel, TEXT_DIRS)) return [];
  return file.lines.flatMap((line, i) => {
    if (/^\s*(import|export\s+\*|\/\/)/.test(line) || /\bt\(|text\./.test(line)) return [];
    const matches = [...line.matchAll(SENTENCE_LITERAL)];
    return matches
      .map((m) => m[2] ?? '')
      .filter((text) => !/[#(]|rgba?\(|,\s*(sans-)?serif|monospace/.test(text))
      .map((text) => ({ file: file.rel, line: i + 1, message: `possible untranslated text: "${text}"` }));
  });
}

function checkDuplicateConstants(files: Walk[], name: string): Finding[] {
  const hits = files.filter((f) => f.lines.some((l) => new RegExp(`\\bconst ${name}\\b`).test(l)));
  return hits.length > 1
    ? hits.map((f) => ({ file: f.rel, line: 1, message: `duplicate definition of ${name}` }))
    : [];
}

function report(title: string, findings: Finding[]): number {
  console.log(`\n## ${title}: ${findings.length}`);
  for (const f of findings) console.log(`  ${f.file}:${f.line}  ${f.message}`);
  return findings.length;
}

function main(): void {
  const files = walk(ROOT);
  const total = [
    report('Files over size limit', files.flatMap(checkFileSize)),
    report('Functions over size limit', files.flatMap(checkFunctionSize)),
    report('Raw CSS class strings in src/ui', files.flatMap(checkRawClasses)),
    report('Untranslated text in src/ui and src/render', files.flatMap(checkUntranslated)),
    report('Duplicated PORTRAIT_BG constant', checkDuplicateConstants(files, 'PORTRAIT_BG')),
  ].reduce((a, b) => a + b, 0);
  console.log(`\nAudit complete: ${total} finding(s).`);
}

main();

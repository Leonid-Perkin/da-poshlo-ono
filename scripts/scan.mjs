import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { error } from "node:console";
const token =
  /-----BEGIN (?:OPENSSH |RSA |EC |DSA |ENCRYPTED )?PRIVATE KEY-----|github_pat_[A-Za-z0-9_]{40,}|gh[pours]_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16}|sk-(?:proj-)?[A-Za-z0-9_-]{32,}|(?:password|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*['"][^'"\s]{12,}['"]/i;
function check(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (
        !/^(?:node_modules|\.git|dist(?:-.*)?|playwright-report|test-results|coverage)$/.test(
          entry.name,
        )
      )
        check(file);
    } else if (
      entry.isFile() &&
      (/^\.env/.test(entry.name) || token.test(readFileSync(file, "utf8")))
    ) {
      error("Possible secret in", file);
      process.exitCode = 1;
    }
  }
}
check(".");

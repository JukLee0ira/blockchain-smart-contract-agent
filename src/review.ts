import type { ReviewFinding, ReviewReport } from "./types";

interface Rule {
  ruleId: string;
  severity: ReviewFinding["severity"];
  title: string;
  message: string;
  pattern: RegExp;
}

const RULES: Rule[] = [
  {
    ruleId: "SC001",
    severity: "high",
    title: "tx.origin authorization",
    message: "Use msg.sender for authorization; tx.origin can be abused through intermediary contracts.",
    pattern: /\btx\.origin\b/,
  },
  {
    ruleId: "SC002",
    severity: "high",
    title: "delegatecall usage",
    message: "Review delegatecall target trust, storage layout, and access control before deployment.",
    pattern: /\.delegatecall\s*\(/,
  },
  {
    ruleId: "SC003",
    severity: "high",
    title: "Contract destruction",
    message: "Avoid selfdestruct unless lifecycle, authorization, and fund recovery semantics are explicitly reviewed.",
    pattern: /\b(?:selfdestruct|suicide)\s*\(/,
  },
  {
    ruleId: "SC004",
    severity: "medium",
    title: "Low-level call",
    message: "Check the success value and returned data from low-level calls before changing state.",
    pattern: /\.call(?:\{[^}]*\})?\s*\(/,
  },
];

export function reviewSolidity(source: string): ReviewReport {
  const findings: ReviewFinding[] = [];
  const lines = source.split(/\r?\n/);

  lines.forEach((line, index) => {
    for (const rule of RULES) {
      if (rule.pattern.test(line)) {
        findings.push({
          ruleId: rule.ruleId,
          severity: rule.severity,
          line: index + 1,
          title: rule.title,
          message: rule.message,
        });
      }
    }
  });

  const optimizationNotes: string[] = [];
  if (/for\s*\(/.test(source)) {
    optimizationNotes.push("Review loop bounds and cache repeated storage reads when gas cost is material.");
  }
  if (/string\s+(?:public|private|internal)?\s*(?:\w+)/.test(source)) {
    optimizationNotes.push("Review dynamic string storage and prefer fixed-size values where the domain permits it.");
  }

  return { findings, optimizationNotes };
}

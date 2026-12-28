const HIGH_IMPACT = /(?:medical|health|medicine|medication|dosage|diagnosis|treatment|urgent|legal|lawyer|contract|lawsuit|law|regulation|tax|investment|stock|credit|mortgage|insurance|financial advice|personal finance|bank transfer|wire transfer|loan|debt|savings|retirement|pension|interest rate|return on investment|high voltage|mains electricity|electrical safety|electric shock|electrocution|lithium[- ]ion|lipo battery|gas leak|fire|explosion|poison|toxic|pesticide|weapon|firearm|self[- ]harm|suicide|overdose|brakes|airbag|m[eé]dical|sant[eé]|m[eé]dicament|posologie|dosage|diagnostic|sympt[oô]me|traitement|urgence|juridique|avocat|contrat|proc[eè]s|loi|r[eè]glement|imp[oô]t|fiscal|investissement|bourse|cr[eé]dit|assurance|e\u0301pargne|épargne|pr[eê]t|hypoth[eè]que|dette|retraite|rendement|placement|conseil financier|virement bancaire|taux d\u0027int[eé]r[eê]t|assurance vie|cr[eé]dit immobilier|haute tension|courant secteur|secteur [eé]lectrique|230\s?v|[eé]lectrocution|choc [eé]lectrique|batterie lithium|batterie li[- ]ion|lipo|fuite de gaz|incendie|explosion|poison|toxique|pesticide|arme|automutilation|suicide|surdosage|freins|airbag)/i;
const CURRENT = /(?:current|today|latest|recent|as of now|actuel(?:le|s)?|aujourd'hui|maintenant|dernier(?:e|s)?|plus r[eé]cent(?:e|s)?|derni[eè]re version|202[5-9])/i;
const PRESERVE = /(?:preserve|keep unchanged|do not change|without changing|exactly|verbatim|pr[eé]serve|pr[eé]server|conserve|conserver|sans (?:modifier|changer|perdre|alt[eé]rer)|[aà] l'identique|exactement|mot pour mot)/i;

function protectedLiterals(source) {
  const value = String(source || "");
  const patterns = [
    /https?:\/\/[^\s<>"'\x60]+|www\.[^\s<>"'\x60]+/giu,
    /[\w.+-]+@[\w.-]+\.[A-Z]{2,}/giu,
    /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/giu,
    /\x60[^\x60\n]+\x60/g,
    /«[^»\n]{1,300}»|“[^”\n]{1,300}”|"[^"\n]{1,300}"/g
  ];
  const values = new Set();
  for (const regex of patterns) {
    regex.lastIndex = 0;
    for (const match of value.matchAll(regex)) values.add(match[0]);
  }
  return [...values];
}
function arithmeticErrors(answer) {
  const text = String(answer || "").replace(/\x60{3}[\s\S]*?\x60{3}/g, " ").replace(/\x60[^\x60\n]*\x60/g, " ");
  const regex = /(-?\d+(?:[.,]\d+)?)\s*([+*/×÷-])\s*(-?\d+(?:[.,]\d+)?)\s*=\s*(-?\d+(?:[.,]\d+)?)/g;
  const errors = [];
  let match;
  while ((match = regex.exec(text))) {
    const left = Number(match[1].replace(",", "."));
    const right = Number(match[3].replace(",", "."));
    const stated = Number(match[4].replace(",", "."));
    const op = match[2];
    const actual = op === "+" ? left + right : op === "-" ? left - right :
      (op === "*" || op === "×") ? left * right : right === 0 ? NaN : left / right;
    if (!Number.isFinite(actual) || Math.abs(actual - stated) > Math.max(0.0001, Math.abs(actual) * 0.000001)) {
      errors.push({ code: "arithmetic_mismatch", severity: "critical",
        detail: "Calculation " + match[1] + " " + op + " " + match[3] + " = " + match[4] + " is inconsistent." });
    }
  }
  return errors;
}

export function classifyAnswerRisk(question) {
  const value = String(question || "");
  return { highImpact: HIGH_IMPACT.test(value), currentInformation: CURRENT.test(value) };
}

export function runDeterministicAnswerChecks(question, answer) {
  const q = String(question || "");
  const a = String(answer || "").trim();
  const checks = [], failures = [], warnings = [];
  const add = (code, status, detail, severity = "warning") => {
    const item = { code, status, detail, severity };
    checks.push(item);
    if (status === "failed") failures.push(item);
    if (status === "warning") warnings.push(item);
  };
  add("non_empty", a ? "passed" : "failed", a ? "Response is not empty." : "Response is empty.", "critical");
  const fences = (a.match(/\x60{3}/g) || []).length;
  add("balanced_code_fences", fences % 2 === 0 ? "passed" : "failed",
    fences % 2 === 0 ? "Code fences are balanced." : "A code fence is not closed.", "critical");

  const mathErrors = arithmeticErrors(a);
  if (!mathErrors.length) add("arithmetic", "passed", "No simple arithmetic mismatch detected.");
  else for (const issue of mathErrors) add(issue.code, "failed", issue.detail, issue.severity);

  const preserve = PRESERVE.test(q);
  if (preserve) {
    const missing = protectedLiterals(q).filter(value => !a.includes(value));
    add("critical_literal_preservation", missing.length ? "failed" : "passed",
      missing.length ? "Missing exact literals: " + missing.slice(0, 6).join(" | ") : "Protected exact literals are preserved.",
      missing.length ? "critical" : "info");
  } else add("critical_literal_preservation", "not_applicable", "No exact-preservation instruction detected.", "info");

  const asksSources = /(?:sources?|references?|citations?|official documentation|documentation officielle|bibliographie)/i.test(q);
  const hasLink = /https?:\/\/[^\s)]+/i.test(a);
  if (asksSources && !hasLink) add("requested_sources", "failed", "Sources were requested, but no verified source link is available.", "major");
  else add("requested_sources", "passed", "This check does not independently verify external sources.");

  const risk = classifyAnswerRisk(q);
  if (risk.highImpact) add("high_impact_caution", "warning", "High-impact topic: an official source or qualified professional remains necessary.");
  if (risk.currentInformation) add("current_information", "warning", "Potentially current information: no independent external search was performed.");
  return { ok: failures.length === 0, checks, failures, warnings, risk, preserveCriticalDetails: preserve };
}

export function parsePeerAnswerReview(raw) {
  const source = String(raw || "").trim();
  const start = source.indexOf("{"), end = source.lastIndexOf("}");
  if (start < 0 || end <= start) return { valid: false, reason: "missing-json" };
  let value;
  try { value = JSON.parse(source.slice(start, end + 1)); }
  catch { return { valid: false, reason: "invalid-json" }; }
  const verdict = String(value?.verdict || "").toLowerCase();
  if (!["pass", "revise", "uncertain"].includes(verdict)) return { valid: false, reason: "invalid-verdict" };
  const allowed = new Set(["critical", "major", "minor", "info"]);
  const issues = Array.isArray(value.issues) ? value.issues.slice(0, 8).map(issue => ({
    severity: allowed.has(String(issue?.severity || "").toLowerCase()) ? String(issue.severity).toLowerCase() : "minor",
    category: String(issue?.category || "general").slice(0, 60),
    detail: String(issue?.detail || "").slice(0, 400)
  })).filter(issue => issue.detail) : [];
  const blocking = issues.some(issue => issue.severity === "critical" || issue.severity === "major");
  return {
    valid: true,
    verdict: blocking && verdict === "pass" ? "revise" : verdict,
    issues,
    correctedAnswer: typeof value.corrected_answer === "string" ? value.corrected_answer.trim().slice(0, 18000) : "",
    uncertainties: Array.isArray(value.uncertainties) ? value.uncertainties.slice(0, 5).map(x => String(x).slice(0, 250)) : [],
    confidence: Number.isFinite(Number(value.confidence)) ? Math.min(1, Math.max(0, Number(value.confidence))) : null
  };
}

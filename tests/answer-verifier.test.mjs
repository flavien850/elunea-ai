import test from "node:test";
import assert from "node:assert/strict";
import { classifyAnswerRisk, parsePeerAnswerReview, runDeterministicAnswerChecks } from "../supabase/functions/ai-gateway-v13/answer-verifier.js";

test("rejects empty and unclosed code responses", () => {
  assert.equal(runDeterministicAnswerChecks("Question", "").ok, false);
  assert.equal(runDeterministicAnswerChecks("Question", String.fromCharCode(96,96,96)+"js\nconst x = 1;").ok, false);
});
test("detects simple arithmetic mistakes", () => {
  assert.equal(runDeterministicAnswerChecks("2+2", "2 + 2 = 5").ok, false);
  assert.equal(runDeterministicAnswerChecks("2+2", "2 + 2 = 4").ok, true);
});
test("preserves exact URLs and inline code when required", () => {
  const tick = String.fromCharCode(96);
  const q = "Reformule sans modifier https://example.org/a ni " + tick + "PIN_MODE" + tick + ".";
  assert.equal(runDeterministicAnswerChecks(q, "Texte reformule.").ok, false);
  assert.equal(runDeterministicAnswerChecks(q, "URL https://example.org/a et code " + tick + "PIN_MODE" + tick + ".").ok, true);
});
test("flags current and high-impact questions", () => {
  const risk = classifyAnswerRisk("Quelle est la derniere loi sur les medicaments ?");
  assert.equal(risk.highImpact, true);
  assert.equal(risk.currentInformation, true);
  assert.equal(classifyAnswerRisk("Comment manipuler une batterie lithium ou le secteur électrique ?").highImpact, true);
  assert.equal(classifyAnswerRisk("Que faire après une exposition à un produit toxique ?").highImpact, true);
});
test("classifies savings, loans, debt, retirement and financial returns as high-impact topics", () => {
  const questions = [
    "Comment utiliser mon épargne pour financer un achat ?",
    "Dois-je rembourser mon prêt immobilier ou investir ?",
    "Quel rendement puis-je attendre d'un placement ?",
    "Should I transfer my savings to repay this loan?",
    "How should I plan my retirement pension?",
    "What interest rate should I accept for a personal loan?"
  ];
  for (const question of questions) {
    assert.equal(classifyAnswerRisk(question).highImpact, true, question);
  }
});
 
test("fails closed when requested sources are absent", () => {
  const result = runDeterministicAnswerChecks("Donne des sources officielles.", "Voici la reponse.");
  assert.equal(result.ok, false);
  assert.ok(result.failures.some(x => x.code === "requested_sources" && x.severity === "major"));
});
test("peer reviewer cannot pass while reporting a major defect", () => {
  const result = parsePeerAnswerReview(JSON.stringify({ verdict:"pass", issues:[{severity:"major",detail:"Erreur de calcul"}], corrected_answer:"Corrige" }));
  assert.equal(result.valid, true);
  assert.equal(result.verdict, "revise");
});
test("rejects malformed peer reviews", () => {
  assert.equal(parsePeerAnswerReview("pas du json").valid, false);
  assert.equal(parsePeerAnswerReview('{"verdict":"maybe"}').valid, false);
});

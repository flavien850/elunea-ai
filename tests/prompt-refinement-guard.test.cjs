'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { preservesDetails } = require('../elunea-prompt-refinement-guard.js');

test('preserves links, quoted excerpts, filenames, code and exact measurements', () => {
  const original = 'Ouvre https://example.test/a?x=3, analyse `firmware/robot.ino`, garde «Moteur 2» et respecte 12 V.';
  const refined = 'Analyse `firmware/robot.ino`, ouvre https://example.test/a?x=3, garde «Moteur 2» et respecte 12 V.';
  assert.equal(preservesDetails(original, refined), true);
});

test('rejects a refinement that drops a URL', () => {
  assert.equal(preservesDetails('Consulte https://example.test/docs avant de répondre.', 'Consulte la documentation avant de répondre.'), false);
});

test('rejects a refinement that changes a numeric constraint', () => {
  assert.equal(preservesDetails('Prévois 2 sorties PWM à 12 V.', 'Prévois 3 sorties PWM à 12 V.'), false);
});

test('rejects a refinement that changes inline code or a quoted passage', () => {
  assert.equal(preservesDetails('Conserve `D9` et le texte «ARRÊT IMMÉDIAT».', 'Conserve `D10` et le texte «ARRÊT». '), false);
});

test('preserves directory-qualified filenames even without inline code', () => {
  assert.equal(preservesDetails('Modifie src/main.js sans toucher doc.md.', 'Modifie index.js sans toucher doc.md.'), false);
});

test('allows a safe natural-language paraphrase when no exact details are present', () => {
  assert.equal(preservesDetails('Aide-moi à expliquer simplement ce concept.', 'Explique ce concept avec des mots simples.'), true);
});

test('rejects empty or missing prompt text', () => {
  assert.equal(preservesDetails('Une demande', ''), false);
  assert.equal(preservesDetails('', 'Une demande reformulée'), false);
});

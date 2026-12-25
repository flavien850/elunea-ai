'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { checkDetails, preservesDetails } = require('../elunea-prompt-refinement-guard.js');

test('accepts a safe paraphrase when protected details are retained in a different order', () => {
  const original = 'Ouvre https://example.test/a?x=3, analyse `firmware/robot.ino`, garde «Moteur 2» et respecte 12 V.';
  const refined = 'Analyse `firmware/robot.ino`, ouvre https://example.test/a?x=3, garde «Moteur 2» et respecte 12 V.';
  assert.equal(preservesDetails(original, refined), true);
});

test('rejects a refinement that drops or changes a URL', () => {
  assert.equal(preservesDetails('Consulte https://example.test/docs avant de répondre.', 'Consulte la documentation avant de répondre.'), false);
  assert.equal(preservesDetails('Ouvre https://example.test/a', 'Ouvre https://example.test/b'), false);
});

test('rejects changed numeric constraints and units', () => {
  assert.equal(preservesDetails('Prévois 2 sorties PWM à 12 V.', 'Prévois 3 sorties PWM à 12 V.'), false);
  assert.equal(preservesDetails('Alimente le module en 12 V.', 'Alimente le module en 5 V.'), false);
});

test('checks repeated exact values rather than accepting one occurrence for several', () => {
  assert.equal(preservesDetails('Prévois 2 moteurs et 2 capteurs.', 'Prévois 2 moteurs et un capteur.'), false);
  assert.equal(preservesDetails('Prévois 2 moteurs et 2 capteurs.', 'Prévois 2 capteurs et 2 moteurs.'), true);
});

test('rejects a refinement that changes inline code, quoted text or a file path', () => {
  assert.equal(preservesDetails('Conserve `D9` et le texte «ARRÊT IMMÉDIAT».', 'Conserve `D10` et le texte «ARRÊT». '), false);
  assert.equal(preservesDetails('Modifie src/main.js sans toucher doc.md.', 'Modifie index.js sans toucher doc.md.'), false);
});

test('preserves email addresses, UUIDs and uppercase identifiers', () => {
  const original = 'Contact dev@example.test, garde UUID 123e4567-e89b-12d3-a456-426614174000 et API_KEY.';
  const same = 'Garde API_KEY, le UUID 123e4567-e89b-12d3-a456-426614174000 et contacte dev@example.test.';
  const changed = 'Garde API_KEY et contacte support@example.test.';
  assert.equal(preservesDetails(original, same), true);
  assert.equal(preservesDetails(original, changed), false);
});

test('allows an ordinary natural-language paraphrase', () => {
  assert.equal(preservesDetails('Aide-moi à expliquer simplement ce concept.', 'Explique ce concept avec des mots simples.'), true);
});

test('rejects empty prompt inputs and explains missing details', () => {
  assert.equal(preservesDetails('Une demande', ''), false);
  assert.equal(preservesDetails('', 'Une demande reformulée'), false);
  const result = checkDetails('Il faut exactement 4 étapes.', 'Il faut exactement 3 étapes.');
  assert.equal(result.ok, false);
  assert.equal(result.missing[0].kind, 'number or measurement');
});

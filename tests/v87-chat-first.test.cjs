'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const app = read('elunea-v14.js');
const css = read('elunea-v87-chat-first.css');
const wizard = read('elunea-v40-ai-install-wizard.js');
const sw = read('sw.js');
const help = read('aide.html');

test('opens on the history-backed chat, not temporary voice or overview', () => {
  assert.match(html, /<section class="screen active" id="screen-chat">/);
  assert.match(html, /<section class="screen" id="screen-overview">/);
  assert.match(html, /<button class="nav-item active" data-view="chat" aria-current="page">/);
  assert.ok(html.indexOf('data-view="chat"') < html.indexOf('id="newChatBtn"'));
  assert.ok(html.indexOf('id="newChatBtn"') < html.indexOf('data-view="parler"'));
  assert.match(html, /Vocal temporaire/);
  assert.match(app, /parler:'Vocal temporaire',chat:'Chat avec historique'/);
});

test('explains sign-in inside the chat and opens the account tab', () => {
  assert.match(html, /id="chatAccountNotice"/);
  assert.match(html, /id="chatConnectAccount"/);
  assert.match(app, /if\(chatAccountNotice\)chatAccountNotice\.hidden=logged/);
  assert.match(app, /activateSettingsTab\('account'\)/);
  assert.match(app, /data-settings-tab="account".*click\(\)/);
});

test('manual chat providers stay unavailable until their status is verified', () => {
  assert.match(app, /let providersVerified = false/);
  assert.match(app, /providersVerified=true/);
  assert.match(app, /const ready=!!user&&providersVerified&&providerStatus\(option\.value\)/);
  assert.match(app, /option\.disabled=!ready/);
  assert.match(html, /id="chatProviderAvailability"/);
  assert.match(app, /providerFilter = 'configured'/);
});

test('advanced AI installation guidance is collapsed by default', () => {
  assert.match(wizard, /details\.open = false/);
  assert.match(wizard, /facultatif, pour utilisateurs avancés/);
});

test('Studio preview starts with an empty state and refuses to print blank content', () => {
  assert.match(html, /id="artifactPreviewEmpty"/);
  assert.match(html, /id="artifactPreview"[^>]*hidden/);
  assert.match(app, /if\(!artifact\.content\.trim\(\)\)/);
  assert.match(app, /placeholder\.hidden=true/);
  assert.match(app, /if\(!previewArtifact\(\)\)return/);
  assert.match(css, /\.preview-empty/);
});

test('V88 answer-review cache preserves the chat-first onboarding flow', () => {
  assert.match(html, /name="elunea-build-current" content="v88-answer-cross-checks"/);
  assert.match(html, /elunea-v14\.js\?v=88\.0/);
  assert.match(sw, /elunea-v88-answer-cross-checks/);
  assert.match(sw, /elunea-v14\.js\?v=88\.0/);
  assert.match(sw, /elunea-v87-chat-first\.css/);
  assert.match(help, /Chat avec historique/);
  assert.match(help, /Vocal temporaire/);
});


test('legacy voice module no longer overrides the chat-first landing screen', () => {
  const voice = read('elunea-v73-voice-first.js');
  assert.match(voice, /function prepareVoice/);
  assert.doesNotMatch(voice, /go\('parler'\)/);
  assert.doesNotMatch(voice, /homeButton\.dataset\.view='parler'/);
  assert.match(voice, /Ouvre Vocal temporaire/);
  assert.match(html, /elunea-v73-voice-first\.js\?v=87\.0/);
  assert.match(sw, /elunea-v73-voice-first\.js\?v=87\.0/);
});


test('failed chat requests can be restored for a deliberate retry', () => {
  assert.match(app, /retryMessageIndex/);
  assert.match(app, /data-retry-index=/);
  assert.match(app, /Demande restaurée dans la zone de saisie/);
  assert.match(app, /Vérifie les pièces jointes puis renvoie-la/);
  assert.match(app, /split\('\\n\\nCONTENU DES FICHIERS JOINTS :'/);
  assert.match(css, /\.message-retry/);
});

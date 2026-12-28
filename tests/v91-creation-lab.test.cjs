'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const repo = path.resolve(__dirname, '..');
const index = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(repo, 'sw.js'), 'utf8');
const lab = fs.readFileSync(path.join(repo, 'elunea-v91-creation-lab.js'), 'utf8');
const workflow = fs.readFileSync(path.join(repo, '.github/workflows/elunea-validation.yml'), 'utf8');

test('V91 creation lab is loaded in the Studio and the service worker cache', () => {
  for (const id of ['studio-creation','creationLab','creationBrief','creationFormat','creationSearchImages','creationImageResults','creationSelectedImages','creationRun','creationDownload']) {
    assert.ok(index.includes('id="' + id + '"'), 'missing UI element ' + id);
  }
  assert.match(index, /data-studio="creation"/);
  assert.match(index, /elunea-build-current" content="v91-collective-creation-workshop/);
  assert.match(index, /elunea-v91-creation-lab\\.js\\?v=91\\.0/);
  assert.match(index, /elunea-v91-creation-lab\\.css\\?v=91\\.0/);
  assert.match(sw, /elunea-v91-collective-creation-workshop/);
  assert.match(sw, /elunea-v91-creation-lab\\.js\\?v=91\\.0/);
  assert.match(sw, /elunea-v91-creation-lab\\.css\\?v=91\\.0/);
  assert.match(workflow, /node --test tests\\/v91-creation-lab\\.test\\.cjs/);
});

test('V91 uses public open image indexes, offers Google/Bing links and preserves licence fields', () => {
  assert.match(lab, /api\\.openverse\\.org\\/v1\\/images/);
  assert.match(lab, /commons\\.wikimedia\\.org\\/w\\/api\\.php/);
  assert.match(lab, /foreign_landing_url/);
  assert.match(lab, /licenseUrl/);
  assert.match(lab, /Attribution/);
  assert.match(lab, /google\\.com\\/search\\?tbm=isch/);
  assert.match(lab, /bing\\.com\\/images\\/search/);
  assert.doesNotMatch(lab, /api\\.key|OPENAI_API_KEY|RUNWAY_API_KEY|MESHY_API_KEY/);
});

test('V91 creation teams send explicit free-only requests and require reviewed output', () => {
  assert.match(lab, /action: 'team'/);
  assert.match(lab, /providerPreference: 'auto'/);
  assert.match(lab, /freeOnly: true/);
  assert.match(lab, /team: buildRoles\\(\\)/);
  assert.match(lab, /reviewed_with_caveats/);
  assert.match(lab, /Chercheur et documentaliste/);
  assert.match(lab, /OpenSCAD/);
});

test('V50 workspace exposes reviewed artifact extraction and multi-file export', async () => {
  const previousWindow = global.window;
  const previousDocument = global.document;
  global.window = {};
  global.document = { readyState: 'loading', addEventListener() {} };
  const workspacePath = path.join(repo, 'elunea-v50-chat-workspace.js');
  delete require.cache[require.resolve(workspacePath)];
  require(workspacePath);
  const api = global.window.eluneaV50Workspace;
  assert.ok(api && typeof api.extractArtifacts === 'function');
  assert.ok(typeof api.downloadGeneratedArtifacts === 'function');
  assert.ok(typeof api.downloadGeneratedArtifact === 'function');
  const fence = String.fromCharCode(96).repeat(3);
  const markdown = fence + 'html index.html\\n<!doctype html><title>Test</title>' + fence + '\\n\\n' + fence + 'scad modele.scad\\ncube([10,20,30]);' + fence;
  const files = api.extractArtifacts(markdown);
  assert.deepEqual(files.map(file => file.filename), ['index.html', 'modele.scad']);
  assert.equal(files[1].ext, 'scad');
  const scadBlob = await api.artifactBlob(files[1]);
  assert.match(await scadBlob.text(), /cube\\(\\[10,20,30\\]\\)/);
  global.window = previousWindow;
  global.document = previousDocument;
});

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
  assert.ok(index.includes('data-studio="creation"'));
  assert.ok(index.includes('elunea-build-current" content="v92-creation-director-image-generation'));
  assert.ok(index.includes('elunea-v91-creation-lab.js?v=92.0'));
  assert.ok(index.includes('elunea-v91-creation-lab.css?v=92.0'));
  assert.ok(sw.includes('elunea-v91-collective-creation-workshop'));
  assert.ok(sw.includes('elunea-v91-creation-lab.js?v=92.0'));
  assert.ok(sw.includes('elunea-v91-creation-lab.css?v=92.0'));
  assert.ok(workflow.includes('node --test tests/v91-creation-lab.test.cjs'));
});

test('V91 uses public open image indexes, offers Google/Bing links and preserves licence fields', () => {
  assert.ok(lab.includes('https://api.openverse.org/v1/images/'));
  assert.ok(lab.includes('https://commons.wikimedia.org/w/api.php'));
  assert.ok(lab.includes('foreign_landing_url'));
  assert.ok(lab.includes('licenseUrl'));
  assert.ok(lab.includes('Attribution'));
  assert.ok(lab.includes('google.com/search?tbm=isch'));
  assert.ok(lab.includes('bing.com/images/search'));
  assert.ok(!lab.includes('OPENAI_API_KEY') && !lab.includes('RUNWAY_API_KEY') && !lab.includes('MESHY_API_KEY'));
});

test('V91 creation teams send explicit free-only requests and require reviewed output', () => {
  assert.ok(lab.includes("action: 'team'"));
  assert.ok(lab.includes("providerPreference: 'auto'"));
  assert.ok(lab.includes('freeOnly: true'));
  assert.ok(lab.includes('team: buildRoles(format)'));
  assert.ok(lab.includes('reviewed_with_caveats'));
  assert.ok(lab.includes('Chercheur et documentaliste'));
  assert.ok(lab.includes('OpenSCAD'));
  assert.ok(lab.includes('Directrice de production Elunea'));
});

test('V92 original image creation uses the reviewed director prompt and AI Horde only', () => {
  assert.ok(index.includes('<option value="image">Image IA originale · AI Horde gratuit</option>'));
  assert.ok(lab.includes("formatInstruction(format)"));
  assert.ok(lab.includes("txt image-prompt.txt"));
  assert.ok(lab.includes("creationKind: format"));
  assert.ok(lab.includes("action: 'aihorde_image_create'"));
  assert.ok(lab.includes("action: 'aihorde_image_task'"));
  assert.ok(lab.includes('generateHordeImage(promptArtifact.content)'));
  assert.ok(lab.includes("Directrice artistique Elunea"));
  assert.ok(lab.includes("Le moteur ne reçoit pas les images de référence"));
  assert.ok(!lab.includes('RUNWAY_API_KEY') && !lab.includes('MESHY_API_KEY') && !lab.includes('FAL_API_KEY'));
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
  const nl = String.fromCharCode(10);
  const markdown = fence + 'html index.html' + nl + '<!doctype html><title>Test</title>' + fence + nl + nl +
    fence + 'scad modele.scad' + nl + 'cube([10,20,30]);' + fence;
  const files = api.extractArtifacts(markdown);
  assert.deepEqual(files.map(file => file.filename), ['index.html', 'modele.scad']);
  assert.equal(files[1].ext, 'scad');
  const scadBlob = await api.artifactBlob(files[1]);
  assert.ok((await scadBlob.text()).includes('cube([10,20,30])'));
  global.window = previousWindow;
  global.document = previousDocument;
});

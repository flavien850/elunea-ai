'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html');
const ui=read('elunea-v95-ui.js');
const css=read('elunea-v95-ui.css');
const oldUi=read('elunea-v94-ui.js');
const sw=read('sw.js');

test('ELUNEA home uses the approved brand, greeting and message composer',()=>{
 assert.ok(ui.includes('<div class="v95-wordmark">ELUNEA</div>'));
 assert.ok(ui.includes('Bonjour, que souhaites-tu faire'));
 assert.ok(ui.includes('id="v95HomeInput"'));
 assert.ok(ui.includes('id="v95SendBtn"'));
 assert.ok(ui.includes('id="v95DeepAnalysis"'));
 assert.ok(!ui.includes('>Lunéa<'));
});

test('home shows exactly the two approved shortcuts: Discuter and Programmer',()=>{
 assert.ok(ui.includes('<strong>Discuter</strong>'));
 assert.ok(ui.includes('<strong>Programmer</strong>'));
 assert.equal((ui.match(/class="v95-shortcut"/g)||[]).length,2);
 assert.ok(ui.includes('data-view="chat"'));
 assert.ok(ui.includes('data-view="studio"'));
 assert.ok(!/data-view="team"|data-view="library"|data-view="projects"|data-view="devices"/.test(ui));
});

test('home message is handed to the persistent Chat send action',()=>{
 assert.ok(ui.includes("chat.value=prompt"));
 assert.ok(ui.includes("send.click()"));
 assert.ok(ui.includes("$('chatMode')"));
 assert.ok(ui.includes("v95DeepAnalysis"));
});

test('voice dictation fills the composer and leaves sending under user control',()=>{
 assert.ok(ui.includes('window.SpeechRecognition||window.webkitSpeechRecognition'));
 assert.ok(ui.includes('navigator.mediaDevices.getUserMedia'));
 assert.ok(ui.includes('recognition.onresult'));
 assert.ok(ui.includes('input.value=transcript'));
 assert.ok(ui.includes('relis ton message puis envoie-le'));
 const start=ui.indexOf('recognition.onend=');
 const end=ui.indexOf('recognition.start()',start);
 assert.ok(start>=0&&end>start);
 assert.ok(!ui.slice(start,end).includes('send.click()'));
});

test('attachments use the existing chat attachment pipeline',()=>{
 assert.ok(ui.includes("$('attachTextBtn')?.click()"));
 assert.ok(ui.includes('chatFileInput'));
 assert.ok(ui.includes('v95FileSummary'));
});

test('top navigation retains Atelier, History drawer and Settings',()=>{
 assert.ok(ui.includes("dataset.view='atelier'"));
 assert.ok(ui.includes("$('sidebarToggle')"));
 assert.ok(ui.includes("$('topSettings')"));
 assert.ok(oldUi.includes('v94HistoryDrawer'));
 assert.ok(oldUi.includes('v94HistorySearch'));
 assert.ok(css.includes('#screen-atelier.active{display:block!important'));
 assert.ok(css.includes('.v95-nav [data-view="atelier"]'));
});

test('Programmer keeps the code editor and connects it to ELUNEA chat',()=>{
 assert.ok(ui.includes('Programmer'));
 assert.ok(ui.includes('studio-files'));
 assert.ok(ui.includes('artifactEditor'));
 assert.ok(ui.includes('v95CodeAsk'));
 assert.ok(ui.includes('Assistant de programmation ELUNEA'));
 assert.ok(ui.includes('sendMessage'));
});

test('V95 assets are linked and included in the offline cache',()=>{
 assert.ok(html.includes('elunea-build-current" content="v95-elunea-approved-home'));
 assert.ok(html.includes('elunea-v95-ui.js?v=95.0'));
 assert.ok(html.includes('elunea-v95-ui.css?v=95.0'));
 assert.ok(sw.includes('elunea-v95-ui.js?v=95.0'));
 assert.ok(sw.includes('elunea-v95-ui.css?v=95.0'));
 assert.ok(sw.includes("const CACHE='elunea-v95-elunea-approved-home'"));
});

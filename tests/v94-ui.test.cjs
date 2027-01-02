'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html');
const js=read('elunea-v94-ui.js');
const css=read('elunea-v94-ui.css');
const sw=read('sw.js');

test('home contains only Lunéa and no chat composer or conversation history',()=>{
 const start=html.indexOf('<section class="screen active" id="screen-overview">');
 const end=html.indexOf('</section>',start);
 const home=html.slice(start,end);
 assert.ok(start>=0);
 assert.match(home,/id="v94LuneaOrb"/);
 assert.match(home,/>Lunéa</);
 assert.doesNotMatch(home,/textarea|chatInput|chatList|history/i);
});

test('Lunéa listens through browser speech recognition and animates from microphone levels',()=>{
 assert.match(js,/window\.SpeechRecognition\|\|window\.webkitSpeechRecognition/);
 assert.match(js,/navigator\.mediaDevices\.getUserMedia/);
 assert.match(js,/getByteTimeDomainData/);
 assert.match(js,/--v94-level/);
 assert.match(js,/--v94-speed/);
});

test('spoken messages go through the normal persistent chat and responses can be read aloud',()=>{
 assert.match(js,/watchReply\(\)/);
 assert.match(js,/\$\('chatInput'\)\.value=text/);
 assert.match(js,/\$\('sendMessage'\)\.click\(\)/);
 assert.match(js,/new SpeechSynthesisUtterance/);
 assert.match(js,/chatMessages/);
});

test('history opens in a left drawer and reuses the existing chat list',()=>{
 assert.match(js,/v94HistoryDrawer/);
 assert.match(js,/v94HistorySearch/);
 assert.match(js,/v94ChatSlot/);
 assert.match(js,/sidebarToggle/);
 assert.match(js,/chat-list-item/);
});

test('Programmer keeps the code editor and adds a code handoff to Discussion',()=>{
 assert.match(js,/Programmer/);
 assert.match(js,/studio-files/);
 assert.match(js,/artifactEditor/);
 assert.match(js,/v94CodeAsk/);
 assert.match(js,/sendMessage/);
});

test('Analyse is a separate composer action and Atelier is hidden',()=>{
 assert.match(js,/v94AnalyseButton/);
 assert.match(js,/m\.value='analysis'/);
 assert.match(css,/#screen-atelier,\[data-view="atelier"\]/);
});

test('V94 files are loaded and included in the offline cache',()=>{
 assert.match(html,/elunea-v94-ui\.js\?v=94\.0/);
 assert.match(html,/elunea-v94-ui\.css\?v=94\.0/);
 assert.match(sw,/elunea-v94-ui\.js\?v=94\.0/);
 assert.match(sw,/elunea-v94-ui\.css\?v=94\.0/);
 assert.match(sw,/elunea-v94-lunea-voice-first-ui/);
});

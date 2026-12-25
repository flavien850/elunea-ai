'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const appRoot = 'apps/amazfit-cheetah-round/';
const manifest = JSON.parse(read(appRoot + 'app.json'));
const page = read(appRoot + 'page/home/index.page.js');
const side = read(appRoot + 'app-side/index.js');
const settings = read(appRoot + 'setting/index.js');
const aiGateway = read('supabase/functions/ai-gateway-v13/index.ts');
const deviceGateway = read('supabase/functions/elunea-device-gateway/index.ts');
const config = read('supabase/config.toml');
const html = read('index.html');
const portal = read('amazfit.html');
const sw = read('sw.js');
const migration = read('supabase/migrations/20261225190000_elunea_amazfit_cheetah_round.sql');
const privacy = read(appRoot + 'PRIVACY.md');

test('Zepp manifest is targeted at the round Cheetah and Zepp API 3+', () => {
  assert.equal(manifest.configVersion, 'v3');
  assert.equal(manifest.runtime.apiVersion.minVersion, '3.6');
  assert.equal(manifest.runtime.apiVersion.compatible, '3.6');
  assert.equal(manifest.runtime.apiVersion.target, '3.6');
  assert.ok(manifest.targets.gt.platforms.some(p => p.deviceSource === 8192257 && p.st === 'r' && p.sr === 'w454'));
  assert.ok(manifest.targets.gt.platforms.some(p => p.deviceSource === 8192256 && p.st === 'r' && p.sr === 'w454'));
});

test('watch UI exposes only the animated Elunea logo as its voice touch target', () => {
  assert.ok(page.includes("src: 'image/logo.png'"));
  assert.ok(page.includes('this.state.logoImage.addEventListener(hmUI.event.CLICK_DOWN'));
  assert.ok(page.includes("setLogoMode('listening')"));
  assert.ok(page.includes("setLogoMode('thinking')"));
  assert.ok(page.includes("setLogoMode('speaking')"));
  assert.ok(page.includes("method: 'CHECK_CONNECTION'"));
  assert.ok(page.includes('if (!this.state.connected)'));
  assert.doesNotMatch(page, /hmUI\.widget\.BUTTON|micButton|Appuie pour parler|text: '🎙'/);
  assert.match(page, /create\(id\.RECORDER\)/);
  assert.match(page, /codec\.OPUS/);
  assert.match(page, /MAX_RECORD_MS = 12000/);
  assert.match(page, /readFileSync\(\{ path: RECORD_PATH \}\)/);
  assert.doesNotMatch(page, /TEXTAREA|keyboard|chatInput|TextInput/);
  assert.match(page, /create\(id\.PLAYER\)/);
  assert.match(page, /writeFileSync/);
  assert.match(page, /rmSync/);
  assert.doesNotMatch(page, /\basync\s+|\bawait\b|\bPromise\./);
  assert.ok(fs.existsSync(path.join(root, appRoot, 'assets/gt.r/image/logo.png')));
  assert.ok(fs.existsSync(path.join(root, appRoot, 'assets/gt.r/icon.png')));
});

test('closing the watch app never auto-sends an unfinished recording', () => {
  const stopStart = page.indexOf('this.state.recorder.event.STOP')
  const stopEnd = page.indexOf('this.state.player.addEventListener', stopStart)
  const stopHandler = page.slice(stopStart, stopEnd)
  assert.ok(stopHandler.includes('if (this.state.destroying)'))
  assert.ok(stopHandler.includes('rmSync({ path: RECORD_FILE })'))
  assert.ok(page.includes('this.state.destroying = true'))
})

test('watch shows connection only until voice services are ready, then reveals the logo', () => {
  assert.ok(page.includes('this.state.logoArc.setProperty(hmUI.prop.VISIBLE, false)'));
  assert.ok(page.includes('this.state.logoInnerArc.setProperty(hmUI.prop.VISIBLE, false)'));
  assert.ok(page.includes('this.state.logoImage.setProperty(hmUI.prop.VISIBLE, false)'));
  assert.ok(page.includes('this.state.logoImage.setProperty(hmUI.prop.VISIBLE, true)'));
  assert.ok(page.includes('this.state.connectionRetryTimer = setTimeout'));
  assert.ok(page.includes('}, 5000)'));
  assert.ok(page.includes('if (this.state.destroying) return'));
  assert.ok(page.includes("this.setStatus('Connexion à Elunea…')"));
  assert.ok(side.includes("req.method === 'CHECK_CONNECTION'"));
  assert.ok(side.includes('watch_device_status'));
  assert.ok(aiGateway.includes('action==="watch_device_status"'));
  assert.ok(aiGateway.includes('voiceInputAvailable:transcriptionReady'));
  assert.ok(aiGateway.includes('voiceOutputAvailable:ttsReady'));
  assert.ok(aiGateway.includes('ready:transcriptionReady&&ttsReady'));
  assert.ok(page.includes('if (!payload.voiceInputAvailable)'));
  assert.ok(page.includes('if (!payload.voiceOutputAvailable)'));
  assert.ok(page.includes('this.state.statusText.setProperty(hmUI.prop.VISIBLE, Boolean(value))'));
});

test('watch-to-phone transfer is chunked and checked before upload', () => {
  assert.match(page, /method: 'VOICE_BEGIN'/);
  assert.match(page, /method: 'VOICE_CHUNK'/);
  assert.match(page, /method: 'VOICE_END'/);
  assert.match(page, /MAX_AUDIO_BYTES = 450000/);
  assert.match(side, /expectedChunks/);
  assert.match(side, /index !== session\.receivedChunks/);
  assert.match(side, /cleanupSessions/);
  assert.match(side, /session\.byteLength/);
  assert.match(side, /mimeType: 'audio\/ogg'/);
  assert.match(side, /x-elunea-device-token/);
  assert.match(side, /watch_voice_turn/);
  assert.match(side, /VOICE_AUDIO_CHUNK/);
});

test('watch pairing uses a one-time device token, not a Supabase session key', () => {
  assert.match(settings, /eluneaWatchDeviceToken/);
  assert.match(settings, /maxLength: 64/);
  assert.match(deviceGateway, /action==="pair_watch"/);
  assert.match(deviceGateway, /token_hash:await hash\(token\)/);
  assert.match(migration, /amazfit-cheetah-round/);
  assert.match(aiGateway, /authWatchDevice/);
  assert.match(aiGateway, /data\.board_type!==?"amazfit-cheetah-round"/);
  assert.match(aiGateway, /eq\("token_hash",tokenHash\)/);
});


test('Elunea exposes a session-protected pairing portal and caches it offline', () => {
  assert.match(html, /id="amazfitWatchCard"/);
  assert.ok(html.includes('href="./amazfit.html"'));
  assert.match(portal, /action: 'pair_watch'/);
  assert.match(portal, /action: 'list'/);
  assert.match(portal, /action: 'remove'/);
  assert.match(portal, /getSession\(\)/);
  assert.match(portal, /writeText\(token\)/);
  assert.doesNotMatch(portal, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.ok(sw.includes("'./amazfit.html'"));
  assert.match(privacy, /12 secondes/);
  assert.match(privacy, /hash SHA-256/);
});

test('voice-only gateway transcribes and answers via existing free routes', () => {
  assert.match(aiGateway, /action==="watch_voice_turn"/);
  assert.match(aiGateway, /geminiTranscribe\(device\.user_id/);
  assert.match(aiGateway, /chat\(device\.user_id/);
  assert.match(aiGateway, /CARTESIA_FREE_TIER_CONFIRMED/);
  assert.match(aiGateway, /ttsAvailable:Boolean\(audio\)/);
  assert.match(aiGateway, /slice\(0,360\)/);
  assert.match(aiGateway, /length<=600000/);
  assert.match(aiGateway, /const FREE_ONLY_DISABLED_ACTIONS/);
  assert.match(config, /\[functions\.ai-gateway-v13\]\s+verify_jwt = false/);
  assert.match(aiGateway, /const user=await auth\(req\)/);
  assert.match(aiGateway, /async function auth\(req:Request\)/);
});

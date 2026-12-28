'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const appRoot = 'apps/amazfit-cheetah-round/';
const manifest = JSON.parse(read(appRoot + 'app.json'));
const pkg = JSON.parse(read(appRoot + 'package.json'));
const page = read(appRoot + 'page/home/index.page.js');
const side = read(appRoot + 'app-side/index.js');
const settings = read(appRoot + 'setting/index.js');
const aiGateway = read('supabase/functions/ai-gateway-v13/index.ts');
const privacy = read(appRoot + 'PRIVACY.md');

test('Zepp manifest is targeted at Amazfit Cheetah Round API 3.6', () => {
  assert.equal(manifest.configVersion, 'v3');
  assert.equal(manifest.runtime.apiVersion.minVersion, '3.6');
  assert.equal(manifest.runtime.apiVersion.compatible, '3.6');
  assert.equal(manifest.runtime.apiVersion.target, '3.6');
  assert.ok(manifest.targets.gt.platforms.some(p => p.deviceSource === 8192257 && p.st === 'r' && p.sr === 'w454'));
  assert.ok(manifest.targets.gt.platforms.some(p => p.deviceSource === 8192256 && p.st === 'r' && p.sr === 'w454'));
  assert.ok(manifest.permissions.includes('device:os.local_storage'));
});

test('preview-compatible ZML version is pinned exactly', () => {
  assert.equal(pkg.dependencies['@zeppos/zml'], '0.0.43');
});

test('account login and account creation happen on the watch', () => {
  assert.match(page, /AUTH_SIGN_IN/);
  assert.match(page, /AUTH_SIGN_UP/);
  assert.match(page, /submitAuth\(true\)/);
  assert.match(page, /submitAuth\(false\)/);
  assert.match(page, /new LocalStorage\(\)/);
  assert.match(page, /setItem\('eluneaRefreshToken'/);
  assert.match(page, /removeItem\('eluneaRefreshToken'/);
  assert.match(page, /AUTH_REFRESH/);
  assert.match(page, /restoreSession\(\)/);
  assert.match(page, /AUTH_LOGOUT/);
  assert.doesNotMatch(page, /setItem\(['"](?:password|eluneaPassword)/i);
  assert.doesNotMatch(page, /eluneaWatchDeviceToken|pair_watch|device-token/i);
});

test('companion relays login and refresh requests without storing credentials', () => {
  assert.match(side, /AUTH_SIGN_IN/);
  assert.match(side, /AUTH_SIGN_UP/);
  assert.match(side, /AUTH_REFRESH/);
  assert.match(side, /AUTH_LOGOUT/);
  assert.match(side, /\/token\?grant_type=password/);
  assert.match(side, /\/token\?grant_type=refresh_token/);
  assert.match(side, /\/signup/);
  assert.match(side, /apikey: SUPABASE_PUBLIC_KEY/);
  assert.doesNotMatch(side, /settingsLib|eluneaWatchDeviceToken|x-elunea-device-token/);
  assert.doesNotMatch(side, /localStorage|setItem\(/);
});

test('watch renews its session automatically after reopening and before requests', () => {
  assert.match(page, /restoreSession\(\)/);
  assert.match(page, /ensureSession\(\)/);
  assert.match(page, /this\.state\.storage\.setItem\('eluneaRefreshToken'/);
  assert.match(page, /this\.state\.storage\.removeItem\('eluneaRefreshToken'/);
  assert.match(page, /refreshToken: this\.state\.refreshToken/);
  assert.match(page, /expiresAt > Date\.now\(\) \+ 60000/);
});

test('watch voice flow stops at editable transcription before chat submission', () => {
  assert.ok(page.includes("src: 'image/logo.png'"));
  assert.match(page, /this\.state\.widgets\.logoImage\.addEventListener/);
  assert.match(page, /setLogoMode\('listening'\)/);
  assert.match(page, /setLogoMode\('thinking'\)/);
  assert.match(page, /MAX_RECORD_MS = 12000/);
  assert.match(page, /create\(id\.RECORDER\)/);
  assert.match(page, /codec\.OPUS/);
  assert.match(page, /method: 'VOICE_BEGIN'/);
  assert.match(page, /method: 'VOICE_CHUNK'/);
  assert.match(page, /method: 'VOICE_END'/);
  assert.match(page, /showTranscript\(\)/);
  assert.match(page, /this\.state\.transcript = String\(payload\.transcript\)/);
  assert.match(page, /openKeyboard\('transcript'\)/);
  assert.match(page, /handleKey\(key\)/);
  assert.match(page, /method: 'AI_CHAT'/);
  assert.match(page, /showReply\(\)/);
  assert.match(page, /this\.setStatus\('Écoute… touche le logo pour arrêter'\)/);
  assert.doesNotMatch(page, /watch_voice_turn|pair_watch|eluneaWatchDeviceToken/);
  assert.doesNotMatch(page, /\basync\s+|\bawait\b/);
});

test('on-watch keyboard supports correction characters and does not rely on API 4.x keyboard', () => {
  assert.match(page, /createKeyboardKeys/);
  assert.match(page, /'é', 'è', 'à', 'ç', 'ù'/);
  assert.match(page, /__BACK__/);
  assert.match(page, /__DONE__/);
  assert.doesNotMatch(page, /SMART_KEYBOARD|createKeyboard\(/);
  assert.match(manifest.runtime.apiVersion.target, /^3\./);
});

test('companion sends the audio clip for Gemini transcription and edited text for chat', () => {
  assert.match(side, /action: 'gemini_stt'/);
  assert.match(side, /action: 'chat'/);
  assert.match(side, /Authorization: 'Bearer ' \+ accessToken/);
  assert.match(side, /mimeType: 'audio\/ogg'/);
  assert.match(side, /messages: \[\{ role: 'user', content: text \}\]/);
  assert.doesNotMatch(side, /cartesia|watch_voice_turn|x-elunea-device-token/);
  assert.match(aiGateway, /action==="gemini_stt"/);
  assert.match(aiGateway, /action==="chat"/);
  assert.match(aiGateway, /async function geminiTranscribe/);
  assert.match(aiGateway, /async function chat/);
});

test('application does not store a chat history or the spoken transcript on the watch', () => {
  assert.doesNotMatch(page, /setItem\(['"](?:history|messages|transcript|reply)/i);
  assert.match(privacy, /Le mot de passe n'est pas enregistré/);
  assert.match(privacy, /jeton de renouvellement de session/);
  assert.match(privacy, /ne crée pas d'historique de conversations/);
});

test('phone settings no longer ask the user to paste a pairing token', () => {
  assert.match(settings, /directement sur la montre/);
  assert.doesNotMatch(settings, /TextInput|eluneaWatchDeviceToken|jeton d’appairage|Générer un jeton/i);
});

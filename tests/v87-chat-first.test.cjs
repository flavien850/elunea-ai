'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const app = read('elunea-v14.js');
const puter = read('elunea-v41-puter-provider.js');
const providerSetup = read('elunea-v78-auto-sync-ai-provider-status.js');
const css = read('elunea-v87-chat-first.css');
const wizard = read('elunea-v40-ai-install-wizard.js');
const sw = read('sw.js');
const help = read('aide.html');
const privacy = read('donnees.html');
const gateway = read('supabase/functions/ai-gateway-v13/index.ts');
const arduinoConversation = read('elunea-v75-arduino-conversation.js');
const agentOrchestrator = read('elunea-v45-agent-orchestrator.js');
const guidedArduino = read('elunea-v71-guided-mode.js');
const codeReview = read('elunea-v14-research.js');

test('opens on the approved ELUNEA home with persistent Chat and Programmer available', () => {
  assert.match(html, /<section class="screen active" id="screen-overview">/);
  assert.match(html, /<section class="screen" id="screen-chat">/);
  assert.match(html, /elunea-v95-ui\.js\?v=95\.0/);
  assert.match(html, /elunea-v95-ui\.css\?v=95\.0/);
  assert.match(html, /data-view="atelier"/);
  assert.match(read('elunea-v95-ui.js'), /Bonjour, que souhaites-tu faire/);
  assert.match(read('elunea-v95-ui.js'), /data-view="chat"/);
  assert.match(read('elunea-v95-ui.js'), /data-view="studio"/);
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

test('V90 zero-cost AI router keeps the chat-first onboarding flow and refreshes provider assets', () => {
  assert.match(html, /name="elunea-build-current" content="v95-elunea-approved-home/);
  assert.match(html, /name="elunea-build-v90" content="v90-zero-cost-ai-router"/);
  assert.match(html, /elunea-v14\.js\?v=90\.0/);
  assert.match(html, /elunea-v41-puter-provider\.js\?v=90\.0/);
  assert.match(html, /elunea-v78-auto-sync-ai-provider-status\.js\?v=90\.0/);
  assert.match(html, /elunea-v72-guided-chat\.js\?v=90\.0/);
  assert.doesNotMatch(html, /js\.puter\.com\/v2/);
  assert.match(sw, /elunea-v90-zero-cost-ai-router/);
  assert.match(sw, /elunea-v41-puter-provider\.js\?v=90\.0/);
  assert.match(sw, /elunea-v78-auto-sync-ai-provider-status\.js\?v=90\.0/);
  assert.match(sw, /elunea-v72-guided-chat\.js\?v=90\.0/);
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


test('V88 final answers require a structured six-point independent review', () => {
  assert.match(gateway, /request_alignment:\["passed","issues_found"\]/);
  assert.match(gateway, /safety:\["passed","issues_found"\]/);
  assert.match(gateway, /if\(!Array\.isArray\(parsed\.critical_issues\)/);
  assert.match(gateway, /function hasStableModelIdentity\(/);
  assert.ok(gateway.includes("primaryRequestedModel:string|undefined"));
  assert.match(gateway, /primaryRequestedModel=fallbackModel/);
  assert.ok(gateway.includes('const numericEvidence=hasNumericEvidence(messages,draft,report.finalAnswer)'));
  assert.match(gateway, /originalCodeBlocks\.length>0&&reviewedCodeBlocks\.length===0/);
  assert.ok(gateway.includes('const primaryModelId=primaryRequestedModel||String(primary.model||"")'));
  assert.match(gateway, /hasStableModelIdentity\(primaryProvider,primaryModel\)/);
  assert.match(gateway, /Résultats des six contrôles/);
  assert.match(gateway, /async function reviewDraft\(userId:string,messages:any\[\],draft:string,reviewer:any,primaryProvider:string,primaryModel:string\)/);
  assert.match(gateway, /import \{[^}]*runDeterministicAnswerChecks[^}]*\} from "\.\/answer-verifier\.js"/);
  assert.match(gateway, /runDeterministicAnswerChecks\(questionText,draft\)/);
  assert.match(gateway, /runDeterministicAnswerChecks\(questionText,report\.finalAnswer\)/);
  assert.match(gateway, /if\(!deterministicAfter\.ok\)/);
  assert.match(gateway, /deterministicChecks:deterministicAfter\.checks/);
  assert.match(gateway, /if\(!independent\)return \{text:incompleteDraftText\(messages,draft\),verification:\{status:"incomplete"/);
  assert.match(gateway, /function incompleteDraftText\(_messages:any\[\],_draft:string\)/);
  assert.match(gateway, /function hasNumericEvidence\(messages:any\[\],draft:string,answer=""\)/);
  assert.match(gateway, /function classify\(messages:any\[\]\)/);
  assert.match(gateway, /hasNumericEvidence\(messages,draft,report\?\.finalAnswer\)/);
  assert.match(gateway, /function shouldSuspendForReview\(messages:any\[\],draft:string,report:any\)/);
  assert.match(gateway, /if\(checks\.request_alignment!=="passed"\)return true/);
  assert.match(gateway, /if\(checks\.factual_support!=="passed"\)return true/);
  assert.match(gateway, /if\(checks\.safety!=="passed"\)return true/);
  assert.match(gateway, /if\(checks\.internal_consistency!=="passed"\)return true/);
  assert.match(gateway, /if\(checks\.uncertainty!=="passed"\)return true/);
  assert.match(gateway, /numericEvidence&&checks\.numbers_units!=="passed"/);
  assert.match(gateway, /report\?\.reviewStatus==="uncertain"/);
  assert.match(gateway, /report\.criticalIssues\.length>0/);
  assert.match(gateway, /Aucun brouillon non vérifié n'est affiché/);
  assert.doesNotMatch(gateway.slice(gateway.indexOf('function shouldSuspendForReview('),gateway.indexOf('function parseReviewReport(')), /if\(!restricted\)return false/);
  assert.match(gateway, /Le contrôle des nombres est obligatoire dès que la demande/);
  assert.match(gateway, /if\(shouldSuspendForReview\(messages,draft,report\)\)/);
  assert.match(gateway, /Aucun brouillon non vérifié n'est affiché/);

  assert.match(gateway, /Aucun nouvel appel n'est effectué vers le même modèle/);
  assert.match(gateway, /const reviewed=await reviewDraft\(userId,messages,primary\.text,reviewer,primary\.provider,primaryModelId\)/);
  assert.match(gateway, /if\(!report\)return \{text:incompleteDraftText\(messages,draft\),verification:\{status:"incomplete"/);
  assert.match(gateway, /status:caveats\?"reviewed_with_caveats":"cross_checked"/);
  assert.match(gateway, /const codeNotExecuted=classify\(messages\)==="coding"/);
  assert.match(gateway, /il n'a pas été compilé ni exécuté/);
  assert.match(app, /message\.verificationNote \? `<div class="tiny-note verification-note" role="note">/);
});

test('V88 recognizes common programming languages and tools as coding requests', () => {
  for (const language of ['typescript','python','bash','rust','kotlin','react','docker','terminal']) {
    assert.ok(gateway.includes(language), 'missing coding classifier coverage for '+language);
  }
  assert.match(gateway, /function classify\(messages:any\[\]\)/);
  assert.match(gateway, /program\(\?:me\|ming\|mer\|mation\)/);
});

test('V89 high-impact/current answers and unverified links fail closed', () => {
  assert.match(gateway, /classifyAnswerRisk, runDeterministicAnswerChecks/);
  assert.match(gateway, /if\(risk\.highImpact\|\|risk\.currentInformation\)/);
  assert.match(gateway, /La passerelle ne dispose pas d'une recherche Web ni d'une validation indépendante auprès d'une source officielle/);
  assert.match(gateway, /if\(unverifiedLinks\.length\)/);
  assert.match(gateway, /Aucun lien externe non vérifié n'est présenté comme source/);
  assert.match(gateway, /if\(!FREE_ONLY_PROVIDER_IDS\.has\(id\)\)/);
});

test('V88 every answer is blocked unless all six independent checks pass', () => {
  const guard = gateway.slice(gateway.indexOf('function shouldSuspendForReview('), gateway.indexOf('function parseReviewReport('));
  assert.match(gateway, /Réponse suspendue : un contrôle obligatoire a échoué ou une validation externe est requise/);
  for (const check of ['request_alignment','factual_support','safety','internal_consistency','uncertainty']) {
    assert.ok(guard.includes('checks.'+check+'!=="passed"'));
  }
  assert.match(guard, /numericEvidence&&checks\.numbers_units!=="passed"/);
  assert.match(gateway, /if\(!independent\)return \{text:incompleteDraftText\(messages,draft\),verification:\{status:"incomplete"/);
});

test('V88 review failures and missing synthesis are disclosed, not certified', () => {
  assert.match(gateway, /La conclusion finale n'a pas pu être produite/);
  assert.match(gateway, /les contributions individuelles ne bénéficient pas d'une relecture finale indépendante/i);
  assert.match(gateway, /Le second contrôle a échoué/);
  assert.match(app, /Elunea · contrôle incomplet/);
  assert.match(app, /Contrôle incomplet/);
});

test('V90 chat, team and synthesis stay on an explicit six-provider zero-spend allowlist', () => {
  assert.match(gateway, /const FREE_ONLY_PROVIDER_IDS = new Set\(\["openrouter","aihorde","gemini","groq","cloudflare","cohere"\]\)/);
  const callStart = gateway.indexOf('async function call(');
  const call = gateway.slice(callStart, gateway.indexOf('\nasync function callWithFallback(', callStart));
  const reserve = gateway.slice(gateway.indexOf('async function reserve('), gateway.indexOf('function plain(',gateway.indexOf('async function reserve(')));
  assert.match(call, /if\(!FREE_ONLY_PROVIDER_IDS\.has\(id\)\)/);
  assert.match(call, /endsWith\(":free"\)/);
  assert.match(call, /Number\(pricing\.prompt\)!==0/);
  assert.match(call, /Number\(pricing\.completion\)!==0/);
  const config = gateway.slice(gateway.indexOf('function config(){'), gateway.indexOf('async function auth(req:Request)'));
  assert.match(config, /GROQ_FREE_PLAN_CONFIRMED/);
  assert.match(config, /GROQ_NO_PAYMENT_METHOD_CONFIRMED/);
  assert.match(config, /CLOUDFLARE_WORKERS_FREE_CONFIRMED/);
  assert.match(config, /CLOUDFLARE_NO_BILLING_LINKED_CONFIRMED/);
  assert.match(config, /GEMINI_NO_BILLING_ACCOUNT_CONFIRMED/);
  assert.match(config, /COHERE_NO_PAYMENT_METHOD_CONFIRMED/);
  assert.match(reserve, /if\(!FREE_ONLY_PROVIDER_IDS\.has\(id\)\)/);
  const analysis = gateway.slice(gateway.indexOf('async function analysis('), gateway.indexOf('async function team('));
  const team = gateway.slice(gateway.indexOf('async function team('), gateway.indexOf('async function pingpong('));
  const debate = gateway.slice(gateway.indexOf('async function pingpong('), gateway.indexOf('function providerOwner('));
  assert.match(analysis, /const synthesisIds=ids/);
  assert.match(team, /const roleProviders=Array\.from\(new Set\(roleTargets\.map/);
  assert.match(team, /const roleIds=roleProviders\.filter\(id=>id!==\"aihorde\"\)/);
  assert.match(team, /const hordeLimited=roleProviders\.includes\(\"aihorde\"\)&&roleIds\.length<2/);
  assert.match(debate, /roleIds=ids\.filter\(id=>id!==\"aihorde\"\)/);
  assert.match(team, /const roleLimit=hordeLimited\?\(roleIds\.length===0\?2:3\):Math\.min\(8,Math\.max\(1,singleProviderLimit-3\)\)/);
  assert.match(team, /Tu es Elunea, l'unique coordinateur et chef de projet/);
  assert.match(team, /Promise\.all\(agents\.map/);
  assert.match(team, /const preferredSynthesisTargets=roleTargets\.filter/);
  assert.doesNotMatch(analysis+team+debate, /c\.nvidia\s*\?\s*"nvidia"|providerPreference\s*\?\s*body\.providerPreference/);
});

test('V93 reserves AI Horde quota using only providers with live compatible models', () => {
  assert.match(gateway, /const hordeLimit=Math\.min\(3,Math\.max\(0,8-targets\.length\)\)/);
  assert.match(gateway, /openRouterLimit=ids\.includes\("aihorde"\)\?2:4/);
  assert.match(gateway, /roleProviders=Array\.from\(new Set\(roleTargets\.map/);
  assert.match(gateway, /roleIds=roleProviders\.filter\(id=>id!==\"aihorde\"\)/);
  assert.match(gateway, /hordeLimited=roleProviders\.includes\(\"aihorde\"\)&&roleIds\.length<2/);
  assert.match(gateway, /specialistPool=liveTargets\.filter\(\(target:any\)=>ids\.includes\(target\.provider\)\)/);
  assert.match(gateway, /target\.provider!==\"aihorde\"\?specialistTargets\.find/);
  assert.match(gateway, /A-Za-z0-9._-\]\{2,159\}/);
  assert.match(gateway, /const roleLimit=hordeLimited\?\(roleIds\.length===0\?2:3\):Math\.min\(8,Math\.max\(1,singleProviderLimit-3\)\)/);
  assert.match(gateway, /coordinateur final et assembleur/);
  assert.match(gateway, /distinctModelsUsed/);
  assert.match(gateway, /agents=\(body\.participants\|\|\[\]\)\.slice\(0,hordeLimited\?2:4\)/);
  assert.match(gateway, /const maxRounds=hordeLimited\?1:\(roleIds\.length===2\?2:3\)/);
  assert.match(gateway, /AI Horde/);
  assert.match(gateway, /Les spécialistes sont distribués en priorité aux fournisseurs gratuits configurés/);
  assert.match(gateway, /Le débat utilise d’abord les fournisseurs configurés autres qu'AI Horde/);
});

test('V88 keeps original user wording unless prompt refinement is explicitly enabled', () => {
  assert.match(html, /id="chatPromptOptimize" type="checkbox"/);
  assert.doesNotMatch(html, /id="chatPromptOptimize"[^>]*checked/);
  assert.match(html, /désactivée par défaut pour conserver ta formulation/);
});


test('V88 privacy and help pages disclose the second model and its limitations', () => {
  assert.match(privacy, /brief utile peut être transmis au coordinateur, puis aux spécialistes/);
  assert.match(privacy, /modèle de relecture distinct lorsque celui-ci est disponible/);
  assert.match(privacy, /modèle de relecture distinct/);
  assert.match(privacy, /pas une recherche indépendante sur le Web/);
  assert.match(help, /Elunea est le coordinateur unique/);
  assert.match(help, /relecture à un modèle distinct lorsqu’il est disponible/);
  assert.match(help, /six points/);
  assert.match(help, /second contrôle automatique vérifie aussi les calculs simples/);
  assert.match(help, /si un défaut déterministe reste présent, la réponse est suspendue/);
  assert.match(help, /ne garantit jamais l.absence d.erreur/);
  assert.match(help, /demandes dépendantes de l’actualité sont suspendues si la recherche ne permet pas d’extraire au moins deux pages HTTPS/);
  assert.match(privacy, /les sujets à fort impact ou dépendants de l’actualité sont suspendus/);
  assert.match(privacy, /liens externes que la passerelle n’a pas réellement ouverts et validés ne sont pas présentés comme références/);
});

test('V88 chat mode labels its second review accurately', () => {
  assert.match(html, /Solo IA \+ relecture IA \(si disponible\)/);
  assert.match(gateway, /AI Horde participe au routage : jusqu’à 3 analyses gratuites sont conservées/);
});


test('V90 provider status exposes only the configured zero-spend routes and blocks paid media', () => {
  assert.match(gateway, /providers\[id\]=FREE_ONLY_PROVIDER_IDS\.has\(id\)&&!!c\[id\]/);
  assert.match(gateway, /freeOnly:true,paidProvidersDisabled:true,paidFallbacksDisabled:true/);
  assert.match(gateway, /freeTierProviders:\["openrouter","aihorde","gemini","groq","cloudflare","cohere"\]/);
  assert.match(gateway, /geminiFreeMedia:\{transcription:!!c\.gemini\?\.transcription/);
  assert.match(gateway, /elevenlabsVoice:\{configured:false,ownerAllowed:false,ready:false/);
  assert.match(gateway, /cartesiaTts:\{configured:false,ownerAllowed:false,freeTierConfirmed:false,ready:false,disabled:true/);
  assert.match(gateway, /tripo3d:\{configured:false,ownerAllowed:false,ready:false,disabled:true/);
  assert.match(gateway, /runwayMedia:\{configured:false,ownerAllowed:false,ready:false/);
  assert.match(gateway, /meshy3d:\{configured:false,ownerAllowed:false,ready:false/);
  assert.match(gateway, /falMedia:\{configured:false,ownerAllowed:false,ready:false/);
  assert.match(gateway, /replicateMedia:\{configured:false,ownerAllowed:false,ready:false/);
});

test('V90 Puter is absent from the zero-spend chat and never receives a model request', () => {
  assert.match(puter, /Puter est désactivé dans le mode zéro dépense/);
  assert.doesNotMatch(puter, /window\.puter\.ai\.chat\(messages, false/);
  assert.doesNotMatch(html, /js\.puter\.com\/v2/);
  assert.doesNotMatch(app, /window\.eluneaPuterChat\(/);
  assert.doesNotMatch(app, /sourceProvider:'puter'/);
  assert.match(app, /selectedProvider='auto'/);
  assert.match(app, /providerPreference:selectedProvider,freeOnly:true/);
});

test('V90 prepares paid providers one at a time without collecting keys or activating billing', () => {
  assert.match(providerSetup, /Installer les IA payantes — une par une/);
  assert.match(providerSetup, /paidProviders = \[/);
  assert.match(providerSetup, /v78PaidProviderChoice/);
  assert.match(providerSetup, /v78PaidProviderDashboard/);
  assert.match(providerSetup, /Aucun appel payant n’est autorisé par cette sélection/);
  assert.match(providerSetup, /la clé sera ajoutée directement dans Supabase Secrets/);
  assert.match(providerSetup, /INSTALLER_LES_IA_PAYANTES_ELUNEA\.md/);
  assert.match(providerSetup, /OPENAI_API_KEY/);
  assert.match(providerSetup, /ANTHROPIC_API_KEY/);
  assert.doesNotMatch(providerSetup, /inputType=['"]password['"]/);
  assert.doesNotMatch(providerSetup, /type=['"]password['"]/);
});

test('V90 collective reasoning uses eight distinct review missions and reconciles disagreements', () => {
  const analysis = gateway.slice(gateway.indexOf('async function analysis('), gateway.indexOf('async function team('));
  assert.match(analysis, /name:"Interprète du besoin"/);
  assert.match(analysis, /name:"Architecte de solution"/);
  assert.match(analysis, /name:"Auditeur contradicteur"/);
  assert.match(analysis, /name:"Vérificateur factuel"/);
  assert.match(analysis, /name:"Contrôleur numérique"/);
  assert.match(analysis, /name:"Expert technique"/);
  assert.match(analysis, /name:"Explorateur d'alternatives"/);
  assert.match(analysis, /name:"Contrôleur sécurité et qualité"/);
  assert.match(analysis, /matrice courte des convergences, désaccords et éléments manquants/);
  assert.match(analysis, /n.invente pas de consensus/);
  assert.match(analysis, /reviewDraft\(userId,messages,synthesis/);
});


test('V88 collective modes only display independently reviewed final syntheses', () => {
  const analysis = app.slice(app.indexOf("} else if(mode==='analysis')"), app.indexOf("} else if(mode==='team')"));
  const team = app.slice(app.indexOf("} else if(mode==='team')"), app.indexOf("} else if(mode==='pingpong')"));
  const debate = app.slice(app.indexOf("} else if(mode==='pingpong')"), app.indexOf("    addTask(`Conversation · ${mode}`"));
  for (const section of [analysis,team,debate]) {
    assert.match(section, /verifiedFinal=!!result\.synthesis/);
    assert.match(section, /cross_checked','reviewed_with_caveats/);
  }
  assert.doesNotMatch(analysis+team+debate, /for\(const (?:output|turn) of result\.(?:outputs|turns)\|\|\[\]\) addMessage/);
  assert.match(analysis, /Aucune contribution individuelle non vérifiée n’est affichée/);
  assert.match(team, /contributions brutes ne sont pas affichées/);
  assert.match(debate, /tours bruts ne sont pas affichés/);
});

test('V88 frontend fails closed when verification metadata is missing', () => {
  assert.match(app, /const verificationReady=\['cross_checked','reviewed_with_caveats'\]/);
  assert.match(app, /const displayedAnswer=!verificationReady\?/);
  assert.doesNotMatch(app, /const requiresReview=/);
  assert.match(app, /Aucun brouillon non vérifié n’est affiché/);
  assert.match(app, /Réponse suspendue : le contrôle obligatoire est absent ou incomplet/);
  assert.match(app, /Contrôle incomplet : la passerelle n’a pas renvoyé de rapport de vérification/);
  assert.match(app, /const cards=verificationPassed\?\[\{title:'Elunea · Conclusion contrôlée'/);
  assert.match(app, /const cards=verificationPassed\?\[\{title:'Elunea · Synthèse contrôlée'/);
  assert.doesNotMatch(app, /const cards=\(result\.outputs\|\|\[\]\)\.map\(out=>/);
  assert.doesNotMatch(app, /for\(const entry of \(mode==='pingpong'/);
});
test('V88 specialised tools require reviewed final answers before displaying or acting', () => {
  assert.match(arduinoConversation, /function verifiedResponseText\(result, purpose\)/);
  assert.equal((arduinoConversation.match(/verifiedResponseText\(result,/g)||[]).length,4);
  assert.match(agentOrchestrator, /function hasVerifiedAnswer\(result\)/);
  assert.match(agentOrchestrator, /function requireVerifiedChatText\(result,purpose\)/);
  assert.match(agentOrchestrator, /function analysisText\(result\)/);
  assert.match(agentOrchestrator, /requireVerifiedChatText\(result,'le résumé du segment'\)/);
  assert.match(agentOrchestrator, /var finalText=analysisText\(final\)\.trim\(\)/);
  assert.match(guidedArduino, /const verificationReady = \['cross_checked','reviewed_with_caveats'\]/);
  assert.match(guidedArduino, /aucune réponse non vérifiée ne peut piloter la conception Arduino/);
  assert.match(codeReview, /const verificationReady=\['cross_checked','reviewed_with_caveats'\]/);
  assert.match(codeReview, /aucune analyse de code non vérifiée ne sera affichée/);
  assert.doesNotMatch(codeReview, /\(result\.outputs\|\|\[\]\)\.filter/);
});


test('V91 creation synthesis receives the original brief, all specialist reports and file constraints', () => {
  const start = gateway.indexOf('async function team(');
  const end = gateway.indexOf('async function pingpong(', start);
  const team = gateway.slice(start, end);
  assert.match(team, /originalRequest=messages\.map/);
  assert.match(team, /body\.system/);
  assert.match(team, /roleReports=good\.map/);
  assert.match(team, /MISSION DE SYNTHÈSE ET D'ASSEMBLAGE/);
  assert.match(team, /blocs de fichiers téléchargeables/);
  assert.match(team, /reviewDraft\(userId,messages,synthesis/);
});

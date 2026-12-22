import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("Supabase server secrets missing.");
const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
const CORS = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...CORS,"Content-Type":"application/json"}});
const META:Record<string,{name:string;daily:number;global:number}> = {
 nvidia:{name:"NVIDIA NIM",daily:60,global:60},
 cloudflare:{name:"Cloudflare Workers AI",daily:30,global:30},
 openrouter:{name:"OpenRouter Free",daily:40,global:40},
 groq:{name:"Groq",daily:30,global:30},
 sambanova:{name:"SambaNova",daily:20,global:20},
 gemini:{name:"Gemini",daily:30,global:30},
 cohere:{name:"Cohere",daily:20,global:20},
 aihorde:{name:"AI Horde",daily:5,global:5},
 openai:{name:"OpenAI",daily:10,global:20},
 anthropic:{name:"Anthropic Claude",daily:10,global:20},
 mistral:{name:"Mistral AI",daily:10,global:20},
 deepseek:{name:"DeepSeek",daily:10,global:20},
 xai:{name:"xAI Grok",daily:10,global:20},
 cerebras:{name:"Cerebras Inference",daily:10,global:20},
 fireworks:{name:"Fireworks AI",daily:10,global:20},
 together:{name:"Together AI",daily:10,global:20},
 deepinfra:{name:"DeepInfra",daily:10,global:20},
 perplexity:{name:"Perplexity",daily:10,global:20},
 openrouter_paid:{name:"OpenRouter Premium",daily:10,global:20},
 huggingface:{name:"Hugging Face Inference",daily:10,global:20},
 novita:{name:"Novita AI",daily:10,global:20},
 runway:{name:"Runway Dev · image / vidéo / 3D",daily:3,global:20},
 meshy:{name:"Meshy · génération 3D",daily:3,global:20},
 elevenlabs:{name:"ElevenLabs · voix / transcription",daily:10,global:30}
};
const PROVIDER_SETUP:Record<string,{category:string;requiredSecrets:string[];note:string;integrated:boolean}> = {
 nvidia:{category:"multimodal",requiredSecrets:["NVIDIA_API_KEY","NVIDIA_FAST_MODEL","NVIDIA_ANALYSIS_MODEL","NVIDIA_FREE_CONFIRMED"],note:"Essai NVIDIA NIM : utiliser uniquement un modèle et une route explicitement autorisés sans facturation.",integrated:true},
 cloudflare:{category:"multimodal",requiredSecrets:["CLOUDFLARE_API_TOKEN","CLOUDFLARE_ACCOUNT_ID","CLOUDFLARE_MODEL","CLOUDFLARE_FREE_CONFIRMED"],note:"10 000 Neurons/jour gratuits ; au-delà, les requêtes s'arrêtent en Free. Certains modèles sont payants.",integrated:true},
 openrouter:{category:"text",requiredSecrets:["OPENROUTER_API_KEY"],note:"Route openrouter/free uniquement ; modèles et limites gratuits variables, aucun fallback payant.",integrated:true},
 groq:{category:"text",requiredSecrets:["GROQ_API_KEY","GROQ_FREE_MODEL","GROQ_FREE_CONFIRMED"],note:"Free Developer : limites variables selon le modèle et l'organisation.",integrated:true},
 sambanova:{category:"text",requiredSecrets:["SAMBANOVA_API_KEY","SAMBANOVA_MODEL","SAMBANOVA_FREE_CONFIRMED"],note:"Free Tier sans moyen de paiement lié ; les modèles SambaCloud sont en Preview et destinés à l'évaluation.",integrated:true},
 gemini:{category:"multimodal",requiredSecrets:["GEMINI_API_KEY","GEMINI_MODEL","GEMINI_FREE_CONFIRMED"],note:"Texte et vision selon modèle Free Tier. Pour analyser PDF/audio/vidéo, ajouter aussi GEMINI_MULTIMODAL_CONFIRMED=true après vérification du modèle et du quota.",integrated:true},
 cohere:{category:"text",requiredSecrets:["COHERE_API_KEY","COHERE_MODEL","COHERE_FREE_CONFIRMED"],note:"Clé Trial gratuite, limitée à 1 000 appels par mois.",integrated:true},
 aihorde:{category:"community",requiredSecrets:[],note:"Réseau communautaire gratuit de bénévoles. Mode anonyme prêt à l'emploi ; priorité et délai dépendent des workers en ligne.",integrated:true},
 openai:{category:"multimodal",requiredSecrets:["OPENAI_API_KEY","OPENAI_MODEL","OPENAI_BILLING_CONFIRMED"],note:"Connecteur OpenAI officiel. Service facturé selon le modèle et les jetons ; activation seulement après confirmation explicite de facturation.",integrated:true},
 anthropic:{category:"multimodal",requiredSecrets:["ANTHROPIC_API_KEY","ANTHROPIC_MODEL","ANTHROPIC_BILLING_CONFIRMED"],note:"API Messages native Claude. Texte et raisonnement ; facturation selon le modèle et les jetons. Pas de route gratuite garantie.",integrated:true},
 mistral:{category:"multimodal",requiredSecrets:["MISTRAL_API_KEY","MISTRAL_MODEL","MISTRAL_BILLING_CONFIRMED"],note:"API Mistral officielle, modèles de texte et vision selon modèle. Activation payante explicitement confirmée.",integrated:true},
 deepseek:{category:"text",requiredSecrets:["DEEPSEEK_API_KEY","DEEPSEEK_MODEL","DEEPSEEK_BILLING_CONFIRMED"],note:"API DeepSeek compatible OpenAI, raisonnement et code selon modèle. Vérifier les prix et les données avant activation.",integrated:true},
 xai:{category:"multimodal",requiredSecrets:["XAI_API_KEY","XAI_MODEL","XAI_BILLING_CONFIRMED"],note:"API xAI/Grok compatible Chat Completions. Recherche et vision selon modèle ; routes payantes et options avancées non activées par défaut.",integrated:true},
 cerebras:{category:"text",requiredSecrets:["CEREBRAS_API_KEY","CEREBRAS_MODEL","CEREBRAS_BILLING_CONFIRMED"],note:"Inférence rapide Cerebras. Les essais/crédits ne sont pas un quota gratuit permanent ; confirmation de facturation obligatoire.",integrated:true},
 fireworks:{category:"multimodal",requiredSecrets:["FIREWORKS_API_KEY","FIREWORKS_MODEL","FIREWORKS_BILLING_CONFIRMED"],note:"Fireworks AI pour modèles open-weight, génération et raisonnement. Facturation à l'usage, verrouillée jusqu'à confirmation.",integrated:true},
 together:{category:"multimodal",requiredSecrets:["TOGETHER_API_KEY","TOGETHER_MODEL","TOGETHER_BILLING_CONFIRMED"],note:"Together AI, large catalogue de modèles open-source et options d'inférence. Facturation à l'usage, verrouillée jusqu'à confirmation.",integrated:true},
 deepinfra:{category:"multimodal",requiredSecrets:["DEEPINFRA_API_KEY","DEEPINFRA_MODEL","DEEPINFRA_BILLING_CONFIRMED"],note:"DeepInfra, catalogue étendu de modèles open-weight via API compatible OpenAI. Facturation selon modèle et jetons.",integrated:true},
 perplexity:{category:"text",requiredSecrets:["PERPLEXITY_API_KEY","PERPLEXITY_MODEL","PERPLEXITY_BILLING_CONFIRMED"],note:"Perplexity Orchestrator API pour recherche et réponses avec modèles routés. Vérifier les fonctions et prix du plan avant activation.",integrated:true},
 openrouter_paid:{category:"text",requiredSecrets:["OPENROUTER_PAID_API_KEY","OPENROUTER_PAID_MODEL","OPENROUTER_PAID_BILLING_CONFIRMED"],note:"Passerelle premium vers un grand catalogue de modèles. Séparée de la route gratuite openrouter/free ; facturation selon le fournisseur et le modèle.",integrated:true},
 huggingface:{category:"multimodal",requiredSecrets:["HF_TOKEN","HF_CHAT_MODEL","HF_BILLING_CONFIRMED"],note:"Hugging Face Inference Providers : modèles open-weight via route compatible OpenAI. Le fournisseur sous-jacent et ses tarifs dépendent du modèle.",integrated:true},
 novita:{category:"text",requiredSecrets:["NOVITA_API_KEY","NOVITA_MODEL","NOVITA_BILLING_CONFIRMED"],note:"Catalogue de modèles de chat et de code via API compatible OpenAI. Facturation et modèles variables selon le compte.",integrated:true},
 runway:{category:"multimodal",requiredSecrets:["RUNWAY_API_KEY","RUNWAY_ALLOWED_USER_ID","RUNWAY_BILLING_CONFIRMED"],note:"Runway Dev : une passerelle pour image, vidéo, audio et maillages 3D. Générations asynchrones facturées en crédits ; compte propriétaire uniquement.",integrated:true},
 meshy:{category:"multimodal",requiredSecrets:["MESHY_API_KEY","MESHY_ALLOWED_USER_ID","MESHY_BILLING_CONFIRMED"],note:"Meshy API v2 : texte/image vers modèle 3D, textures et exports GLB. Tâches facturées en crédits ; compte propriétaire uniquement.",integrated:true},
 elevenlabs:{category:"voice",requiredSecrets:["ELEVENLABS_API_KEY","ELEVENLABS_ALLOWED_USER_ID","ELEVENLABS_BILLING_CONFIRMED","ELEVENLABS_VOICE_ID"],note:"ElevenLabs : synthèse vocale multilingue et transcription Scribe. Facturation selon le plan, le modèle et les caractères/minutes ; compte propriétaire uniquement.",integrated:true}
};
function config(){
 const e=Deno.env, c:Record<string,any>={};
 const nk=e.get("NVIDIA_API_KEY");
 // NVIDIA is enabled only after the account owner confirms this key is on a no-billing/free route.
 if(nk&&e.get("NVIDIA_FREE_CONFIRMED")==="true")c.nvidia={key:nk,url:"https://integrate.api.nvidia.com/v1/chat/completions",fast:e.get("NVIDIA_FAST_MODEL")||"nvidia/nemotron-3.5-lightning-30b-a3b",analysis:e.get("NVIDIA_ANALYSIS_MODEL")||"nvidia/nemotron-3.5-super-vl-120b-a12b",vision:true};
 const cf=e.get("CLOUDFLARE_API_TOKEN");
 if(cf&&e.get("CLOUDFLARE_ACCOUNT_ID")&&e.get("CLOUDFLARE_MODEL")&&e.get("CLOUDFLARE_FREE_CONFIRMED")==="true")c.cloudflare={key:cf,url:"https://api.cloudflare.com/client/v4/accounts/"+e.get("CLOUDFLARE_ACCOUNT_ID")+"/ai/v1/chat/completions",model:e.get("CLOUDFLARE_MODEL")};
 const or=e.get("OPENROUTER_API_KEY");if(or)c.openrouter={key:or,url:"https://openrouter.ai/api/v1/chat/completions",model:"openrouter/free"};
 const orp=e.get("OPENROUTER_PAID_API_KEY"),orpModel=e.get("OPENROUTER_PAID_MODEL");if(orp&&orpModel&&e.get("OPENROUTER_PAID_BILLING_CONFIRMED")==="true")c.openrouter_paid={key:orp,url:"https://openrouter.ai/api/v1/chat/completions",model:orpModel};
 const hf=e.get("HF_TOKEN"),hfModel=e.get("HF_CHAT_MODEL");if(hf&&hfModel&&e.get("HF_BILLING_CONFIRMED")==="true")c.huggingface={key:hf,url:"https://router.huggingface.co/v1/chat/completions",model:hfModel};
 const nv=e.get("NOVITA_API_KEY"),nvModel=e.get("NOVITA_MODEL");if(nv&&nvModel&&e.get("NOVITA_BILLING_CONFIRMED")==="true")c.novita={key:nv,url:"https://api.novita.ai/openai/v1/chat/completions",model:nvModel};
 const rk=e.get("RUNWAY_API_KEY");if(rk&&e.get("RUNWAY_BILLING_CONFIRMED")==="true")c.runway={key:rk,imageModel:e.get("RUNWAY_IMAGE_MODEL")||"gen4_image",videoModel:e.get("RUNWAY_VIDEO_MODEL")||"gen4.5",meshModel:e.get("RUNWAY_3D_MODEL")||"hunyuan_3d_3_1_pro"};
 const mk=e.get("MESHY_API_KEY");if(mk&&e.get("MESHY_BILLING_CONFIRMED")==="true")c.meshy={key:mk,model:e.get("MESHY_AI_MODEL")||"latest",textureModel:e.get("MESHY_TEXTURE_MODEL")||"meshy-7"};
 const ek=e.get("ELEVENLABS_API_KEY");if(ek&&e.get("ELEVENLABS_BILLING_CONFIRMED")==="true"&&e.get("ELEVENLABS_VOICE_ID"))c.elevenlabs={key:ek,voiceId:e.get("ELEVENLABS_VOICE_ID"),ttsModel:e.get("ELEVENLABS_TTS_MODEL")||"eleven_multilingual_v2",sttModel:e.get("ELEVENLABS_STT_MODEL")||"scribe_v2"};
 const gr=e.get("GROQ_API_KEY");if(gr&&e.get("GROQ_FREE_MODEL")&&e.get("GROQ_FREE_CONFIRMED")==="true")c.groq={key:gr,url:"https://api.groq.com/openai/v1/chat/completions",model:e.get("GROQ_FREE_MODEL")};
 const sn=e.get("SAMBANOVA_API_KEY");if(sn&&e.get("SAMBANOVA_MODEL")&&e.get("SAMBANOVA_FREE_CONFIRMED")==="true")c.sambanova={key:sn,url:"https://api.sambanova.ai/v1/chat/completions",model:e.get("SAMBANOVA_MODEL")};
 const gm=e.get("GEMINI_API_KEY");if(gm&&e.get("GEMINI_MODEL")&&e.get("GEMINI_FREE_CONFIRMED")==="true")c.gemini={key:gm,url:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",nativeUrl:"https://generativelanguage.googleapis.com/v1beta/models/",model:e.get("GEMINI_MODEL"),multimodal:e.get("GEMINI_MULTIMODAL_CONFIRMED")==="true"};
 const co=e.get("COHERE_API_KEY");if(co&&e.get("COHERE_MODEL")&&e.get("COHERE_FREE_CONFIRMED")==="true")c.cohere={key:co,url:"https://api.cohere.com/compatibility/v1/chat/completions",model:e.get("COHERE_MODEL")};
 // Billable providers are opt-in only: a server-side key, a model ID and an explicit billing acknowledgement are all required.
 const paid=(id:string,prefix:string,url:string)=>{const key=e.get(prefix+"_API_KEY"),model=e.get(prefix+"_MODEL");if(key&&model&&e.get(prefix+"_BILLING_CONFIRMED")==="true")c[id]={key,url,model};};
 paid("openai","OPENAI","https://api.openai.com/v1/chat/completions");
 paid("mistral","MISTRAL","https://api.mistral.ai/v1/chat/completions");
 paid("deepseek","DEEPSEEK","https://api.deepseek.com/chat/completions");
 paid("xai","XAI","https://api.x.ai/v1/chat/completions");
 paid("cerebras","CEREBRAS","https://api.cerebras.ai/v1/chat/completions");
 paid("fireworks","FIREWORKS","https://api.fireworks.ai/inference/v1/chat/completions");
 paid("together","TOGETHER","https://api.together.ai/v1/chat/completions");
 paid("deepinfra","DEEPINFRA","https://api.deepinfra.com/v1/openai/chat/completions");
 paid("perplexity","PERPLEXITY","https://api.perplexity.ai/orchestrator/v1/chat/completions");
 const ak=e.get("ANTHROPIC_API_KEY"),am=e.get("ANTHROPIC_MODEL");if(ak&&am&&e.get("ANTHROPIC_BILLING_CONFIRMED")==="true")c.anthropic={key:ak,url:"https://api.anthropic.com/v1/messages",model:am};
 c.aihorde={key:e.get("AIHORDE_API_KEY")||"0000000000",url:"https://oai.aihorde.net/v1/chat/completions",model:"dynamic"};
 return c;
}
async function auth(req:Request){
 const header=req.headers.get("Authorization")||"";
 if(!header.startsWith("Bearer "))throw new Error("Session utilisateur requise.");
 const {data,error}=await admin.auth.getUser(header.slice(7));
 if(error||!data.user)throw new Error("Session utilisateur invalide.");
 return data.user;
}
async function reserve(userId:string,id:string){
 const limit=META[id];if(!limit)throw new Error("Fournisseur non autorisé.");
 const {data,error}=await admin.rpc("elunea_v13_reserve_usage",{p_user_id:userId,p_provider:id,p_daily_limit:limit.daily,p_global_daily_limit:limit.global});
 if(error||data!==true)throw new Error("Quota Elunea épuisé ou compteur indisponible pour "+id+".");
}
function plain(x:any):string{if(typeof x==="string")return x;if(Array.isArray(x))return x.map((p:any)=>p?.text||p?.name||"").join("\n");return "";}
function hasImage(messages:any[]){return messages.some(m=>Array.isArray(m.content)&&m.content.some((x:any)=>x.type==="image_url"||(x.type==="input_file"&&String(x.mimeType||"").startsWith("image/"))));}
function hasNativeMedia(messages:any[]){return messages.some(m=>Array.isArray(m.content)&&m.content.some((x:any)=>x.type==="input_file"&&/^(application\/pdf|audio\/|video\/)/i.test(String(x.mimeType||""))));}
function clean(messages:any[]){if(!Array.isArray(messages)||messages.length>24)throw new Error("Messages invalides.");return messages.slice(-24).map(m=>({role:m.role==="assistant"?"assistant":"user",content:typeof m.content==="string"?m.content.slice(0,18000):Array.isArray(m.content)?m.content.slice(0,8).map((p:any)=>{if(!p||typeof p!=="object")return {type:"text",text:String(p||"")};if(p.type==="input_file"){const data=String(p.data||"");if(data.length>9000000)throw new Error("Fichier joint trop volumineux (limite 6 Mo).");return {type:"input_file",name:String(p.name||"fichier").slice(0,180),mimeType:String(p.mimeType||"application/octet-stream").slice(0,120),data};}if(p.type==="image_url"){const url=String(p.image_url?.url||"");if(!url.startsWith("data:image/")||url.length>5000000)throw new Error("Image non valide ou trop volumineuse.");return {type:"image_url",image_url:{url}};}return {type:"text",text:String(p.text||"").slice(0,18000)};}):""}));}
function classify(messages:any[]){if(hasNativeMedia(messages))return "media";const text=messages.map(m=>plain(m.content)).join(" ").toLowerCase();if(hasImage(messages))return "vision";if(/arduino|esp32|code|javascript|python|sql|bug|compiler|firmware/.test(text))return "coding";if(/tradui|rédig|écris|corrige|résume|reformul/.test(text))return "writing";if(/recherche|compare|source|document|scientifique|étude/.test(text))return "research";return "general";}
function candidates(c:Record<string,any>,task:string,preference:string,all=false){
 if(preference&&preference!=="auto"){
  if(!c[preference])throw new Error("Le fournisseur manuel "+preference+" n'est pas configuré ou sa gratuité n'est pas confirmée.");
  if(task==="media"&&(preference!=="gemini"||!c.gemini?.multimodal))throw new Error("Ces fichiers nécessitent Gemini avec accès multimodal confirmé.");
  if(task==="vision"&&preference==="gemini"&&!c.gemini?.multimodal)throw new Error("Vision Gemini désactivée : confirmez l'accès multimodal.");
  if(task==="vision"&& !["nvidia","aihorde","gemini"].includes(preference))throw new Error("La vision est indisponible sur ce fournisseur.");
  return [preference];
 }
 if(task==="media")return c.gemini?.multimodal?["gemini"]:[];
 const advanced=["openai","anthropic","mistral","deepseek","xai","cerebras","fireworks","together","deepinfra","perplexity"];
 const order=task==="vision"?["nvidia",...(c.gemini?.multimodal?["gemini"]:[]),"aihorde"]:task==="coding"?["nvidia","cloudflare","groq","sambanova","openrouter","gemini","cohere",...advanced,"aihorde"]:["nvidia","cloudflare","openrouter","groq","sambanova","gemini","cohere",...advanced,"aihorde"];
 return order.filter(id=>c[id]).slice(0,all?order.length:(task==="vision"?3:3));
}
async function call(id:string,userId:string,messages:any[],system:string,task:string){
 const c=config(),p=c[id];if(!p)throw new Error("Fournisseur "+id+" non configuré.");
 const msgs=[...(system?[{role:"system",content:system}]:[]),...messages];
 let body:any={model:id==="nvidia"?(task==="analysis"?p.analysis:p.fast):p.model,messages:msgs,temperature:.6,max_tokens:1800};
 const headers:Record<string,string>={"Authorization":"Bearer "+p.key,"Content-Type":"application/json"};
 if(id==="aihorde"){
  const modelResponse=await fetch("https://oai.aihorde.net/v1/models",{signal:AbortSignal.timeout(15000)});
  if(!modelResponse.ok)throw new Error("AI Horde : impossible de lire les modèles actifs (HTTP "+modelResponse.status+").");
  const modelPayload=await modelResponse.json();
  const wantsImage=hasImage(messages);
  const online=(Array.isArray(modelPayload?.data)?modelPayload.data:[])
   .filter((model:any)=>{
    const workers=Number(model?.x_horde?.workers||0);
    const parameters=Array.isArray(model?.supported_parameters)?model.supported_parameters:[];
    const modalities=Array.isArray(model?.architecture?.input_modalities)?model.architecture.input_modalities:[];
    return workers>0&&parameters.includes("max_tokens")&&parameters.includes("temperature")&&modalities.includes("text")&&(!wantsImage||modalities.includes("image"));
   })
   .sort((a:any,b:any)=>Number(b?.x_horde?.workers||0)-Number(a?.x_horde?.workers||0)||Number(a?.x_horde?.queued||0)-Number(b?.x_horde?.queued||0))
   .slice(0,5);
  const models=online.map((model:any)=>String(model.id)).filter(Boolean);
  if(!models.length)throw new Error(wantsImage?"AI Horde : aucun worker en ligne ne prend actuellement en charge les images.":"AI Horde : aucun worker de texte compatible n'est actuellement en ligne.");
  body={models,messages:msgs,temperature:.6,max_tokens:Math.min(900,...online.map((model:any)=>Number(model?.top_provider?.max_completion_tokens||900)))};
  headers["X-Title"]="Elunea";
 }
 await reserve(userId,id);
 if(id==="anthropic"){
  const systemMessage=msgs.find((m:any)=>m.role==="system"),conversation=msgs.filter((m:any)=>m.role!=="system").map((m:any)=>({role:m.role==="assistant"?"assistant":"user",content:typeof m.content==="string"?m.content:plain(m.content)}));
  if(!conversation.length)throw new Error("Anthropic : aucun message utilisateur.");
  const anthropicResponse=await fetch(p.url,{method:"POST",headers:{"x-api-key":p.key,"anthropic-version":"2023-06-01","Content-Type":"application/json"},body:JSON.stringify({model:p.model,max_tokens:1800,system:systemMessage?.content||undefined,messages:conversation}),signal:AbortSignal.timeout(60000)});
  const anthropicRaw=await anthropicResponse.text();if(!anthropicResponse.ok)throw new Error("Anthropic HTTP "+anthropicResponse.status+": "+anthropicRaw.slice(0,350));
  const anthropicData=JSON.parse(anthropicRaw),anthropicText=(anthropicData?.content||[]).filter((part:any)=>part.type==="text").map((part:any)=>part.text||"").join("\n");
  if(!anthropicText)throw new Error("Réponse vide de Claude.");
  return {provider:id,providerLabel:META[id].name,model:anthropicData?.model||p.model,text:anthropicText};
 }
 if(id==="gemini"&&(hasImage(messages)||hasNativeMedia(messages))){
  if(!p.multimodal)throw new Error("Vision et fichiers Gemini désactivés tant que GEMINI_MULTIMODAL_CONFIRMED=true n'est pas configuré.");
  const contents=messages.map((m:any)=>({role:m.role==="assistant"?"model":"user",parts:(typeof m.content==="string"?[{type:"text",text:m.content}]:m.content).map((part:any)=>{
   if(part.type==="input_file")return {inlineData:{mimeType:part.mimeType,data:part.data}};
   if(part.type==="image_url"){const match=String(part.image_url?.url||"").match(/^data:([^;]+);base64,(.+)$/);if(!match)throw new Error("Image base64 non valide.");return {inlineData:{mimeType:match[1],data:match[2]}};}
   return {text:String(part.text||"")};
  })}));
  const nativeResponse=await fetch(p.nativeUrl+encodeURIComponent(p.model)+":generateContent",{method:"POST",headers:{"x-goog-api-key":p.key,"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:system?{parts:[{text:system}]}:undefined,contents,generationConfig:{temperature:.6,maxOutputTokens:1800}}),signal:AbortSignal.timeout(90000)});
  const nativeRaw=await nativeResponse.text();if(!nativeResponse.ok)throw new Error("Gemini multimodal HTTP "+nativeResponse.status+": "+nativeRaw.slice(0,300));
  const nativeData=JSON.parse(nativeRaw),nativeText=(nativeData?.candidates?.[0]?.content?.parts||[]).map((part:any)=>part.text||"").filter(Boolean).join("\n");
  if(!nativeText)throw new Error("Réponse vide de Gemini multimodal.");
  return {provider:id,providerLabel:META[id].name,model:p.model,text:nativeText};
 }
 const response=await fetch(p.url,{method:"POST",headers,body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
 const raw=await response.text();if(!response.ok)throw new Error(id+" HTTP "+response.status+": "+raw.slice(0,350));
 const data=JSON.parse(raw),text=data?.choices?.[0]?.message?.content||"";
 if(!text)throw new Error("Réponse vide de "+id+".");
 return {provider:id,providerLabel:META[id].name,model:data?.model||body.model||"Modèle AI Horde dynamique",text};
}
async function chat(userId:string,body:any){
 const messages=clean(body.messages||[]),task=classify(messages),c=config(),ids=candidates(c,task,body.providerPreference||"auto",true),errors:string[]=[];
 for(const id of ids){try{return await call(id,userId,messages,body.system||"Tu es Elunea. Réponds en français, clairement et honnêtement.",task==="vision"?"analysis":"fast");}catch(e){errors.push(META[id].name+": "+(e as Error).message);}}
 throw new Error("Aucun moteur disponible. "+errors.join(" | "));
}
async function analysis(userId:string,body:any){
 const messages=clean(body.messages||[]),task=classify(messages),c=config(),ids=candidates(c,task,body.providerPreference||"auto",true);
 if(!ids.length)throw new Error("Aucun fournisseur gratuit configuré.");
 const outputs=await Promise.all(ids.map(async id=>{try{return await call(id,userId,messages,body.system||"Analyse la demande en français, distingue faits et hypothèses.", "analysis");}catch(e){return {provider:id,providerLabel:META[id].name,error:(e as Error).message,text:""};}}));
 const ok=outputs.filter((x:any)=>x.text);if(!ok.length)throw new Error(outputs.map((x:any)=>x.error).join(" | "));
 let synthesis="",synthesisProvider="",synthesisModel="";
 const chosen=body.providerPreference&&body.providerPreference!=="auto"?body.providerPreference:(c.nvidia?"nvidia":ok[0].provider);
 try{const r=await call(chosen,userId,[{role:"user",content:ok.map((x:any)=>x.providerLabel+" :\n"+x.text).join("\n\n")}],"Compare les réponses, souligne accords, désaccords, limites et conclusion en français.","fast");synthesis=r.text;synthesisProvider=r.provider;synthesisModel=r.model;}catch{ synthesis="Synthèse automatique indisponible ; les contributions restent disponibles."; }
 return {outputs,synthesis,synthesisProvider,synthesisModel};
}
async function team(userId:string,body:any){
 const messages=clean(body.messages||[]),c=config(),ids=candidates(c,classify(messages),body.providerPreference||"auto",true),agents=(body.team||[]).slice(0,5);
 if(!agents.length||!ids.length)throw new Error("Active au moins un spécialiste et un fournisseur IA.");
 const outputs=await Promise.all(agents.map(async(a:any,i:number)=>{const id=ids[i%ids.length];try{return {...await call(id,userId,messages,(body.system||"Tu es un spécialiste Elunea.")+"\nRôle : "+String(a.rolePrompt||"").slice(0,2000),"analysis"),roleName:a.roleName||a.roleKey};}catch(e){return {provider:id,roleName:a.roleName||a.roleKey,error:(e as Error).message,text:""};}}));
 let synthesis="";if(body.synthesize!==false){const good=outputs.filter((x:any)=>x.text);if(good.length){try{const id=body.providerPreference&&body.providerPreference!=="auto"?body.providerPreference:(c.nvidia?"nvidia":good[0].provider);synthesis=(await call(id,userId,[{role:"user",content:good.map((x:any)=>x.roleName+":\n"+x.text).join("\n\n")}],"Rédige une synthèse finale en français.","fast")).text;}catch{}}}
 return {outputs,synthesis};
}
async function pingpong(userId:string,body:any){
 const agents=(body.participants||[]).slice(0,4);if(agents.length<2)throw new Error("Le débat nécessite deux rôles.");
 const c=config(),ids=candidates(c,classify(clean(body.messages||[])),body.providerPreference||"auto",true),messages=clean(body.messages||[]);if(!ids.length)throw new Error("Aucun moteur IA disponible.");
 const turns:any[]=[];let prior="";
 for(let round=1;round<=Math.min(5,Math.max(2,Number(body.rounds)||2));round++){for(let i=0;i<agents.length;i++){const id=ids[(round+i)%ids.length];try{const r=await call(id,userId,[...messages,{role:"user",content:"Contributions précédentes :\n"+prior}],String(agents[i].rolePrompt||agents[i].roleName||"Participant")+". Réponds en français.","analysis");turns.push({...r,roleName:agents[i].roleName,round});prior+= "\n\n"+agents[i].roleName+": "+r.text;}catch(e){turns.push({provider:id,roleName:agents[i].roleName,round,error:(e as Error).message});}}}
 let synthesis="";const good=turns.filter(x=>x.text);if(body.synthesize!==false&&good.length){try{const id=body.providerPreference&&body.providerPreference!=="auto"?body.providerPreference:(c.nvidia?"nvidia":good[0].provider);synthesis=(await call(id,userId,[{role:"user",content:good.map(x=>x.roleName+": "+x.text).join("\n\n")}],"Conclue ce débat de manière équilibrée en français.","fast")).text;}catch{}}
 return {turns,synthesis};
}
async function status(userId:string){
 const c=config(),providers:Record<string,boolean>={};for(const id of Object.keys(META))providers[id]=!!c[id];
 const today=new Date().toISOString().slice(0,10);
 const [u,g]=await Promise.all([admin.from("elunea_v13_daily_usage").select("provider,used_calls").eq("user_id",userId).eq("usage_day",today),admin.from("elunea_v13_global_usage").select("provider,used_calls").eq("usage_day",today)]);
 const um=new Map((u.data||[]).map((x:any)=>[x.provider,x.used_calls])),gm=new Map((g.data||[]).map((x:any)=>[x.provider,x.used_calls]));
 const providerUsage=Object.keys(META).map(id=>({provider:id,used_requests:Number(um.get(id)||0),daily_limit:META[id].daily,remaining:Math.max(0,META[id].daily-Number(um.get(id)||0)),global_used_requests:Number(gm.get(id)||0),global_daily_limit:META[id].global,global_remaining:Math.max(0,META[id].global-Number(gm.get(id)||0))}));
 const catalog=Object.keys(META).map(id=>({id,name:META[id].name,status:providers[id]?"configured":"pending",category:PROVIDER_SETUP[id]?.category||"text",requiredSecrets:PROVIDER_SETUP[id]?.requiredSecrets||[],note:PROVIDER_SETUP[id]?.note||"",integrated:PROVIDER_SETUP[id]?.integrated===true}));
 const tripoKey=!!Deno.env.get("TRIPO_API_KEY"),tripoOwner=Deno.env.get("TRIPO_ALLOWED_USER_ID")||"";
 const cartesiaKey=!!Deno.env.get("CARTESIA_API_KEY"),cartesiaOwner=Deno.env.get("CARTESIA_ALLOWED_USER_ID")||"",cartesiaFree=Deno.env.get("CARTESIA_FREE_TIER_CONFIRMED")==="true";
 const paidActive=["openai","anthropic","mistral","deepseek","xai","cerebras","fireworks","together","deepinfra","perplexity"].some(id=>!!c[id]);
 return {providers,catalog,providerUsage,quotaTracking:!u.error&&!g.error,freeOnly:!paidActive,enabledProviders:Object.values(providers).filter(Boolean).length,geminiMultimodal:!!c.gemini?.multimodal,cartesiaTts:{configured:cartesiaKey,ownerAllowed:!!cartesiaOwner&&cartesiaOwner===userId,freeTierConfirmed:cartesiaFree,ready:cartesiaKey&&!!cartesiaOwner&&cartesiaOwner===userId&&cartesiaFree},tripo3d:{configured:tripoKey,ownerAllowed:!!tripoOwner&&tripoOwner===userId,ready:tripoKey&&!!tripoOwner&&tripoOwner===userId}};
}
function tripoPrice(model:string,texture:boolean){return model==="v3.5-20261108"?(texture?0.40:0.30):(texture?0.20:0.10);}
function tripoAuth(userId:string){const key=Deno.env.get("TRIPO_API_KEY")||"",owner=Deno.env.get("TRIPO_ALLOWED_USER_ID")||"";if(!key)throw new Error("Génération 3D non configurée : ajoutez TRIPO_API_KEY dans les secrets Supabase.");if(!owner||owner!==userId)throw new Error("La génération 3D est réservée au compte propriétaire. Configurez TRIPO_ALLOWED_USER_ID avec l'identifiant de votre compte Elunea.");return key;}
async function cartesiaTts(userId:string,body:any){
 const key=Deno.env.get("CARTESIA_API_KEY")||"",owner=Deno.env.get("CARTESIA_ALLOWED_USER_ID")||"";
 if(!key)throw new Error("Voix naturelle non configurée : ajoutez CARTESIA_API_KEY dans les secrets Supabase.");
 if(!owner||owner!==userId)throw new Error("La voix naturelle est réservée au compte propriétaire. Configurez CARTESIA_ALLOWED_USER_ID dans Supabase.");
 if(Deno.env.get("CARTESIA_FREE_TIER_CONFIRMED")!=="true")throw new Error("La voix IA reste bloquée tant que le compte Cartesia gratuit n’a pas été confirmé avec CARTESIA_FREE_TIER_CONFIRMED=true.");
 const transcript=String(body.text||"").trim();
 if(!transcript||transcript.length>3200)throw new Error("Texte vocal vide ou trop long (maximum 3 200 caractères).");
 const voiceKey=String(body.voice||"ines");
 const voices:Record<string,{id:string;locale:string}>={
  ines:{id:"7c58f4a4-a72c-42fa-a503-41b9408820f3",locale:"fr-FR"},
  etienne:{id:"c6ccfe32-6bee-484a-a8a2-7a51bee93f99",locale:"fr-CA"}
 };
 const selected=voices[voiceKey];if(!selected)throw new Error("Voix Cartesia inconnue. Choisissez Inès ou Étienne.");
 const response=await fetch("https://api.cartesia.ai/tts/bytes",{method:"POST",headers:{"Authorization":"Bearer "+key,"Cartesia-Version":"2026-08-14","Content-Type":"application/json"},body:JSON.stringify({model_id:"sonic-3.6",transcript,voice:selected.id,locale:selected.locale,output_format:{container:"mp3",sample_rate:44100,bit_rate:128000},generation_config:{speed:0.98,volume:1.0}}),signal:AbortSignal.timeout(60000)});
 if(!response.ok){const detail=(await response.text()).slice(0,320);throw new Error("Cartesia HTTP "+response.status+": "+detail);}
 const audio=new Uint8Array(await response.arrayBuffer());
 if(!audio.length||audio.length>2500000)throw new Error("Audio Cartesia vide ou trop volumineux.");
 let binary="";
 for(let offset=0;offset<audio.length;offset+=0x8000)binary+=String.fromCharCode(...audio.subarray(offset,Math.min(offset+0x8000,audio.length)));
 return {provider:"cartesia",model:"sonic-3.6",voice:voiceKey,locale:selected.locale,contentType:"audio/mpeg",audioBase64:btoa(binary),characters:transcript.length};
}
async function tripoCreate(userId:string,body:any){
 const key=tripoAuth(userId),model=String(body.model||"v3.1-20260211");
 if(!["v3.1-20260211","v3.5-20261108"].includes(model))throw new Error("Version Tripo non autorisée.");
 const prompt=String(body.prompt||"").trim();if(prompt.length<8||prompt.length>1024)throw new Error("La description 3D doit contenir entre 8 et 1 024 caractères.");
 const texture=body.texture===true,price=tripoPrice(model,texture);
 if(body.confirmCost!==true||Number(body.confirmedCostUsd)!==price)throw new Error("Confirmation du coût manquante ou incorrecte.");
 const response=await fetch("https://openapi.tripo3d.ai/v3/generation/text-to-model",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({prompt,model,texture,pbr:texture}),signal:AbortSignal.timeout(30000)});
 const raw=await response.text();if(!response.ok)throw new Error("Tripo HTTP "+response.status+": "+raw.slice(0,280));
 const data=JSON.parse(raw);if(data?.code!==0||!data?.data?.task_id)throw new Error("Tripo n'a pas créé de tâche : "+String(data?.message||data?.msg||"réponse invalide").slice(0,240));
 return {ok:true,taskId:String(data.data.task_id),model,costUsd:price,texture};
}
async function tripoTask(userId:string,body:any){
 const key=tripoAuth(userId),taskId=String(body.taskId||"");
 if(!/^[A-Za-z0-9-]{10,64}$/.test(taskId))throw new Error("Identifiant de tâche Tripo invalide.");
 const response=await fetch("https://openapi.tripo3d.ai/v3/tasks/"+encodeURIComponent(taskId),{headers:{"Authorization":"Bearer "+key},signal:AbortSignal.timeout(20000)});
 const raw=await response.text();if(!response.ok)throw new Error("Tripo tâche HTTP "+response.status+": "+raw.slice(0,260));
 const payload=JSON.parse(raw),d=payload?.data||{};
 return {taskId,status:String(d.status||"unknown"),progress:Number(d.progress||0),modelUrl:d.output?.model_url||null,renderedImageUrl:d.output?.rendered_image_url||null,error:d.status==="failed"?String(d.message||d.error||"Échec du rendu Tripo.").slice(0,240):null};
}
async function testProvider(userId:string,body:any){
 const id=String(body.provider||"");
 if(!Object.prototype.hasOwnProperty.call(META,id))throw new Error("Fournisseur inconnu.");
 const result=await call(id,userId,[{role:"user",content:"Réponds uniquement par OK pour confirmer le test de connexion Elunea."}],"Tu es le test de connexion d'Elunea. Réponds uniquement OK.","fast");
 return {ok:true,provider:id,providerLabel:result.providerLabel,model:result.model,reply:result.text.slice(0,120),testedAt:new Date().toISOString()};
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:CORS});
 if(req.method!=="POST")return json({error:"Méthode non autorisée."},405);
 try{const user=await auth(req),body=await req.json(),action=String(body.action||"");
  if(action==="providers")return json(await status(user.id));
  if(action==="test_provider")return json(await testProvider(user.id,body));
  if(action==="voice_tts")return json(await cartesiaTts(user.id,body));
  if(action==="tripo_create")return json(await tripoCreate(user.id,body));
  if(action==="tripo_task")return json(await tripoTask(user.id,body));
  if(action==="chat")return json(await chat(user.id,body));
  if(action==="analysis")return json(await analysis(user.id,body));
  if(action==="team")return json(await team(user.id,body));
  if(action==="pingpong")return json(await pingpong(user.id,body));
  return json({error:"Action inconnue."},400);
 }catch(e){const message=(e as Error).message||"Erreur serveur.";const statusCode=/Session|connecte/i.test(message)?401:/quota|configuré|gratuit|aucun moteur/i.test(message)?429:500;return json({error:message},statusCode);}
});

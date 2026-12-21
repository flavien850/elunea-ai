window.addEventListener('DOMContentLoaded',()=>{
 const bind=(id,fn)=>{const e=document.getElementById(id);if(e)e.addEventListener('click',()=>Promise.resolve(fn()).catch(err=>toast(err.message)));};
 bind('v14VoiceStart',v14StartVoice);bind('v14VoiceStop',v14StopVoice);bind('v14SpeakToggle',v14SayLast);
 bind('v14CameraStart',v14StartCamera);bind('v14CameraStop',v14StopCamera);bind('v14CameraCapture',v14CaptureCamera);bind('v14VisionAnalyze',v14AnalyzeImage);
 bind('v14WikiSearch',v14WikiSearch);bind('v14CodeReview',v14ReviewCode);bind('v14ScadBuild',v14MakeScad);bind('v14ScadDownload',v14DownloadScad);
 bind('v14SimHigh',()=>{v14SimValues[document.getElementById('v14SimPin').value]=1;v14RenderSim();});
 bind('v14SimLow',()=>{v14SimValues[document.getElementById('v14SimPin').value]=0;v14RenderSim();});
 bind('v14SimReset',()=>{v14SimValues={};v14RenderSim();});
 const sim=document.getElementById('v14SimPin');if(sim)sim.addEventListener('change',v14RenderSim);
 bind('v14RobotPlan',async()=>{
  const q=document.getElementById('v14RobotRequest').value.trim();if(!q)return;if(!user)throw new Error('Connecte-toi à Elunea.');
  const result=await gateway({action:'chat',system:'Convertis cette demande en une seule commande matérielle sûre. Réponds uniquement en JSON brut : {"type":"pin_write","pin":2..48,"value":0 ou 1} ou {"type":"invalid","reason":"question"}. Ne commande jamais toi-même.',messages:[{role:'user',content:q}]});
  let raw=String(result.text||'').trim();const a=raw.indexOf('{'),b=raw.lastIndexOf('}');if(a<0||b<=a)throw new Error('Réponse JSON non exploitable.');
  const cmd=JSON.parse(raw.slice(a,b+1));if(cmd.type==='invalid')throw new Error(cmd.reason||'Demande imprécise.');
  if(cmd.type!=='pin_write'||!Number.isInteger(cmd.pin)||cmd.pin<2||cmd.pin>48||![0,1].includes(cmd.value))throw new Error('Seules les commandes PIN sont acceptées ici.');
  const serial='PIN:'+cmd.pin+':'+cmd.value;document.getElementById('v14RobotPlanPreview').textContent=JSON.stringify({provider:result.provider,model:result.model,commande:cmd,serial},null,2);
  if(confirm('Confirmer et envoyer à la carte USB ?\n'+serial+'\nVérifie le câblage et la zone de mouvement.'))await v14Write(serial);
 });
 v14RenderSim();
});
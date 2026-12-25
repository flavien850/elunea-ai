import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const URL=Deno.env.get("SUPABASE_URL")||"",KEY=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
if(!URL||!KEY)throw new Error("Supabase server secrets missing.");
const db=createClient(URL,KEY,{auth:{persistSession:false}});
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-elunea-device-token, x-elunea-action","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...CORS,"Content-Type":"application/json"}});
const hex=(bytes:Uint8Array)=>Array.from(bytes).map(b=>b.toString(16).padStart(2,"0")).join("");
async function hash(value:string){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));}
async function owner(req:Request){const h=req.headers.get("Authorization")||"";if(!h.startsWith("Bearer "))throw new Error("Session utilisateur requise.");const {data,error}=await db.auth.getUser(h.slice(7));if(error||!data.user)throw new Error("Session utilisateur invalide.");return data.user;}
async function device(req:Request){const token=req.headers.get("x-elunea-device-token")||"";if(token.length<24)throw new Error("Jeton appareil invalide.");const {data,error}=await db.from("elunea_devices").select("*").eq("token_hash",await hash(token)).eq("enabled",true).maybeSingle();if(error||!data)throw new Error("Appareil inconnu ou désactivé.");return data;}
function safeCommand(x:any){if(!x||typeof x!=="object"||Array.isArray(x))throw new Error("Commande invalide.");const int=(v:any,min:number,max:number)=>Number.isInteger(v)&&v>=min&&v<=max;
 if(x.type==="stop")return {type:"stop"};
 if(x.type==="pin_write"&&int(x.pin,2,48)&&(x.value===0||x.value===1))return {type:x.type,pin:x.pin,value:x.value};
 if(x.type==="pwm_write"&&int(x.pin,2,48)&&int(x.value,0,255))return {type:x.type,pin:x.pin,value:x.value};
 if(x.type==="servo_write"&&int(x.pin,2,48)&&int(x.angle,0,180))return {type:x.type,pin:x.pin,angle:x.angle};
 if(x.type==="motor"&&int(x.pwmPin,2,48)&&int(x.dirPin,2,48)&&x.pwmPin!==x.dirPin&&int(x.speed,-100,100))return {type:x.type,pwmPin:x.pwmPin,dirPin:x.dirPin,speed:x.speed};
 if(x.type==="stepper"&&int(x.stepPin,2,48)&&int(x.dirPin,2,48)&&x.stepPin!==x.dirPin&&int(x.steps,1,400)&&[-1,1].includes(x.direction)&&int(x.delayUs,800,3000))return {type:x.type,stepPin:x.stepPin,dirPin:x.dirPin,steps:x.steps,direction:x.direction,delayUs:x.delayUs};
 throw new Error("Type de commande ou paramètres non autorisés.");
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:CORS});
 try{
  if(req.headers.get("x-elunea-action")==="camera_upload"&&req.method==="POST"){
   const d=await device(req);const raw=new Uint8Array(await req.arrayBuffer());if(raw.length<100||raw.length>1500000)throw new Error("Image JPEG vide ou trop volumineuse.");
   const path=d.user_id+"/"+d.id+"/"+Date.now()+".jpg";
   const {error:uploadError}=await db.storage.from("elunea-device-media").upload(path,raw,{contentType:"image/jpeg",upsert:false});
   if(uploadError)throw uploadError;
   const {error:insertError}=await db.from("elunea_device_media").insert({device_id:d.id,user_id:d.user_id,storage_path:path});
   if(insertError)throw insertError;
   await db.from("elunea_devices").update({last_seen_at:new Date().toISOString()}).eq("id",d.id);
   return json({ok:true});
  }
  if(req.method!=="POST")return json({error:"Méthode non autorisée."},405);
  const body=await req.json(),action=String(body.action||"");
  if(action==="poll"||action==="ack"){
   const d=await device(req);await db.from("elunea_devices").update({last_seen_at:new Date().toISOString()}).eq("id",d.id);
   if(action==="ack"){
    const id=String(body.commandId||"");if(!id)throw new Error("commandId absent.");
    const {error}=await db.from("elunea_device_commands").update({status:body.status==="failed"?"failed":"executed",result:body.result||{},completed_at:new Date().toISOString()}).eq("id",id).eq("device_id",d.id);
    if(error)throw error;return json({ok:true});
   }
   await db.from("elunea_device_commands").update({status:"expired"}).eq("device_id",d.id).eq("status","pending").lt("expires_at",new Date().toISOString());
   const {data,error}=await db.from("elunea_device_commands").select("id,command,expires_at").eq("device_id",d.id).eq("status","pending").gt("expires_at",new Date().toISOString()).order("created_at",{ascending:true}).limit(5);
   if(error)throw error;
   if(data?.length)await db.from("elunea_device_commands").update({status:"sent"}).in("id",data.map(x=>x.id));
   return json({commands:data||[]});
  }
  const user=await owner(req);
  if(action==="list"){
   const {data,error}=await db.from("elunea_devices").select("id,name,board_type,enabled,last_seen_at,created_at").eq("user_id",user.id).order("created_at",{ascending:false});
   if(error)throw error;return json({devices:data||[]});
  }
  if(action==="pair_watch"){
   const {error:revokeError}=await db.from("elunea_devices").update({enabled:false}).eq("user_id",user.id).eq("board_type","amazfit-cheetah-round").eq("enabled",true);
   if(revokeError)throw revokeError;
   const token=Array.from(crypto.getRandomValues(new Uint8Array(32))).map(b=>b.toString(16).padStart(2,"0")).join("");
   const {data,error}=await db.from("elunea_devices").insert({user_id:user.id,name:"Amazfit Cheetah Round",board_type:"amazfit-cheetah-round",token_hash:await hash(token)}).select("id,name,board_type").single();
   if(error)throw error;
   return json({device:data,deviceToken:token});
  }
  if(action==="pair"){
   const name=String(body.name||"").trim(),board=String(body.boardType||"");
   if(name.length<1||name.length>80||!["esp32","esp32-s3","esp32-c3","esp32-cam"].includes(board))throw new Error("Nom ou type de carte invalide.");
   const token=Array.from(crypto.getRandomValues(new Uint8Array(32))).map(b=>b.toString(16).padStart(2,"0")).join("");
   const {data,error}=await db.from("elunea_devices").insert({user_id:user.id,name,board_type:board,token_hash:await hash(token)}).select("id,name,board_type").single();
   if(error)throw error;return json({device:data,deviceToken:token});
  }
  if(action==="remove"){
   const id=String(body.deviceId||"");const {error}=await db.from("elunea_devices").delete().eq("id",id).eq("user_id",user.id);
   if(error)throw error;return json({ok:true});
  }
  if(action==="command"){
   const id=String(body.deviceId||""),command=safeCommand(body.command);
   const {data:dev,error:deviceError}=await db.from("elunea_devices").select("id,board_type").eq("id",id).eq("user_id",user.id).eq("enabled",true).maybeSingle();
   if(deviceError||!dev)throw new Error("Appareil introuvable.");
   if(dev.board_type==="esp32-cam"&&command.type!=="stop")throw new Error("ESP32-CAM standard réservée à la caméra.");
   const {data,error}=await db.from("elunea_device_commands").insert({device_id:id,user_id:user.id,command,expires_at:new Date(Date.now()+30000).toISOString()}).select("id,status,expires_at").single();
   if(error)throw error;return json({command:data});
  }
  if(action==="latest_camera"){
   const id=String(body.deviceId||"");
   const {data:media,error}=await db.from("elunea_device_media").select("storage_path,created_at").eq("device_id",id).eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
   if(error||!media)throw new Error("Aucune photo ESP32-CAM disponible.");
   const {data:link,error:signError}=await db.storage.from("elunea-device-media").createSignedUrl(media.storage_path,300);
   if(signError||!link?.signedUrl)throw new Error("URL de photo privée impossible à créer.");
   return json({url:link.signedUrl,capturedAt:media.created_at});
  }
  return json({error:"Action inconnue."},400);
 }catch(e){const message=(e as Error).message||"Erreur serveur.";const status=/Session|Jeton|Appareil|auth/i.test(message)?401:400;return json({error:message},status);}
});

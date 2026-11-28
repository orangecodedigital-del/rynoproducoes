const PREFIX="/concurso-de-humor";

const API=PREFIX+"/api/";
const OPEN=Date.parse("2026-11-28T00:00:00-03:00"), CLOSE=Date.parse("2026-12-18T23:59:00-03:00");
const MAX=20*1024*1024, COOKIE="__Host-ryno_producao";
const json=(obj,status=200,extra={})=>new Response(JSON.stringify(obj),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...extra}});
const bad=(message,status=400)=>json({message},status);
const SB="https://xccodfmxyklkcdrfuggd.supabase.co";
const BUCKET="ryno-videos", PHOTO_BUCKET="ryno-fotos", PHOTO_MAX=5*1024*1024;
function sbHeaders(e,extra={}){const h=new Headers(extra);h.set("apikey",e.RYNO_SUPABASE_SECRET);if(e.RYNO_SUPABASE_SECRET.startsWith("eyJ"))h.set("Authorization","Bearer "+e.RYNO_SUPABASE_SECRET);return h}
function safeNetworkError(err){
 const m=String(err?.message||"").toLowerCase();
 if(err?.name==="AbortError"||/timed? ?out|timeout|deadline/.test(m))return "tempo_limite";
 if(/dns|resolve|enotfound/.test(m))return "dns";
 if(/certificate|tls|ssl/.test(m))return "tls";
 if(/redirect/.test(m))return "redirecionamento";
 if(/invalid header|header value|invalid character|bytestring/.test(m))return "cabecalho_invalido";
 if(/network|fetch|connection|connect|socket|internal error/.test(m))return "falha_de_rede";
 return "excecao_de_conexao";
}
async function sb(e,path,options={}){
 const headers=sbHeaders(e,options.headers);
 headers.set("Accept","application/json");
 headers.set("User-Agent","RYNO-Producoes-Server/1.0");
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
 let r;
 try{r=await fetch(SB+path,{...options,headers,redirect:"manual",signal:ctl.signal})}
 catch(err){throw Error("RYNO_NETWORK:"+safeNetworkError(err))}
 finally{clearTimeout(timer)}
 if(!r.ok)throw Error("Supabase HTTP "+r.status);
 return r;
}
async function db(e,path,body,method="POST"){const rpc=path.startsWith("rpc/");const r=await sb(e,"/rest/v1/"+path,{method,headers:{"Content-Type":"application/json","Prefer":rpc?"return=representation":"return=minimal"},body:JSON.stringify(body)});const raw=await r.text();if(rpc&&!raw)throw Error("RPC sem resposta");return raw?JSON.parse(raw):null}
async function rows(e,path){return (await sb(e,"/rest/v1/"+path)).json()}
function objectPath(key,bucket=BUCKET){return "/storage/v1/object/"+bucket+"/"+key.split("/").map(encodeURIComponent).join("/")}
const ready=e=>Boolean(typeof e.RYNO_SUPABASE_SECRET==="string"&&e.RYNO_SUPABASE_SECRET.length>=20&&typeof e.RYNO_ADMIN_PASSWORD==="string"&&e.RYNO_ADMIN_PASSWORD.length>=8);
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
async function sign(e,s,purpose){const root=await crypto.subtle.importKey("raw",enc.encode(e.RYNO_SUPABASE_SECRET),"HKDF",false,["deriveKey"]);const k=await crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:enc.encode("ryno-producoes-v1"),info:enc.encode("ryno/"+purpose)},root,{name:"HMAC",hash:"SHA-256",length:256},false,["sign"]);return hex(await crypto.subtle.sign("HMAC",k,enc.encode(s)))}
async function signSession(e,s){return sign(e,JSON.stringify([s,e.RYNO_ADMIN_PASSWORD]),"session")}
function equal(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0}
async function session(req,e){if(!ready(e))return false;const token=(req.headers.get("Cookie")||"").split(/;\s*/).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1)||"";const p=token.split(".");if(p.length!==3||!/^\d{13}$/.test(p[0])||Number(p[0])<=Date.now()||!/^[a-f0-9-]{36}$/.test(p[1]))return false;return equal(await signSession(e,p[0]+"."+p[1]),p[2])}
function cookie(v,age){return COOKIE+"="+v+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+age}
async function limit(req,e,scope,period,max){const now=Date.now(),slot=Math.floor(now/period),ip=req.headers.get("CF-Connecting-IP")||"unknown",key=scope+":"+slot+":"+await sign(e,ip,"rate");const result=await db(e,"rpc/ryno_limite",{p_chave:key,p_expira:(slot+1)*period});return Number(result)<=max}
async function diagnose(e){
 const key=typeof e.RYNO_SUPABASE_SECRET==="string"?e.RYNO_SUPABASE_SECRET:"";
 if(!key)return {ready:false,etapa:"RYNO_SUPABASE_SECRET_ausente"};
 if(!key.startsWith("sb_secret_")&&!key.startsWith("eyJ"))return {ready:false,etapa:"tipo_de_chave_incorreto"};
 if(key!==key.trim())return {ready:false,etapa:"chave_com_espacos"};
 if(typeof e.RYNO_ADMIN_PASSWORD!=="string"||!e.RYNO_ADMIN_PASSWORD)return {ready:false,etapa:"RYNO_ADMIN_PASSWORD_ausente"};
 if(e.RYNO_ADMIN_PASSWORD.length<8)return {ready:false,etapa:"senha_menor_que_8"};
 const checks=[["eventos","/rest/v1/eventos?slug=eq.concurso-de-humor&select=slug&limit=1"],["inscricoes","/rest/v1/inscricoes?select=id&limit=1"],["limites","/rest/v1/limites?select=chave&limit=1"],["videos","/storage/v1/bucket/"+BUCKET],["fotos","/storage/v1/bucket/"+PHOTO_BUCKET]];
 for(const [etapa,path] of checks){try{
   const r=await sb(e,path);
   if(etapa==="eventos"&&!(await r.json()).length)return {ready:false,etapa:"evento_nao_encontrado"};
   if(etapa==="videos"||etapa==="fotos"){const b=await r.json();if(b.public!==false)return {ready:false,etapa:"bucket_nao_privado"};}
 }catch(err){const m=String(err.message||""),match=m.match(/^Supabase HTTP (\d{3})$/),network=m.match(/^RYNO_NETWORK:([a-z_]+)$/);return {ready:false,etapa,http:match?Number(match[1]):null,motivo:match?(Number(match[1])>=300&&Number(match[1])<400?"redirecionamento_http":"resposta_http"):network?network[1]:err.name==="SyntaxError"?"resposta_nao_json":safeNetworkError(err)};}}
 return {ready:true,etapa:"ok"};
}
async function isReady(e){return (await diagnose(e)).ready}
const str=(d,k,n=200)=>{const v=d.get(k);return typeof v==="string"?v.trim().slice(0,n):""};
function validAdult(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T12:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)return false;const today=new Date(Date.now()-3*3600000);const cutoff=new Date(Date.UTC(today.getUTCFullYear()-18,today.getUTCMonth(),today.getUTCDate()));return s<=cutoff.toISOString().slice(0,10)&&s>="1900-01-01"}
async function upload(req,e,admin){
 if(!await isReady(e))return bad("O sistema de inscrições ainda está sendo configurado.",503);
 const now=Date.now();if(now>=CLOSE)return bad("Inscrições encerradas.",403);
 const len=Number(req.headers.get("Content-Length")||0);if(len>MAX+PHOTO_MAX+256000)return bad("O envio excede os limites de 20 MB de vídeo e 5 MB de foto.",413);
 if(!admin&&now<OPEN)return bad("Inscrições em breve.",403);
 if(!await limit(req,e,admin?"teste":"inscricao",86400000,admin?20:5))return bad("Limite de tentativas atingido. Tente novamente amanhã.",429);
 if(!(req.headers.get("Content-Type")||"").startsWith("multipart/form-data"))return bad("Envie o formulário com o vídeo.");
 let d;try{d=await req.formData()}catch{return bad("Formulário inválido.")}
 const teste=d.get("teste")==="1";if(teste&&!admin)return bad("Teste restrito à produção.",403);
 if(!teste&&Date.now()<OPEN)return bad("Inscrições em breve.",403);
 const nome=str(d,"nome",150),artistico=str(d,"artistico",150),whatsapp=str(d,"whatsapp",40),email=str(d,"email",200).toLowerCase(),nascimento=str(d,"nascimento",10),cidade=str(d,"cidade",120),instagram=str(d,"instagram",120),modalidade=str(d,"modalidade",50);
 if(nome.length<3||cidade.length<2||!/^\+?[\d\s().-]{10,25}$/.test(whatsapp)||whatsapp.replace(/\D/g,"").length<10||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!validAdult(nascimento)||!["Stand-up","Imitações","Personagem","Piadas","Outro"].includes(modalidade))return bad("Revise os dados obrigatórios. A idade mínima é 18 anos.");
 if(d.get("regulamento")!=="sim"||d.get("imagem")!=="sim"||d.get("versao")!=="2.13")return bad("Atualize a página para ler a versão vigente do regulamento e confirmar o aceite e a autorização de imagem.");
 if(d.get("aceite_foto")!=="sim")return bad("Autorize o uso da foto nas artes de divulgação.");
 const photo=d.get("foto"),photoTypes={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
 if(!photo||typeof photo==="string"||!photo.size||photo.size>PHOTO_MAX||!photoTypes[photo.type])return bad("Envie uma foto JPG, PNG ou WebP de até 5 MB.");
 const pb=new Uint8Array(await photo.slice(0,16).arrayBuffer()),ptext=String.fromCharCode(...pb);
 const photoValid=photo.type==="image/jpeg"?pb[0]===255&&pb[1]===216&&pb[2]===255:photo.type==="image/png"?pb[0]===137&&pb[1]===80&&pb[2]===78&&pb[3]===71&&pb[4]===13&&pb[5]===10&&pb[6]===26&&pb[7]===10:ptext.slice(0,4)==="RIFF"&&ptext.slice(8,12)==="WEBP";
 if(!photoValid)return bad("O arquivo selecionado não parece ser uma foto válida.");
 const v=d.get("video"), types={"video/mp4":"mp4","video/quicktime":"mov","video/webm":"webm"};
 if(!v||typeof v==="string"||!v.size||v.size>MAX||!types[v.type])return bad("Selecione um vídeo MP4, MOV ou WebM de até 20 MB.");
 const bytes=new Uint8Array(await v.slice(0,16).arrayBuffer()),box=String.fromCharCode(...bytes.slice(4,8));
 if(v.type==="video/webm"?!(bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163):!["ftyp","wide","moov","mdat","free","skip"].includes(box))return bad("O arquivo não parece ser um vídeo válido.");
 const id=crypto.randomUUID(),key="concurso/"+id+"."+types[v.type],created=new Date().toISOString(),photoKey="concurso/"+id+"."+photoTypes[photo.type];
 try{
  await sb(e,objectPath(key),{method:"POST",headers:{"Content-Type":v.type,"x-upsert":"false"},body:await v.arrayBuffer()});
  await sb(e,objectPath(photoKey,PHOTO_BUCKET),{method:"POST",headers:{"Content-Type":photo.type,"x-upsert":"false"},body:await photo.arrayBuffer()});
  if(Date.now()>=CLOSE)throw Error("closed");
  await db(e,"inscricoes",{id,evento:"concurso-de-humor",criado_em:created,teste:teste?1:0,nome,artistico,whatsapp,email,nascimento,cidade,instagram,modalidade,versao_regulamento:"2.13",aceite_regulamento:1,aceite_imagem:1,aceite_foto:1,foto_key:photoKey,foto_nome:String(photo.name||"foto."+photoTypes[photo.type]).slice(0,180),foto_tipo:photo.type,foto_bytes:photo.size,novidades:d.get("novidades")==="sim"?1:0,video_key:key,video_nome:str({get:()=>v.name},"",180)||"video."+types[v.type],video_tipo:v.type,video_bytes:v.size});
 }catch(err){for(const [bucket,k] of [[BUCKET,key],[PHOTO_BUCKET,photoKey]]){try{await sb(e,"/storage/v1/object/"+bucket,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({prefixes:[k]})})}catch{}}if(err.message==="closed")return bad("Inscrições encerradas.",403);throw err}
 return json({protocolo:id,teste},201);
}
async function cleanupTestMedia(e){
 try{
  const pending=await rows(e,"limpeza_testes?select=id,video_key,foto_key&order=criado_em.asc&limit=5");
  for(const task of pending){
   try{
    if(task.video_key)await sb(e,"/storage/v1/object/"+BUCKET,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({prefixes:[task.video_key]})});
    if(task.foto_key)await sb(e,"/storage/v1/object/"+PHOTO_BUCKET,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({prefixes:[task.foto_key]})});
    await sb(e,"/rest/v1/limpeza_testes?id=eq."+encodeURIComponent(task.id),{method:"DELETE",headers:{"Prefer":"return=minimal"}});
   }catch(err){console.warn("Limpeza de teste pendente; tentar novamente na próxima atualização.");}
  }
 }catch(err){console.warn("Fila de limpeza indisponível.");}
}
async function api(req,e,url){
 if(url.hostname!=="rynoproducoes.pages.dev")return bad("Use o endereço oficial.",403);
 const path=url.pathname.slice(API.length),method=req.method;
 if(!["GET","HEAD","POST"].includes(method))return bad("Método não permitido.",405);
 if(method==="POST"&&req.headers.get("Origin")!==url.origin)return bad("Origem inválida.",403);
 const admin=await session(req,e);
 if(path==="status"&&method==="GET"){const diagnostic=await diagnose(e),configured=diagnostic.ready,now=Date.now();return json({ready:configured,closed:now>=CLOSE,open:configured&&now>=OPEN&&now<CLOSE,testAllowed:configured&&admin&&now<CLOSE,admin,etapa:diagnostic.etapa,...(diagnostic.http!==undefined?{http:diagnostic.http,motivo:diagnostic.motivo}:{})})}
 if(path==="login"&&method==="POST"){
  if(!await isReady(e))return bad("Área da produção aguardando configuração.",503);
  if(!await limit(req,e,"login",900000,8))return bad("Muitas tentativas. Aguarde 15 minutos.",429);
  if(Number(req.headers.get("Content-Length")||0)>4096)return bad("Solicitação inválida.",413);
  let data;try{data=await req.json()}catch{return bad("Solicitação inválida.")}
  const password=typeof data.password==="string"?data.password:"";
  if(password.length>512||!equal(await sign(e,password,"password"),await sign(e,e.RYNO_ADMIN_PASSWORD,"password")))return bad("Senha incorreta.",401);
  const value=(Date.now()+8*3600000)+"."+crypto.randomUUID();return json({ok:true},200,{"Set-Cookie":cookie(value+"."+await signSession(e,value),28800)});
 }
 if(path==="logout"&&method==="POST")return json({ok:true},200,{"Set-Cookie":cookie("",0)});
 if(path==="inscricoes"&&method==="POST")return upload(req,e,admin);
 if(!admin)return bad("Acesso restrito à produção.",401);
 if(path==="inscricoes"&&method==="GET"){
  await cleanupTestMedia(e);
  const offset=Math.min(100000,Math.max(0,Math.floor(Number(url.searchParams.get("offset"))||0)));
  const list=await rows(e,"inscricoes?evento=eq.concurso-de-humor&select=id,criado_em,teste,nome,artistico,whatsapp,email,nascimento,cidade,instagram,modalidade,versao_regulamento,aceite_regulamento,aceite_imagem,novidades,video_nome,video_tipo,video_bytes,foto_nome,foto_tipo,foto_bytes,aceite_foto,status&order=criado_em.desc,id.desc&limit=51&offset="+offset);
  return json({items:list.slice(0,50),next:list.length>50?offset+50:null});
 }
 const match=path.match(/^(video|baixar|foto|baixar-foto)\/([a-f0-9-]{36})$/);
 if(match&&["GET","HEAD"].includes(method)){
  const item=(await rows(e,"inscricoes?evento=eq.concurso-de-humor&id=eq."+encodeURIComponent(match[2])+"&select=video_key,video_tipo,video_nome,foto_key,foto_tipo,foto_nome,aceite_foto&limit=1"))[0];
  if(!item)return bad("Vídeo não encontrado.",404);
  const isPhoto=match[1]==="foto"||match[1]==="baixar-foto",bucket=isPhoto?PHOTO_BUCKET:BUCKET,assetKey=isPhoto?item.foto_key:item.video_key,assetName=isPhoto?item.foto_nome:item.video_nome,assetType=isPhoto?item.foto_tipo:item.video_tipo;
  if(!assetKey||isPhoto&&item.aceite_foto!==1)return bad("Arquivo não encontrado.",404);
  const encoded=assetKey.split("/").map(encodeURIComponent).join("/");
  let signed;
  try{
   const response=await sb(e,"/storage/v1/object/sign/"+bucket+"/"+encoded,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({expiresIn:600})});
   const data=await response.json();
   const value=data.signedURL||data.signedUrl;
   if(typeof value!=="string")throw Error("missing signed url");
   signed=new URL(value.startsWith("/object/sign/")?"/storage/v1"+value:value,SB);
   if(signed.origin!==SB||!signed.pathname.startsWith("/storage/v1/object/sign/"+bucket+"/")||!signed.searchParams.has("token"))throw Error("invalid signed url");
  }catch{return bad("Não foi possível gerar o acesso temporário ao arquivo. Atualize a página e tente novamente.",502)}
  if(match[1]==="baixar"||match[1]==="baixar-foto"){
   const ext={"video/mp4":".mp4","video/quicktime":".mov","video/webm":".webm","image/jpeg":".jpg","image/png":".png","image/webp":".webp"}[assetType]||"";
   let name=String(assetName||(isPhoto?"foto":"video")+ext).replace(/[\u0000-\u001f\u007f/\\]/g,"_").slice(0,180);
   if(!name.toLowerCase().endsWith(ext))name+=ext;
   signed.searchParams.set("download",name);
  }
  return new Response(null,{status:302,headers:{"Location":signed.href,"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
 }
 return bad("Rota não encontrada.",404);
}

export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith(API)){try{return await api(request,env,url)}catch{return bad("Erro no sistema. Tente novamente ou contate a produção.",500)}}
  if(url.pathname===PREFIX+"/producao"){url.pathname=PREFIX+"/producao/";return Response.redirect(url,302)}
  if(url.pathname.startsWith(PREFIX+"/producao/")){const asset=await env.ASSETS.fetch(request);const headers=new Headers(asset.headers);headers.set("Cache-Control","private, no-store, max-age=0");headers.set("Pragma","no-cache");headers.set("X-RYNO-Production-Version","4");return new Response(asset.body,{status:asset.status,statusText:asset.statusText,headers})}
  if(url.pathname===PREFIX||url.pathname===PREFIX+"/index.html"){url.pathname=PREFIX+"/";return Response.redirect(url,302)}
  if(!url.pathname.startsWith(PREFIX+"/"))return env.ASSETS.fetch(request);
  if(!["GET","HEAD"].includes(request.method))return new Response("Método não disponível.",{status:405,headers:{Allow:"GET, HEAD"}});
  const origin=new URL(env.CONTEST_ORIGIN||"https://ryno-concursodehumor.pages.dev");
  const target=new URL(origin.origin);target.pathname=url.pathname.slice(PREFIX.length);target.search=url.search;
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),3500);
  try{
   const headers=new Headers(request.headers);for(const h of ["host","cookie","authorization"])headers.delete(h);
   headers.set("X-RYNO-Portal","1");
   const res=await fetch(target,{method:request.method,headers,redirect:"manual",signal:controller.signal});
   if(res.status>=400)throw new Error("Origin "+res.status);
   const out=new Headers(res.headers);const loc=out.get("location");
   if(loc){const next=new URL(loc,target);if(next.origin===origin.origin){url.pathname=PREFIX+next.pathname;url.search=next.search;url.hash=next.hash;out.set("location",url.toString());}else if(next.origin===url.origin){throw new Error("Origin redirect to portal");}}
   if((out.get("content-type")||"").includes("text/html"))out.set("cache-control","no-cache");
   return new Response(res.body,{status:res.status,statusText:res.statusText,headers:out});
  }catch{
   const local=await env.ASSETS.fetch(request);const headers=new Headers(local.headers);headers.set("X-RYNO-Source","fallback");headers.set("Cache-Control","no-cache");return new Response(local.body,{status:local.status,statusText:local.statusText,headers});
  }finally{clearTimeout(timer)}
 }
};
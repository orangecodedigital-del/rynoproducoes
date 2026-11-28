const PREFIX="/concurso-de-humor";

const API=PREFIX+"/api/";
const OPEN=Date.parse("2026-12-07T00:00:00-03:00"), CLOSE=Date.parse("2026-12-18T23:59:00-03:00");
const MAX=20*1024*1024, COOKIE="__Host-ryno_producao";
const json=(obj,status=200,extra={})=>new Response(JSON.stringify(obj),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...extra}});
const bad=(message,status=400)=>json({message},status);
const ready=e=>Boolean(e.RYNO_DB&&e.RYNO_VIDEOS&&typeof e.RYNO_ADMIN_PASSWORD==="string"&&e.RYNO_ADMIN_PASSWORD.length>=16&&typeof e.RYNO_SESSION_SECRET==="string"&&e.RYNO_SESSION_SECRET.length>=32);
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
async function sign(e,s){const k=await crypto.subtle.importKey("raw",enc.encode(e.RYNO_SESSION_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return hex(await crypto.subtle.sign("HMAC",k,enc.encode(s)))}
function equal(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0}
async function session(req,e){if(!ready(e))return false;const token=(req.headers.get("Cookie")||"").split(/;\s*/).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1)||"";const p=token.split(".");if(p.length!==3||!/^\d{13}$/.test(p[0])||Number(p[0])<=Date.now()||!/^[a-f0-9-]{36}$/.test(p[1]))return false;return equal(await sign(e,p[0]+"."+p[1]),p[2])}
function cookie(v,age){return COOKIE+"="+v+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+age}
async function limit(req,e,scope,period,max){const now=Date.now(),slot=Math.floor(now/period),ip=req.headers.get("CF-Connecting-IP")||"unknown",key=scope+":"+slot+":"+await sign(e,ip);const result=await e.RYNO_DB.prepare("INSERT INTO limites(chave,quantidade,expira) VALUES (?,1,?) ON CONFLICT(chave) DO UPDATE SET quantidade=quantidade+1 RETURNING quantidade").bind(key,(slot+1)*period).first();return Number(result.quantidade)<=max}
async function isReady(e){if(!ready(e))return false;try{await e.RYNO_DB.prepare("SELECT id FROM inscricoes LIMIT 1").first();await e.RYNO_DB.prepare("SELECT chave FROM limites LIMIT 1").first();return true}catch{return false}}
const str=(d,k,n=200)=>{const v=d.get(k);return typeof v==="string"?v.trim().slice(0,n):""};
function validAdult(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T12:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)return false;const today=new Date(Date.now()-3*3600000);const cutoff=new Date(Date.UTC(today.getUTCFullYear()-18,today.getUTCMonth(),today.getUTCDate()));return s<=cutoff.toISOString().slice(0,10)&&s>="1900-01-01"}
async function upload(req,e,admin){
 if(!await isReady(e))return bad("O sistema de inscrições ainda está sendo configurado.",503);
 const now=Date.now();if(now>=CLOSE)return bad("Inscrições encerradas.",403);
 const len=Number(req.headers.get("Content-Length")||0);if(len>MAX+256000)return bad("O vídeo excede 20 MB.",413);
 if(!admin&&now<OPEN)return bad("Inscrições em breve.",403);
 if(!await limit(req,e,admin?"teste":"inscricao",86400000,admin?20:5))return bad("Limite de tentativas atingido. Tente novamente amanhã.",429);
 if(!(req.headers.get("Content-Type")||"").startsWith("multipart/form-data"))return bad("Envie o formulário com o vídeo.");
 let d;try{d=await req.formData()}catch{return bad("Formulário inválido.")}
 const teste=d.get("teste")==="1";if(teste&&!admin)return bad("Teste restrito à produção.",403);
 if(!teste&&Date.now()<OPEN)return bad("Inscrições em breve.",403);
 const nome=str(d,"nome",150),artistico=str(d,"artistico",150),whatsapp=str(d,"whatsapp",40),email=str(d,"email",200).toLowerCase(),nascimento=str(d,"nascimento",10),cidade=str(d,"cidade",120),instagram=str(d,"instagram",120),modalidade=str(d,"modalidade",50);
 if(nome.length<3||cidade.length<2||!/^\+?[\d\s().-]{10,25}$/.test(whatsapp)||whatsapp.replace(/\D/g,"").length<10||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!validAdult(nascimento)||!["Stand-up","Imitações","Personagem","Piadas","Outro"].includes(modalidade))return bad("Revise os dados obrigatórios. A idade mínima é 18 anos.");
 if(d.get("regulamento")!=="sim"||d.get("imagem")!=="sim"||d.get("versao")!=="2.1")return bad("É necessário aceitar o regulamento e autorizar o uso de imagem.");
 const v=d.get("video"), types={"video/mp4":"mp4","video/quicktime":"mov","video/webm":"webm"};
 if(!v||typeof v==="string"||!v.size||v.size>MAX||!types[v.type])return bad("Selecione um vídeo MP4, MOV ou WebM de até 20 MB.");
 const bytes=new Uint8Array(await v.slice(0,16).arrayBuffer()),box=String.fromCharCode(...bytes.slice(4,8));
 if(v.type==="video/webm"?!(bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163):!["ftyp","wide","moov","mdat","free","skip"].includes(box))return bad("O arquivo não parece ser um vídeo válido.");
 const id=crypto.randomUUID(),key="concurso/"+id+"."+types[v.type],created=new Date().toISOString();
 await e.RYNO_VIDEOS.put(key,await v.arrayBuffer(),{httpMetadata:{contentType:v.type}});
 try{
  if(Date.now()>=CLOSE)throw Error("closed");
  await e.RYNO_DB.prepare("INSERT INTO inscricoes(id,criado_em,teste,nome,artistico,whatsapp,email,nascimento,cidade,instagram,modalidade,versao_regulamento,aceite_regulamento,aceite_imagem,novidades,video_key,video_nome,video_tipo,video_bytes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,created,teste?1:0,nome,artistico,whatsapp,email,nascimento,cidade,instagram,modalidade,"2.1",1,1,d.get("novidades")==="sim"?1:0,key,str({get:()=>v.name},"",180)||"video."+types[v.type],v.type,v.size).run();
 }catch(err){try{await e.RYNO_VIDEOS.delete(key)}catch{}if(err.message==="closed")return bad("Inscrições encerradas.",403);throw err}
 return json({protocolo:id,teste},201);
}
async function api(req,e,url){
 if(url.hostname!=="rynoproducoes.pages.dev")return bad("Use o endereço oficial.",403);
 const path=url.pathname.slice(API.length),method=req.method;
 if(!["GET","HEAD","POST"].includes(method))return bad("Método não permitido.",405);
 if(method==="POST"&&req.headers.get("Origin")!==url.origin)return bad("Origem inválida.",403);
 const admin=await session(req,e);
 if(path==="status"&&method==="GET"){const configured=await isReady(e),now=Date.now();return json({ready:configured,closed:now>=CLOSE,open:configured&&now>=OPEN&&now<CLOSE,testAllowed:configured&&admin&&now<CLOSE,admin})}
 if(path==="login"&&method==="POST"){
  if(!await isReady(e))return bad("Área da produção aguardando configuração.",503);
  if(!await limit(req,e,"login",900000,8))return bad("Muitas tentativas. Aguarde 15 minutos.",429);
  if(Number(req.headers.get("Content-Length")||0)>4096)return bad("Solicitação inválida.",413);
  let data;try{data=await req.json()}catch{return bad("Solicitação inválida.")}
  const password=typeof data.password==="string"?data.password:"";
  if(password.length>512||!equal(await sign(e,password),await sign(e,e.RYNO_ADMIN_PASSWORD)))return bad("Senha incorreta.",401);
  const value=(Date.now()+8*3600000)+"."+crypto.randomUUID();return json({ok:true},200,{"Set-Cookie":cookie(value+"."+await sign(e,value),28800)});
 }
 if(path==="logout"&&method==="POST")return json({ok:true},200,{"Set-Cookie":cookie("",0)});
 if(path==="inscricoes"&&method==="POST")return upload(req,e,admin);
 if(!admin)return bad("Acesso restrito à produção.",401);
 if(path==="inscricoes"&&method==="GET"){
  const offset=Math.min(100000,Math.max(0,Math.floor(Number(url.searchParams.get("offset"))||0)));
  const rows=await e.RYNO_DB.prepare("SELECT id,criado_em,teste,nome,artistico,whatsapp,email,nascimento,cidade,instagram,modalidade,versao_regulamento,aceite_regulamento,aceite_imagem,novidades,video_nome,video_tipo,video_bytes,status FROM inscricoes ORDER BY criado_em DESC,id DESC LIMIT 51 OFFSET ?").bind(offset).all();
  const list=rows.results||[];return json({items:list.slice(0,50),next:list.length>50?offset+50:null});
 }
 const match=path.match(/^video\/([a-f0-9-]{36})$/);
 if(match&&["GET","HEAD"].includes(method)){
  const item=await e.RYNO_DB.prepare("SELECT video_key,video_tipo FROM inscricoes WHERE id=?").bind(match[1]).first();if(!item)return bad("Vídeo não encontrado.",404);
  const object=await e.RYNO_VIDEOS.get(item.video_key,req.headers.has("Range")?{range:req.headers}:{});if(!object)return bad("Vídeo não encontrado.",404);
  const h=new Headers({"Content-Type":item.video_tipo,"Cache-Control":"private, no-store","Accept-Ranges":"bytes","X-Content-Type-Options":"nosniff","Content-Disposition":"inline"});
  let code=200;if(object.range&&Number.isFinite(object.range.offset)&&Number.isFinite(object.range.length)){code=206;h.set("Content-Range","bytes "+object.range.offset+"-"+(object.range.offset+object.range.length-1)+"/"+object.size);h.set("Content-Length",String(object.range.length))}else h.set("Content-Length",String(object.size));
  return new Response(method==="HEAD"?null:object.body,{status:code,headers:h});
 }
 return bad("Rota não encontrada.",404);
}

export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith(API)){try{return await api(request,env,url)}catch{return bad("Erro no sistema. Tente novamente ou contate a produção.",500)}}
  if(url.pathname===PREFIX+"/producao"){url.pathname=PREFIX+"/producao/";return Response.redirect(url,302)}
  if(url.pathname.startsWith(PREFIX+"/producao/"))return env.ASSETS.fetch(request);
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
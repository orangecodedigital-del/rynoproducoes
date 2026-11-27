const PREFIX="/concurso-de-humor";
export default {
 async fetch(request,env){
  const url=new URL(request.url);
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
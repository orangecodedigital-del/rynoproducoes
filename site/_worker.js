// A rota pública é independente do código do concurso.
const PREFIX="/concurso-de-humor";
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname===PREFIX || url.pathname===PREFIX+"/index.html") {
      url.pathname=PREFIX+"/";return Response.redirect(url,301);
    }
    if(!url.pathname.startsWith(PREFIX+"/"))return env.ASSETS.fetch(request);
    if(!["GET","HEAD"].includes(request.method))return new Response("Método não disponível.",{status:405,headers:{Allow:"GET, HEAD"}});
    const origin=new URL(env.CONTEST_ORIGIN||"https://ryno-concursodehumor.pages.dev");
    const target=new URL(origin.origin);target.pathname=url.pathname.slice(PREFIX.length);target.search=url.search;
    try {
      const headers=new Headers(request.headers);headers.delete("host");headers.delete("cookie");headers.delete("authorization");
      const res=await fetch(target,{method:request.method,headers,redirect:"manual"});
      const out=new Headers(res.headers);
      const loc=out.get("location");
      if(loc){const next=new URL(loc,target);if(next.origin===origin.origin){url.pathname=PREFIX+next.pathname;url.search=next.search;url.hash=next.hash;out.set("location",url.toString());}}
      if((out.get("content-type")||"").includes("text/html"))out.set("cache-control","no-cache");
      return new Response(res.body,{status:res.status,statusText:res.statusText,headers:out});
    }catch{return new Response("Página do evento temporariamente indisponível.",{status:502,headers:{"Content-Type":"text/plain; charset=utf-8"}});}
  }
};
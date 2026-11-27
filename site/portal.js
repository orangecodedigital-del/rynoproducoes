(() => {
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navigation');
  menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); menu.textContent = open ? '×' : '☰'; });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded','false'); menu.textContent='☰'; }));
  const labels = {'em-breve':'Inscrições em breve',abertas:'Inscrições abertas',encerradas:'Inscrições encerradas',finalizado:'Evento finalizado'};
  const icons = {date:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18"/></svg>', location:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>'};
  function el(tag,cls,txt){ const n=document.createElement(tag); if(cls)n.className=cls; if(txt!==undefined)n.textContent=txt; return n; }
  function card(e){
    const a=el('article','event-card'), visual=el('div','event-visual'), img=el('img'); img.src=e.image; img.alt='Emblema de '+e.title; visual.append(img);
    const content=el('div','event-content'), line=el('div','event-topline'), status=el('span','status',labels[e.status]||labels['em-breve']); status.dataset.status=e.status; line.append(status,el('span','edition',e.category+' · '+e.edition));
    const meta=el('div','event-meta'); for(const [k,t] of [['date',e.date],['location',e.venue]]){if(!t)continue;const item=el('span'); item.innerHTML=icons[k];item.append(document.createTextNode(t));meta.append(item);}
    const link=el('a','button orange',e.status==='finalizado'?'Rever evento':'Conhecer evento'); link.href=location.protocol==='file:'?e.href:(e.slug||e.href);link.dataset.event=e.id; const arrow=el('span','','→'); arrow.setAttribute('aria-hidden','true');link.append(arrow);
    content.append(line,el('h3','',e.title),el('p','event-description',e.description),meta,link); a.append(visual,content);return a;
  }
  const events=Array.isArray(window.RYNO_EVENTS)?window.RYNO_EVENTS:[];const upcoming=events.filter(e=>e.status!=='finalizado'); const past=events.filter(e=>e.status==='finalizado');
  const list=document.getElementById('upcoming-events'); upcoming.forEach(e=>list.append(card(e)));if(!upcoming.length)list.append(el('p','','Novas datas em breve.'));
  if(past.length){document.getElementById('eventos-finalizados').hidden=false;past.forEach(e=>document.getElementById('past-events').append(card(e)));const link=el('a','','Eventos realizados');link.href='#eventos-finalizados';nav.insertBefore(link,nav.lastElementChild);link.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='☰';});}
})();

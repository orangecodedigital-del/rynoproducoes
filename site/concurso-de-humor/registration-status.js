// Encerramento: 18/12/2026, 23h59, horário de Brasília.
(() => {
  const deadline = Date.parse('2026-12-18T23:59:00-03:00');
  const closed = () => Date.now() >= deadline;
  window.RYNO_REGISTRATION = Object.freeze({deadline, closed});
  const update = () => {
    if (!closed()) return;
    const status = document.querySelector('[data-event="concurso-de-humor"]')?.closest('.event-card')?.querySelector('.status');
    if (status && status.dataset.status !== 'finalizado') {status.dataset.status='encerradas';status.textContent='Inscrições encerradas';}
    const ribbon=document.querySelector('.ribbon span');if(ribbon)ribbon.textContent='INSCRIÇÕES ENCERRADAS';
    const nav=document.querySelector('.ryno-nav-cta');if(nav)nav.textContent='Inscrições encerradas';
    const cta=document.querySelector('.cta.primary[href="#inscricao"] span:not(.arrow)');if(cta)cta.textContent='INSCRIÇÕES ENCERRADAS';
    const fields=document.getElementById('registration-fields');if(fields)fields.disabled=true;
    const submit=document.getElementById('submit-demo');if(submit){submit.disabled=true;submit.textContent='INSCRIÇÕES ENCERRADAS';}
    const message=document.getElementById('form-message');if(message)message.textContent='O período de inscrições foi encerrado. Acompanhe as próximas etapas do concurso.';
    const alert=document.querySelector('.form-alert');if(alert)alert.textContent='Não são aceitas novas inscrições após o encerramento.';
    const read=document.getElementById('read-confirm');if(read)read.disabled=true;
  };
  window.RYNO_REGISTRATION_UPDATE=update;
  document.addEventListener('DOMContentLoaded',update);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pageshow',update);
  const schedule=()=>{update();if(!closed())setTimeout(schedule,Math.min(60000,Math.max(1,deadline-Date.now())));};
  schedule();
})();
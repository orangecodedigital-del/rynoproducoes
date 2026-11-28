// Cadastro de eventos do portal. Status permitidos: em-breve, abertas, encerradas, finalizado.
// Alterar o status somente depois de confirmar a situação real das inscrições.
window.RYNO_EVENTS = [
  {
    id: "concurso-de-humor",
    title: "1º Concurso de Humor de Campos",
    category: "Humor",
    edition: "Edição 2027",
    date: "09, 16, 23 e 30 de janeiro de 2027 · 14h",
    venue: "Restaurante Canto da Praia · Farol de São Tomé",
    description: "A próxima grande risada pode ser sua. Uma competição que começa nas redes sociais e chega ao palco, com votação popular e R$ 1.000,00 para o campeão.",
    status: window.RYNO_REGISTRATION?.closed() ? "encerradas" : "abertas",
    image: "assets/emblema.webp",
    href: "/concurso-de-humor/",
    slug: "/concurso-de-humor/"
  }
];

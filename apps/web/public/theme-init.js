// Marca JS ativo antes da primeira pintura (habilita o estado oculto do Reveal).
document.documentElement.classList.add('js');

// /projetos/:slug e /servicos/:slug: pede a primeira tela (o LCP) antes do script do app. Mesmo corte de largura do ProjectTour.
(function () {
  var meta = document.querySelector('meta[name="first-screen"]');
  var route = location.pathname.match(/^\/((?:projetos|servicos)\/[^/]+)\/?$/);
  var map = meta && route && JSON.parse(meta.content);
  // Só chave própria: um nome herdado de Object não pode virar preload.
  if (!map || !Object.prototype.hasOwnProperty.call(map, route[1])) return;
  var shots = map[route[1]];
  var link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.fetchPriority = 'high';
  link.href = shots[window.matchMedia('(max-width: 56.25rem)').matches ? 1 : 0];
  document.head.appendChild(link);
})();

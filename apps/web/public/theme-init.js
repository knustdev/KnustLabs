// Aplica o tema claro salvo antes da primeira pintura. Default escuro vem do data-theme no index.html.
try {
  var t = localStorage.getItem('theme');
  if (t === 'light') document.documentElement.dataset.theme = 'light';
} catch {
  // localStorage indisponível: mantém o padrão escuro.
}

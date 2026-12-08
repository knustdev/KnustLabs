// Marca JS ativo antes da primeira pintura (habilita o estado oculto do Reveal).
document.documentElement.classList.add('js');
// Aplica o tema escuro salvo antes da primeira pintura. Default claro vem do data-theme no index.html.
try {
  var t = localStorage.getItem('theme');
  if (t === 'dark') document.documentElement.dataset.theme = 'dark';
} catch {
  // localStorage indisponível: mantém o padrão claro.
}

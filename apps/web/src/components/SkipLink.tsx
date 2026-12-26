/** Skip link without a history entry: a native hash jump would make the router restore an old scroll position. */
export function SkipLink({ target }: { target: string }) {
  return (
    <a
      href={`#${target}`}
      className="skip-link"
      onClick={(e) => {
        e.preventDefault();
        const el = document.getElementById(target);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView();
      }}
    >
      Ir para o conteúdo
    </a>
  );
}

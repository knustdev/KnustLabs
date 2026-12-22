/** Stub of the Labs home. Sections are filled in by the next slice. */
export function LabsHome() {
  return (
    <>
      <section className="lb-hero" aria-labelledby="labs-titulo">
        <h1 id="labs-titulo">Knust Labs</h1>
      </section>
      <section id="servicos" tabIndex={-1} aria-label="Serviços" />
      <section id="projetos" tabIndex={-1} aria-label="Projetos" />
      <section id="processo" tabIndex={-1} aria-label="Processo" />
    </>
  );
}

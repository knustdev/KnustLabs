import { useReveal } from '../hooks/useReveal';
import { LabsHero } from '../labs/LabsHero';
import { LabsProblems } from '../labs/LabsProblems';
import '../labs/labs-hero.css';

/** Labs home. Services, projects and process are stubs until the next slices. */
export function LabsHome() {
  useReveal('labs-home');
  return (
    <>
      <LabsHero />
      <LabsProblems />
      <section id="servicos" tabIndex={-1} aria-label="Serviços" />
      <section id="projetos" tabIndex={-1} aria-label="Projetos" />
      <section id="processo" tabIndex={-1} aria-label="Processo" />
    </>
  );
}

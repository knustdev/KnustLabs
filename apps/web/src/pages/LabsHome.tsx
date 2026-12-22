import { useReveal } from '../hooks/useReveal';
import { LabsHero } from '../labs/LabsHero';
import { LabsFlow } from '../labs/LabsFlow';
import { LabsProblems } from '../labs/LabsProblems';
import { LabsProcess } from '../labs/LabsProcess';
import '../labs/labs-hero.css';
import '../labs/labs-flow.css';

/** Labs home. Services, projects and process are stubs until the next slices. */
export function LabsHome() {
  useReveal('labs-home');
  return (
    <>
      <LabsHero />
      <LabsProblems />
      <LabsFlow />
      <section id="servicos" tabIndex={-1} aria-label="Serviços" />
      <section id="projetos" tabIndex={-1} aria-label="Projetos" />
      <LabsProcess />
    </>
  );
}

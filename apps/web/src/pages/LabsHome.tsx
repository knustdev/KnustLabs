import { useReveal } from '../hooks/useReveal';
import { LabsHero } from '../labs/LabsHero';
import { LabsFlow } from '../labs/LabsFlow';
import { LabsProblems } from '../labs/LabsProblems';
import { LabsProcess } from '../labs/LabsProcess';
import { LabsProjects } from '../labs/LabsProjects';
import { LabsServices } from '../labs/LabsServices';
import '../labs/labs-hero.css';
import '../labs/labs-flow.css';

/** Labs home. Differentials, FAQ and contact come in the next slices. */
export function LabsHome() {
  useReveal('labs-home');
  return (
    <>
      <LabsHero />
      <LabsProblems />
      <LabsFlow />
      <LabsServices />
      <LabsProjects />
      <LabsProcess />
    </>
  );
}

import { useReveal } from '../hooks/useReveal';
import { LabsStory } from '../labs/story/LabsStory';
import { LabsFlow } from '../labs/LabsFlow';
import { LabsProblems } from '../labs/LabsProblems';
import { LabsProcess } from '../labs/LabsProcess';
import { LabsProjects } from '../labs/LabsProjects';
import { LabsServices } from '../labs/LabsServices';
import { LabsCta, LabsDifferentials, LabsFaq } from '../labs/LabsClose';
import '../labs/labs-hero.css';
import '../labs/labs-flow.css';
import '../labs/labs-close.css';

/** Labs home. */
export function LabsHome() {
  useReveal('labs-home');
  return (
    <>
      <LabsStory />
      <LabsProblems />
      <LabsFlow />
      <LabsServices />
      <LabsProjects />
      <LabsProcess />
      <LabsDifferentials />
      <LabsFaq />
      <LabsCta />
    </>
  );
}

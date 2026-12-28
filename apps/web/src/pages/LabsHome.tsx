import { LabsStory } from '../labs/story/LabsStory';
import { LabsHours } from '../labs/LabsHours';
import { LabsProcess } from '../labs/LabsProcess';
import { LabsProjects } from '../labs/LabsProjects';
import { LabsServices } from '../labs/LabsServices';
import { LabsCta, LabsFaq } from '../labs/LabsClose';
import '../labs/labs-hero.css';
import '../labs/story/story.css';
import '../labs/labs-flow.css';
import '../labs/labs-close.css';

/** Labs home. */
export function LabsHome() {
  return (
    <div className="lb-home">
      <LabsStory />
      <LabsHours />
      <LabsServices />
      <LabsProjects />
      <LabsProcess />
      <LabsFaq />
      <LabsCta />
    </div>
  );
}

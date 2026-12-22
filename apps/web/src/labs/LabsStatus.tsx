import { PROJECT_STATUS_LABELS, type ProjectStatus } from '../content/labs';

/** Readable status badge: text label plus a colored dot (the dot is decorative). */
export function LabsStatus({ status }: { status: ProjectStatus }) {
  return (
    <span className="lb-status" data-status={status}>
      <span className="lb-status-dot" aria-hidden="true" />
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}

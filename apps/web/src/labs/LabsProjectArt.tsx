import { PROJECTS } from '../content/labs';

/** Abstract decorative panel per project (no screenshots, no figures). Always aria-hidden. */
export function LabsProjectArt({ slug }: { slug: string }) {
  const variant = Math.max(0, PROJECTS.findIndex((p) => p.slug === slug)) % 3;
  return (
    <svg className="lb-art" viewBox="0 0 160 100" fill="none" aria-hidden="true" focusable="false" data-variant={variant}>
      <rect className="lb-art-frame" x="1" y="1" width="158" height="88" rx="6" />
      <rect className="lb-art-bar" x="1" y="1" width="158" height="12" rx="6" />
      {variant === 0 && (
        <>
          <rect className="lb-art-fill" x="14" y="62" width="14" height="16" rx="2" />
          <rect className="lb-art-accent" x="36" y="48" width="14" height="30" rx="2" />
          <rect className="lb-art-fill" x="58" y="54" width="14" height="24" rx="2" />
          <rect className="lb-art-accent" x="80" y="36" width="14" height="42" rx="2" />
          <path className="lb-art-line" d="M104 30h42M104 42h30M104 54h36" />
        </>
      )}
      {variant === 1 && (
        <>
          <circle className="lb-art-accent" cx="34" cy="50" r="9" />
          <circle className="lb-art-fill" cx="80" cy="32" r="9" />
          <circle className="lb-art-fill" cx="80" cy="68" r="9" />
          <circle className="lb-art-accent" cx="126" cy="50" r="9" />
          <path className="lb-art-line" d="M43 50l28-14M43 50l28 14M89 32l28 14M89 68l28-14" />
        </>
      )}
      {variant === 2 && (
        <>
          <rect className="lb-art-fill" x="14" y="24" width="40" height="54" rx="3" />
          <path className="lb-art-line" d="M22 36h24M22 46h24M22 56h16" />
          <path className="lb-art-line" d="M64 51h20" />
          <rect className="lb-art-accent" x="94" y="24" width="52" height="54" rx="3" />
          <path className="lb-art-line" d="M104 38h32M104 48h32M104 58h22" />
        </>
      )}
      <path className="lb-art-trail" d="M12 84h136" />
      <path className="lb-art-base" d="M0 92h160l-7 7H7z" />
    </svg>
  );
}

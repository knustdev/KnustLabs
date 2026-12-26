import { setMotionPaused, useMotionPaused } from '../lib/motion';

export function MotionToggle({ className = 'motion-toggle' }: { className?: string }) {
  const paused = useMotionPaused();
  return (
    <button type="button" className={className} onClick={() => setMotionPaused(!paused)}>
      {paused ? 'Retomar animação' : 'Pausar animação'}
    </button>
  );
}

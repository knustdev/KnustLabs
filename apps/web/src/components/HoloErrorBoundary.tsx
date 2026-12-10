import { Component, type ReactNode } from 'react';
import { setStageStatus } from '../lib/faceStateStore';

interface Props {
  children: ReactNode;
}

/** 3D failures must never take the page down: render nothing and show the poster. */
export class HoloErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(): void {
    setStageStatus('fallback');
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

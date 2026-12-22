import { Component, type ReactNode } from 'react';

/** If the 3D scene fails (driver bug, lost context, blocked texture), the film continues from the satellite descent. */
export class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('3D Solar System unavailable; continuing with the satellite descent.', error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

import React from 'react';

interface BoundaryProps {
  children: React.ReactNode;
  /** What to show instead if the 3D scene fails. */
  fallback?: React.ReactNode;
  /** Called once when the scene fails, so the caller can carry on without it. */
  onError?: () => void;
}

/** A failed 3D scene must never take the page down with it. */
export class Boundary extends React.Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}

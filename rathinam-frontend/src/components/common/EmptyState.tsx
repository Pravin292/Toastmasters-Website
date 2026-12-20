import React from 'react';

interface EmptyStateProps {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}

/** Shown where a list would be when there is nothing to list yet. */
export const EmptyState: React.FC<EmptyStateProps> = ({ title, children, action }) => (
  <div className="empty-state">
    <h3>{title}</h3>
    {children && <p>{children}</p>}
    {action}
  </div>
);

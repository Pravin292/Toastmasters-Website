import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Buttons for the right-hand side. */
  actions?: React.ReactNode;
}

/** The title row every page starts with. */
export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions }) => (
  <div className="page-header">
    <div>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
    {actions && <div className="page-header-actions">{actions}</div>}
  </div>
);

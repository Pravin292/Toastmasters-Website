import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface TextLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to?: string;
  quiet?: boolean;
  children: ReactNode;
}

/** Inline link. "quiet" links inherit the text colour and only underline on hover (used in navigation and footers). */
export function TextLink({ to, quiet, className, children, ...rest }: TextLinkProps) {
  const cls = ['link', quiet && 'link--quiet', className].filter(Boolean).join(' ');
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  return <a className={cls} {...rest}>{children}</a>;
}

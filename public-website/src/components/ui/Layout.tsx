import type { ElementType, HTMLAttributes, ReactNode } from 'react';

interface BoxProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  children?: ReactNode;
}

const join = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(' ');

export function Container({ as: Tag = 'div', narrow, className, ...rest }: BoxProps & { narrow?: boolean }) {
  return <Tag className={join('container', narrow && 'container--text', className)} {...rest} />;
}

/** A page section. "tone" picks the background: the page colour, the quiet ivory or charcoal. */
export function Section({ as: Tag = 'section', tone = 'page', className, ...rest }: BoxProps & { tone?: 'page' | 'quiet' | 'dark' }) {
  return (
    <Tag
      className={join('section', tone === 'quiet' && 'section--quiet', tone === 'dark' && 'section--dark tone-dark', className)}
      {...rest}
    />
  );
}

export function Stack({ as: Tag = 'div', gap, className, ...rest }: BoxProps & { gap?: 'sm' | 'md' | 'lg' | 'xl' }) {
  return <Tag className={join('stack', className)} data-gap={gap} {...rest} />;
}

export function Cluster({ as: Tag = 'div', className, ...rest }: BoxProps) {
  return <Tag className={join('cluster', className)} {...rest} />;
}

export function Grid({ as: Tag = 'div', className, ...rest }: BoxProps) {
  return <Tag className={join('grid', className)} {...rest} />;
}

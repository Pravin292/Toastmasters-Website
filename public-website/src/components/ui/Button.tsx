import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

type Variant = 'primary' | 'secondary' | 'quiet';
type Size = 'sm' | 'md' | 'lg';

interface Common {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

type AsButton = Common & ButtonHTMLAttributes<HTMLButtonElement> & { to?: never; href?: never };
type AsLink = Common & AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; href?: never };
type AsAnchor = Common & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; to?: never };
export type ButtonProps = AsButton | AsLink | AsAnchor;

const classes = (variant: Variant, size: Size, extra?: string) =>
  ['btn', variant !== 'primary' && `btn--${variant}`, size !== 'md' && `btn--${size}`, extra].filter(Boolean).join(' ');

/** One button, three jobs: an action (button), a route inside the site (to) or a page elsewhere (href). */
export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(props, ref) {
  const { variant = 'primary', size = 'md', icon, children, className, ...rest } = props;
  const cls = classes(variant, size, className);
  const content = (
    <>
      {children}
      {icon}
    </>
  );
  if ('to' in rest && rest.to !== undefined) {
    const { to, ...a } = rest as AsLink;
    return <Link ref={ref as React.Ref<HTMLAnchorElement>} to={to} className={cls} {...a}>{content}</Link>;
  }
  if ('href' in rest && rest.href !== undefined) {
    return <a ref={ref as React.Ref<HTMLAnchorElement>} className={cls} {...(rest as AsAnchor)}>{content}</a>;
  }
  const b = rest as AsButton;
  return <button ref={ref as React.Ref<HTMLButtonElement>} type={b.type ?? 'button'} className={cls} {...b}>{content}</button>;
});

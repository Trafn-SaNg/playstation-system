import type { AnchorHTMLAttributes, ReactNode } from 'react';

type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string;
  children: ReactNode;
};

/**
 * Uses a native navigation so links remain reliable in the Vinext production
 * runtime, whose current client-side RSC prefetch handler can swallow clicks.
 */
export default function AppLink({ href, children, ...props }: AppLinkProps) {
  return <a href={href} {...props}>{children}</a>;
}

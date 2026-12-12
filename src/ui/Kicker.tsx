import type { HTMLAttributes } from 'react';

export function Kicker({ className = '', ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={`kicker ${className}`} {...rest} />;
}

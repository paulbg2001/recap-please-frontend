import type { HTMLAttributes } from 'react';

type Props = HTMLAttributes<HTMLElement> & { as?: 'div' | 'h1' | 'h2' | 'h3' };

/** Anton, uppercase. Size it with a class or text-[..cqw]. */
export function Display({ as: Element = 'div', className = '', ...rest }: Props) {
  return <Element className={`display ${className}`} {...rest} />;
}

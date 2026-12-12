import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'glass';
  /** Inside the story: the button keeps its own gestures, so tapping it doesn't navigate. */
  interactive?: boolean;
};

export function Button({ variant = 'primary', interactive, className = '', type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`btn ${variant === 'glass' ? 'glass' : ''} ${className}`}
      data-interactive={interactive || undefined}
      {...rest}
    />
  );
}

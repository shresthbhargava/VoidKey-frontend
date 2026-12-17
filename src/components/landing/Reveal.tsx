import React from 'react';
import { useInView } from '../../hooks/useInView';

/** Fades its content up when it scrolls into view. `delay` staggers siblings (ms). */
export const Reveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'section' | 'li';
}> = ({ children, delay = 0, className = '', as: Tag = 'div' }) => {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`reveal ${inView ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
};

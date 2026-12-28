'use client';

import type { ComponentPropsWithoutRef, ElementType, ReactElement } from 'react';
import { createContext } from 'react';

type OwnProps = {
  /** Required prop. */
  label: string;
  /**
   * Optional prop with a tag.
   * @default 'md'
   */
  size?: 'sm' | 'md';
};

/** Native attributes come from React and need no local description. */
export type DocumentedProps<T extends ElementType = 'button'> = OwnProps & {
  /** Element to render. */
  as?: T;
} & Omit<ComponentPropsWithoutRef<T>, keyof OwnProps | 'as'>;

/** Accessibility contract: renders the native `button` role with native keyboard activation. */
export const Documented = <T extends ElementType = 'button'>({ label }: DocumentedProps<T>): ReactElement => (
  <button type="button">{label}</button>
);

/** Accessibility contract: adds no role or keyboard behavior. */
export const NoProps = () => <hr />;

// Neither is a component: a private helper, and a context whose value is not a set of props.
const Private = (props: { undocumented: string }) => <i>{props.undocumented}</i>;
export const DocumentedContext = createContext<{ undocumented: string } | null>(null);
export const renderPrivate = () => <Private undocumented="" />;

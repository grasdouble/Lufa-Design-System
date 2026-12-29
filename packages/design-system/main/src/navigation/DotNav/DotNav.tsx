'use client';

import type { ComponentPropsWithoutRef } from 'react';
import { forwardRef } from 'react';

import styles from './DotNav.module.css';

/**
 * Represents a single navigable section in the DotNav.
 */
export type DotNavSection = {
  /** Unique identifier matching the target element's `id` attribute */
  id: string;
  /** Human-readable label shown as a tooltip on hover (and always for the active section) */
  label: string;
};

/**
 * Props for the DotNav component.
 */
export type DotNavProps = {
  /** List of sections to display as dots */
  sections: DotNavSection[];
  /** The `id` of the currently active section */
  activeId: string;
  /** Called when a dot is clicked, receives the section `id` */
  onSelect: (id: string) => void;
  /**
   * Side of the viewport to attach the nav to
   * @default 'right'
   */
  position?: 'left' | 'right';
  /**
   * Accessible name of the navigation landmark
   * @default 'Page sections'
   */
  'aria-label'?: string;
  /**
   * Accessible name of the navigation landmark. `aria-label` wins when both are given.
   * @deprecated Use `aria-label`. This prop goes away in the next major version.
   */
  ariaLabel?: string;
} & Omit<ComponentPropsWithoutRef<'nav'>, 'onSelect'>;

/**
 * DotNav - Vertical dot navigation for multi-section SPAs
 *
 * A fixed, vertically-centered navigation component made of small clickable dots.
 * Each dot corresponds to a full-screen section. The active section's label is
 * always visible; other labels appear on hover.
 *
 * Pair with `useScrollSpy` to automatically track the active section as the
 * user scrolls.
 *
 * Accessibility contract: renders a labeled `nav` containing native buttons.
 * The active button exposes `aria-current="location"` and all dots are keyboard
 * operable. Visible labels are hidden from assistive technology to avoid
 * duplicating each button's accessible name. In forced colors the active dot is
 * filled and the others are outlined.
 *
 * @example
 * ```tsx
 * <DotNav
 *   sections={[
 *     { id: 'hero', label: 'Home' },
 *     { id: 'about', label: 'About' },
 *   ]}
 *   activeId="hero"
 *   onSelect={(id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}
 * />
 * ```
 */
export const DotNav = forwardRef<HTMLElement, DotNavProps>(
  (
    {
      sections,
      activeId,
      onSelect,
      position = 'right',
      ariaLabel = 'Page sections',
      'aria-label': label = ariaLabel,
      className,
      ...rest
    },
    ref
  ) => (
    <nav
      ref={ref}
      className={`${styles['dot-nav']} ${styles[`dot-nav--${position}`]}${className ? ` ${className}` : ''}`}
      aria-label={label}
      {...rest}
    >
      {sections.map(({ id, label }) => {
        const isActive = activeId === id;
        return (
          <div key={id} className={`${styles['dot-nav-item']}${isActive ? ` ${styles['dot-nav-item--active']}` : ''}`}>
            {/* aria-hidden prevents double announcement since the button already carries the label */}
            <span className={styles['dot-nav-label']} aria-hidden="true">
              {label}
            </span>
            <button
              type="button"
              className={`${styles['dot-nav-dot']}${isActive ? ` ${styles['dot-nav-dot--active']}` : ''}`}
              onClick={() => onSelect(id)}
              aria-label={label}
              aria-current={isActive ? 'location' : undefined}
            />
          </div>
        );
      })}
    </nav>
  )
);

DotNav.displayName = 'DotNav';

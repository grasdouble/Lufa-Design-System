'use client';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { useIsClient } from '../../hooks/useIsClient';

export type PortalProps = {
  /**
   * The content to render inside the portal.
   */
  children?: ReactNode;
  /**
   * The container element to render into.
   * Defaults to document.body
   */
  container?: HTMLElement | null;
};

/**
 * Portal Component
 *
 * Renders children into a DOM node that exists outside the DOM hierarchy of the parent component.
 * Useful for Modals, Tooltips, Popovers, etc.
 *
 * Renders nothing on the server and during hydration, then mounts its children, so
 * server markup always matches the first client render.
 *
 * Accessibility contract: Portal adds no element, role, or keyboard behavior. Moving
 * content changes its position in the DOM and therefore the tab and reading order;
 * consumers must manage focus and ARIA relationships for overlays.
 *
 * @example
 * ```tsx
 * <Portal>
 *   <div className="modal">I am in the body!</div>
 * </Portal>
 * ```
 */
export const Portal = ({ children, container }: PortalProps) => {
  const isClient = useIsClient();
  if (!isClient) return null;

  const mountNode = container ?? document.body;

  return createPortal(children, mountNode);
};

Portal.displayName = 'Portal';

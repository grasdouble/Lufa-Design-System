'use client';

import type { ReactElement, Ref, RefObject } from 'react';
import { Children, cloneElement, isValidElement, useCallback, useEffect, useRef } from 'react';

type Props = Record<string, unknown>;
type Handler = (event: unknown) => void;

const isHandler = (name: string, value: unknown): value is Handler =>
  /^on[A-Z]/.test(name) && typeof value === 'function';

/**
 * Adds the props of an overlay to those of its trigger. Both handlers run, the one of the trigger
 * first, so that the overlay can respect `preventDefault()`. Descriptions are joined. Any other prop
 * of the overlay wins, unless it is undefined.
 */
function mergeProps(triggerProps: Props, overlayProps: Props): Props {
  const merged: Props = {};
  for (const [name, value] of Object.entries(overlayProps)) {
    const own = triggerProps[name];
    if (value === undefined) continue;
    if (isHandler(name, value) && isHandler(name, own)) {
      merged[name] = ((event) => {
        own(event);
        value(event);
      }) satisfies Handler;
    } else if (name === 'aria-describedby' && own) {
      merged[name] = `${own as string} ${value as string}`;
    } else {
      merged[name] = value;
    }
  }
  return merged;
}

/** Gives an element to a ref of either kind. Returns the function that takes it back. */
function attach<T>(ref: Ref<T> | undefined, element: T): () => void {
  if (typeof ref === 'function') {
    const cleanup = ref(element);
    return typeof cleanup === 'function' ? cleanup : () => void ref(null);
  }
  if (ref) ref.current = element;
  return () => {
    if (ref) ref.current = null;
  };
}

/** The ref to give to `useTrigger`. Reports a trigger that does not pass it to an element. */
export function useTriggerRef(): RefObject<HTMLElement | null> {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!ref.current) {
      console.error('The trigger of an overlay must pass its ref and its props to the element it renders.');
    }
  }, []);
  return ref;
}

/**
 * The element of a trigger. The one that a server component wrote can arrive as a lazy node, which has
 * no props to read: `Children` resolves it, and suspends until it is there.
 */
const resolveElement = (trigger: ReactElement): ReactElement =>
  isValidElement(trigger) ? trigger : (Children.toArray(trigger)[0] as ReactElement);

/**
 * Returns the trigger of an overlay with the props and the ref that the overlay adds to it. It keeps
 * its own ref and handlers, so several overlays can share a trigger.
 *
 * A component used as a trigger must pass its ref and its props to the element it renders.
 */
export function useTrigger<T extends ReactElement | undefined>(
  trigger: T,
  overlayRef: Ref<HTMLElement> | undefined,
  overlayProps: Props
): T {
  const element = trigger && resolveElement(trigger);
  const triggerProps = (element?.props ?? {}) as Props;
  const triggerRef = triggerProps.ref as Ref<HTMLElement> | undefined;

  // Stable, so that the ref of the trigger is not called at every render.
  const ref = useCallback(
    (node: HTMLElement) => {
      const detachers = [attach(triggerRef, node), attach(overlayRef, node)];
      return () => {
        for (const detach of detachers) detach();
      };
    },
    [triggerRef, overlayRef]
  );

  if (!element) return trigger;
  return cloneElement(element as ReactElement<Props>, { ...mergeProps(triggerProps, overlayProps), ref }) as T;
}

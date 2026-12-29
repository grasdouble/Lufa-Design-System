'use client';

import type { ComponentPropsWithoutRef } from 'react';
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';

import type { Toast, ToastStore } from './toastStore';
import { Link } from '../../content/Link';
import { Text } from '../../content/Text';
import { IconButton } from '../../interaction/IconButton';
import { isShown, tryToShow } from '../../overlay/internal/anchoredSurface';
import { getTopModal, subscribeToModals } from '../../overlay/internal/modalStack';
import { VisuallyHidden } from '../../utility/VisuallyHidden';
import { Alert } from '../Alert';
import { stackRegion } from './stackRegion';
import styles from './Toaster.module.css';

/** Toasts on screen at once. The others wait. */
const VISIBLE_COUNT = 3;

/** Time in milliseconds a live region needs to be known by the browser before its content changes. */
const MESSAGE_DELAY = 100;

/** Longest delay of `setTimeout`, in milliseconds. It runs at once with a longer one, `Infinity` included. */
const LONGEST_DELAY = 2 ** 31 - 1;

/**
 * Time each toast has spent on screen, and key of its message once it is in a live region. They are
 * not in the state of a component, because every component is mounted again when a modal opens or closes.
 */
const shownTimes = new WeakMap<Toast, number>();
const messageKeys = new WeakMap<Toast, number>();
let messageCount = 0;

const EMPTY: readonly Toast[] = [];

const subscribeToVisibility = (listener: () => void) => {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
};

/** Props for the `Toaster` component. */
export type ToasterProps = {
  /** Toasts to show, from `createToastStore`. Render one `Toaster` for each store. */
  store: ToastStore;

  /**
   * Time a toast stays on screen, in milliseconds, unless it has its own. `Infinity` disables the
   * expiry, for a setting of the app. Errors and toasts with an action never expire.
   * @default 6000
   */
  duration?: number;

  /**
   * Accessible name of the region that holds the toasts.
   * @default 'Notifications'
   */
  label?: string;

  /**
   * Accessible name of the dismiss buttons.
   * @default 'Dismiss'
   */
  dismissLabel?: string;
};

type LiveRegionsProps = Pick<ToasterProps, 'store'> & { toasts: readonly Toast[]; modal: HTMLElement | null };

/** The two hidden regions. A message is a new node, added once, after its region. */
const LiveRegions = ({ store, toasts, modal }: LiveRegionsProps) => {
  const [messages, setMessages] = useState(EMPTY);
  const isWaiting = toasts.slice(0, VISIBLE_COUNT).some((toast) => !messageKeys.has(toast));

  useEffect(() => {
    if (!isWaiting) return undefined;
    const timer = setInterval(() => {
      // The regions of a closing modal go away with it, so the messages wait for the next ones.
      if (modal?.dataset.state === 'closing') return;
      const current = store.getSnapshot();
      const added = current.slice(0, VISIBLE_COUNT).filter((toast) => !messageKeys.has(toast));
      for (const toast of added) messageKeys.set(toast, ++messageCount);
      setMessages((previous) => [...previous.filter((toast) => current.includes(toast)), ...added]);
    }, MESSAGE_DELAY);
    return () => clearInterval(timer);
  }, [store, modal, isWaiting]);

  const [errors, others] = [true, false].map((isError) =>
    messages
      .filter((toast) => toasts.includes(toast) && (toast.variant === 'error') === isError)
      .map((toast) => (
        <Fragment key={messageKeys.get(toast)}>
          <p>{toast.title}</p>
          {toast.description && <p>{toast.description}</p>}
        </Fragment>
      ))
  );

  // Both roles are atomic by default: each new message would come with the ones before it.
  return (
    <>
      <VisuallyHidden as="div" role="status" aria-atomic={false}>
        {others}
      </VisuallyHidden>
      <VisuallyHidden as="div" role="alert" aria-atomic={false}>
        {errors}
      </VisuallyHidden>
    </>
  );
};

type ToastItemProps = Required<Pick<ToasterProps, 'store' | 'duration' | 'dismissLabel'>> & {
  toast: Toast;
  isPaused: boolean;
} & ComponentPropsWithoutRef<'li'>;

/** One visible toast, and its timer. */
const ToastItem = ({ store, duration, dismissLabel, toast, isPaused, ...props }: ToastItemProps) => {
  const titleId = `lufa-toast-${useId()}`;
  const [isNew] = useState(() => !shownTimes.has(toast));
  const { id, title, description, variant, action } = toast;
  const lifetime = variant === 'error' || action ? Infinity : (toast.duration ?? duration);

  useEffect(() => {
    const shownTime = shownTimes.get(toast) ?? 0;
    shownTimes.set(toast, shownTime);
    if (isPaused || lifetime > LONGEST_DELAY) return undefined;
    const start = performance.now();
    const timer = setTimeout(() => store.dismiss(id), lifetime - shownTime);
    return () => {
      clearTimeout(timer);
      shownTimes.set(toast, shownTime + performance.now() - start);
    };
  }, [store, toast, id, lifetime, isPaused]);

  return (
    <li {...props} className={clsx(isNew && styles.entering)}>
      <Alert
        role="group"
        aria-live="off"
        aria-labelledby={titleId}
        tabIndex={-1}
        variant={variant}
        className={styles.toast}
      >
        <Text as="div" className={styles.content}>
          <p id={titleId} className={clsx(styles.text, styles.title)}>
            {title}
          </p>
          {description && <p className={styles.text}>{description}</p>}
          {action && (
            <Link
              as="button"
              onClick={() => {
                action.onAction();
                // The action may have replaced its own toast, for instance to show its progress.
                if (store.getSnapshot().includes(toast)) store.dismiss(id);
              }}
            >
              {action.label}
            </Link>
          )}
        </Text>
        <IconButton icon="x" size="sm" label={dismissLabel} onClick={() => store.dismiss(id)} />
      </Alert>
    </li>
  );
};

type ToastRegionProps = Required<ToasterProps> & { toasts: readonly Toast[] };

/** The visible toasts. Mounted while there is at least one, in the place where the user can reach it. */
const ToastRegion = ({ toasts, label, ...props }: ToastRegionProps) => {
  const { store } = props;
  const regionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const previousFocus = useRef<HTMLElement>(null);
  const focusedIndex = useRef<number>(undefined);
  const [hoveredId, setHoveredId] = useState<string>();
  // Only for the keyboard: a focus left by the mouse would stop the timers until the next click elsewhere.
  const [focusedId, setFocusedId] = useState<string>();
  const isPageHidden = useSyncExternalStore(subscribeToVisibility, () => document.hidden);

  const visible = toasts.slice(0, VISIBLE_COUNT);
  const isVisible = (toastId: string) => visible.some(({ id }) => id === toastId);
  // Nothing reports that the pointer or the focus leaves a toast when the toast itself goes away.
  if (hoveredId !== undefined && !isVisible(hoveredId)) setHoveredId(undefined);
  if (focusedId !== undefined && !isVisible(focusedId)) setFocusedId(undefined);

  useLayoutEffect(() => {
    const region = regionRef.current!;
    // Safari 16 has no popover: the z-index of the region places it above the page.
    tryToShow(region);
    // Again if the browser refused, because it was closing a popup: a toast can come from a focus event.
    const retry = isShown(region) ? undefined : setTimeout(() => tryToShow(region));
    const unstack = stackRegion(region);
    return () => {
      clearTimeout(retry);
      unstack();
    };
  }, []);

  // A modal that opens takes the toasts in, then gives the focus back to the element that has it now.
  useLayoutEffect(
    () =>
      subscribeToModals(() => {
        const list = listRef.current!;
        if (getTopModal()?.contains(list) || !list.contains(document.activeElement)) return;
        previousFocus.current?.focus({ preventScroll: true });
      }),
    []
  );

  // Runs before React removes a toast. The focus first leaves it for the element that had it before,
  // so that a modal opened by the action gives the focus back to that element.
  useLayoutEffect(
    () =>
      store.subscribe(() => {
        const items = Array.from(listRef.current!.children);
        const index = items.findIndex((item) => item.contains(document.activeElement));
        if (index === -1) return;
        focusedIndex.current = index;
        const remaining = store.getSnapshot();
        if (remaining.some(({ id }) => id === toasts[index].id)) return;
        previousFocus.current?.focus({ preventScroll: index < remaining.length });
      }),
    [store, toasts]
  );

  // Then it goes to the toast now in that place, unless the new content of the toast still has it.
  // After every layout effect, because the page is inert once a modal is open.
  useEffect(() => {
    if (focusedIndex.current === undefined) return;
    const item = listRef.current!.children.item(focusedIndex.current);
    if (!item?.contains(document.activeElement)) item?.querySelector<HTMLElement>('[role="group"]')?.focus();
    focusedIndex.current = undefined;
  }, [toasts]);

  return (
    <section ref={regionRef} popover="manual" aria-label={label} className={styles.toaster}>
      <ol ref={listRef} className={styles.list}>
        {visible.map((toast) => (
          <ToastItem
            key={toast.id}
            {...props}
            toast={toast}
            isPaused={isPageHidden || hoveredId !== undefined || focusedId !== undefined}
            onPointerEnter={() => setHoveredId(toast.id)}
            onPointerLeave={() => setHoveredId(undefined)}
            onFocus={({ target, relatedTarget }) => {
              if (relatedTarget && !listRef.current!.contains(relatedTarget)) {
                previousFocus.current = relatedTarget as HTMLElement;
              }
              if (target.matches(':focus-visible')) setFocusedId(toast.id);
            }}
            onBlur={({ target }) => {
              // When the window loses the focus, the element stays the active one.
              if (target !== document.activeElement) setFocusedId(undefined);
            }}
          />
        ))}
      </ol>
    </section>
  );
};

/**
 * Shows the toasts of a store at the bottom of the viewport, three at a time. Render it once, at the
 * root of the app, for each store made with `createToastStore`.
 *
 * It follows the `data-theme`, `data-mode` and `dir` of the place where it is rendered. While a
 * `Modal` is open, it moves into the topmost one, because the rest of the page is inert.
 *
 * Accessibility contract: the text of each toast is added to one of two permanent hidden live
 * regions, with the `alert` role for errors and the `status` role for the others, when the toast
 * becomes visible. The visible toasts are in a region named by `label`; each is a `group` named by
 * its title, with `aria-live` off. Focus does not move when a toast arrives. Keyboard: Tab reaches
 * the action, then the dismiss button; after a dismissal from inside, the focus goes to the next
 * toast, or returns to the element that had it before. Errors and toasts with an action stay until
 * they are dismissed. The timers of the others pause on hover, on keyboard focus inside (as
 * matched by `:focus-visible`), and while the page is hidden, and those of the toasts that wait for a
 * place do not run. When a toast expires with a focus left by the mouse, that focus moves on as after
 * a dismissal. With reduced motion, toasts
 * appear without an animation. Consumers must write what happened in the text, because the tone is
 * only visible, and must give another way to do the action of a toast.
 *
 * @example
 * ```tsx
 * export const toasts = createToastStore();
 *
 * // Once, at the root of the app
 * <Toaster store={toasts} />;
 *
 * // Anywhere, also outside React
 * toasts.show({ title: 'Changes saved', variant: 'success' });
 * ```
 */
export const Toaster = ({
  store,
  duration = 6000,
  label = 'Notifications',
  dismissLabel = 'Dismiss',
}: ToasterProps) => {
  const toasts = useSyncExternalStore(store.subscribe, store.getSnapshot, () => EMPTY);
  const modal = useSyncExternalStore(subscribeToModals, getTopModal, () => null);

  const content = (
    <>
      <LiveRegions store={store} toasts={toasts} modal={modal} />
      {toasts.length > 0 && (
        <ToastRegion store={store} toasts={toasts} duration={duration} label={label} dismissLabel={dismissLabel} />
      )}
    </>
  );
  return modal ? createPortal(content, modal) : content;
};
Toaster.displayName = 'Toaster';

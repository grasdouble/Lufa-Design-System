import { lockScroll } from './scrollLock';

/** Modals currently open, from the first opened to the topmost, in every React root of the page. */
const openModals = new Set<HTMLDialogElement>();
const listeners = new Set<() => void>();
let unlockScroll: () => void;

/** Adds a modal to the stack. The page stays locked until the last one is removed. */
export function stackModal(dialog: HTMLDialogElement): () => void {
  if (openModals.size === 0) unlockScroll = lockScroll();
  openModals.add(dialog);
  listeners.forEach((listener) => listener());

  return () => {
    openModals.delete(dialog);
    if (openModals.size === 0) unlockScroll();
    listeners.forEach((listener) => listener());
  };
}

/** Calls the listener each time a modal joins or leaves the stack. Returns a function that stops it. */
export function subscribeToModals(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The topmost modal, outside which the page is inert. */
export const getTopModal = (): HTMLDialogElement | null => [...openModals].at(-1) ?? null;

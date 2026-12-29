/**
 * Type Tests for createToastStore and Toaster
 *
 * Checked at compile-time by TypeScript: each `@ts-expect-error` fails the typecheck
 * when the props accept what the comment says they refuse.
 */

import type { ToasterProps, ToastOptions, ToastStore } from '../feedback';
import { createToastStore, Toaster } from '../feedback';

const store: ToastStore = createToastStore();
const undo = { label: 'Undo', onAction: () => undefined };

export function ToastStoreTests() {
  const id: string = store.show({ title: 'Saved' });
  store.show({ id, title: 'Saved', description: 'In your drafts.', variant: 'success', duration: 10_000 });
  store.show({ title: 'Saved', duration: Infinity });
  store.show({ title: 'Invoice deleted', action: undo });
  store.dismiss(id);
  store.dismiss();
  const stop: () => void = store.subscribe(() => undefined);
  stop();
  const options: readonly ToastOptions[] = store.getSnapshot();
  const shownId: string = store.getSnapshot()[0].id;

  // @ts-expect-error A toast needs a title.
  store.show({ description: 'In your drafts.' });
  // @ts-expect-error The live regions hold text, not elements.
  store.show({ title: <strong>Saved</strong> });
  // @ts-expect-error The variants are those of Alert.
  store.show({ title: 'Saved', variant: 'danger' });
  // @ts-expect-error A toast with an action never expires.
  store.show({ title: 'Invoice deleted', action: undo, duration: 10_000 });
  // @ts-expect-error An action needs a visible label.
  store.show({ title: 'Invoice deleted', action: { onAction: undo.onAction } });
  // @ts-expect-error An action needs a callback.
  store.show({ title: 'Invoice deleted', action: { label: 'Undo' } });
  // @ts-expect-error The snapshot is read-only.
  store.getSnapshot()[0] = { id, title: 'Saved' };

  return [options, shownId];
}

export function ToasterTests() {
  const props: ToasterProps = { store };

  <Toaster {...props} />;
  <Toaster store={store} duration={Infinity} label="Messages" dismissLabel="Close" />;

  // @ts-expect-error A toaster needs a store.
  <Toaster />;
  // @ts-expect-error The store is created with createToastStore.
  <Toaster store={[]} />;
  // @ts-expect-error The toasts come from the store.
  <Toaster store={store}>Saved</Toaster>;
  // @ts-expect-error The position is fixed.
  <Toaster store={store} position="top" />;
}

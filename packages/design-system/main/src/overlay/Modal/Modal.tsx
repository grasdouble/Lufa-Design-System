'use client';

import type { ComponentPropsWithoutRef, ForwardedRef, MouseEvent, ReactElement, ReactNode, RefObject } from 'react';
import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { clsx } from 'clsx';

import type { VisibleLabel } from '../../interaction/ChoiceControl';
import type { OpenStateProps } from '../internal/useOpenState';
import { Text } from '../../content/Text';
import { IconButton } from '../../interaction/IconButton';
import { VisuallyHidden } from '../../utility/VisuallyHidden';
import { stackModal } from '../internal/modalStack';
import { ParentShownContext, useCanShow } from '../internal/parentShown';
import { useLatest } from '../internal/useLatest';
import { useOpenState } from '../internal/useOpenState';
import { usePresence } from '../internal/usePresence';
import { useTrigger } from '../internal/useTrigger';
import styles from './Modal.module.css';

type CloseReason = 'escape' | 'backdrop' | 'close-button' | 'form';

type ModalOwnProps = {
  /**
   * Element that opens the modal, usually a `Button`. It receives `aria-haspopup` and a click
   * handler that runs after its own; a custom component must pass both to its button.
   */
  trigger?: ReactElement;

  /** Visible title. It names the modal and receives the focus when it opens. */
  title: VisibleLabel;

  /**
   * Hides the title, which still names the modal.
   * @default false
   */
  hideTitle?: boolean;

  /** Main content. */
  children: ReactNode;

  /** Actions, at the end of the modal. A submit button here needs the `form` attribute. */
  footer?: ReactNode;

  /**
   * Maximum width.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg' | 'xl';

  /**
   * Accessible name of the close button.
   * @default 'Close'
   */
  closeLabel?: string;

  /** Element that receives the focus when the modal opens, instead of the title. */
  initialFocusRef?: RefObject<HTMLElement | null>;

  /**
   * Element that receives the focus after closing when the one that had it before opening cannot,
   * for instance because the modal deleted it. Also set it when a button other than `trigger` opens
   * the modal: Safari does not focus a button on click.
   */
  returnFocusRef?: RefObject<HTMLElement | null>;

  // Declared, because TypeScript accepts any undeclared attribute with a hyphen in JSX.
  /** Not available: `title` names the modal. */
  'aria-label'?: never;

  /** Not available: `title` names the modal. */
  'aria-labelledby'?: never;

  /** Not available: use `description`. */
  'aria-describedby'?: never;
};

type ModalRoleProps =
  | {
      /**
       * `alertdialog` for a message that needs an answer, such as a confirmation.
       * @default 'dialog'
       */
      role?: 'dialog';
      /** Short text before the content, linked as the accessible description. */
      description?: ReactNode;
    }
  | {
      /** A message that needs an answer, such as a confirmation. Requires a `description`. */
      role: 'alertdialog';
      /** The message, linked as the accessible description. */
      description: VisibleLabel;
    };

/** Props for the `Modal` component. */
export type ModalProps = OpenStateProps<'trigger' | CloseReason> &
  ModalOwnProps &
  ModalRoleProps &
  Omit<ComponentPropsWithoutRef<'dialog'>, 'open' | 'role' | keyof ModalOwnProps>;

type ModalDialogProps = Omit<ModalProps, 'trigger' | 'defaultOpen' | 'onOpenChange'> & {
  /** False during the exit animation. */
  open: boolean;
  dialogRef: RefObject<HTMLDialogElement | null>;
  forwardedRef: ForwardedRef<HTMLDialogElement>;
  onRequestClose: (reason: CloseReason) => void;
};

/** Whether the pointer is on the backdrop: outside the panel, and not on the scrollbar of the dialog. */
const isOnBackdrop = ({ target, currentTarget: dialog, clientX, clientY }: MouseEvent<HTMLDialogElement>) =>
  // The click of a key press on a button of the content has no real position.
  target === dialog &&
  document.elementFromPoint(clientX, clientY) === dialog &&
  clientX >= dialog.clientLeft &&
  clientX < dialog.clientLeft + dialog.clientWidth;

/** The dialog itself, mounted from its opening to the end of its exit animation. */
const ModalDialog = ({
  open,
  dialogRef,
  forwardedRef,
  onRequestClose,
  title,
  hideTitle = false,
  description,
  children,
  footer,
  size = 'md',
  closeLabel = 'Close',
  initialFocusRef,
  returnFocusRef,
  className,
  onCancel,
  onClose,
  onPointerDown,
  onClick,
  ...props
}: ModalDialogProps) => {
  const id = `lufa-modal-${useId()}`;
  const titleId = `${id}-title`;
  const descriptionId = description ? `${id}-description` : undefined;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isPressOnBackdrop = useRef(false);
  const isEscapeForced = useRef(false);
  const [nativeCloses, countNativeClose] = useReducer((count: number) => count + 1, 0);
  const [isShown, setShown] = useState(false);

  useImperativeHandle(forwardedRef, () => dialogRef.current!, [dialogRef]);

  const focusRefs = useLatest({ initialFocusRef, returnFocusRef });

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const opener = document.activeElement as HTMLElement | null;
    const unstack = stackModal(dialog);
    const getReturnTarget = () => focusRefs.current.returnFocusRef?.current;

    return () => {
      // The browser gives the focus back to the opener, but only if it is still there and not inert.
      dialog.close();
      unstack();
      // Once React has removed every element of this update, and closed the other modals.
      queueMicrotask(() => {
        // StrictMode runs the effects twice: the dialog is open again.
        if (dialog.open) return;
        for (const target of [opener, getReturnTarget()]) {
          if (document.activeElement === document.body) target?.focus();
        }
      });
    };
  }, [dialogRef, focusRefs]);

  // Again after a native close, which the parent may have refused.
  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    if (!open || dialog.open) return;
    dialog.showModal();
    (focusRefs.current.initialFocusRef?.current ?? titleRef.current)?.focus();
    setShown(true);
  }, [dialogRef, focusRefs, open, nativeCloses]);

  return (
    <dialog
      ref={dialogRef}
      {...props}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      data-state={open ? 'open' : 'closing'}
      className={clsx(styles.modal, className)}
      onCancel={(event) => {
        onCancel?.(event);
        // The event of a file input bubbles, and React bubbles the one of a nested modal.
        if (event.target !== event.currentTarget || event.defaultPrevented) return;
        if (event.cancelable) {
          event.preventDefault();
          onRequestClose('escape');
        } else {
          // After two Escape presses in a row, the browser closes the dialog itself.
          isEscapeForced.current = true;
        }
      }}
      onClose={(event) => {
        onClose?.(event);
        // The event is asynchronous: the dialog may be open again.
        if (event.target !== event.currentTarget || event.currentTarget.open) return;
        onRequestClose(isEscapeForced.current ? 'escape' : 'form');
        isEscapeForced.current = false;
        countNativeClose();
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        // A press outside an open popover or menu only closes that one.
        const hasOpenPopup = event.currentTarget.querySelector("[aria-haspopup][aria-expanded='true']") !== null;
        isPressOnBackdrop.current = !hasOpenPopup && isOnBackdrop(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (isPressOnBackdrop.current && isOnBackdrop(event)) onRequestClose('backdrop');
      }}
    >
      <ParentShownContext.Provider value={isShown}>
        <div className={clsx(styles.panel, styles[`size-${size}`])}>
          <div className={clsx(styles.header, hideTitle && styles.bare)}>
            {hideTitle ? (
              <VisuallyHidden as="h2" ref={titleRef} id={titleId} tabIndex={-1}>
                {title}
              </VisuallyHidden>
            ) : (
              <Text
                as="h2"
                ref={titleRef}
                id={titleId}
                tabIndex={-1}
                variant="h5"
                weight="semibold"
                className={styles.title}
              >
                {title}
              </Text>
            )}
            <IconButton
              icon="x"
              label={closeLabel}
              size="sm"
              className={styles.close}
              onClick={() => onRequestClose('close-button')}
            />
          </div>
          <div className={styles.body}>
            {description && (
              <Text id={descriptionId} color="secondary" className={styles.description}>
                {description}
              </Text>
            )}
            {children}
          </div>
          {footer && <div className={styles.footer}>{footer}</div>}
        </div>
      </ParentShownContext.Provider>
    </dialog>
  );
};

/**
 * Dialog that blocks the rest of the page until it is closed, built on the native `dialog` element.
 *
 * The ref and the native props go to the dialog, which covers the viewport and holds the visible
 * panel. It is rendered where the component is, so it follows the `data-theme` and `data-mode` of
 * that place. Wrap the component in a `Portal` when it is inside a `form` or a `p`. React events of
 * the content reach the React parents of the component.
 *
 * Accessibility contract: the native modal state gives the `dialog` role and makes the rest of
 * the page inert; `role="alertdialog"` requires a description. The dialog is named by `title`, also
 * when it is hidden, and `description` is its accessible description. On opening, the focus moves
 * to `initialFocusRef` or to the title. On closing, it returns to the element that had it, or to
 * `returnFocusRef` when that element cannot receive it. Keyboard: Tab and Shift+Tab stay out of the
 * page, and Escape closes the topmost modal. Some browsers make the dialog itself a tab stop, which
 * then draws the focus ring around the panel. The close button and a press on the backdrop also
 * close it. The page does not scroll meanwhile. With reduced motion, there is no animation.
 * Consumers must provide a trigger that renders a button, and must not use the React `autoFocus`
 * prop in the content, which acts before the dialog is open.
 *
 * @example
 * ```tsx
 * <Modal trigger={<Button>Terms</Button>} title="Terms of use">
 *   …
 * </Modal>
 *
 * // Controlled: a press on the backdrop does not discard the changes
 * <Modal
 *   open={open}
 *   onOpenChange={(next, reason) => {
 *     if (reason !== 'backdrop') setOpen(next);
 *   }}
 *   title="Edit profile"
 *   footer={<Button type="submit" form="profile">Save</Button>}
 * >
 *   <form id="profile" onSubmit={save}>…</form>
 * </Modal>
 * ```
 */
export const Modal = forwardRef<HTMLDialogElement, ModalProps>(
  ({ trigger, open: controlledOpen, defaultOpen, onOpenChange, ...props }, ref) => {
    const [open, requestOpen] = useOpenState({ open: controlledOpen, defaultOpen, onOpenChange });
    const dialogRef = useRef<HTMLDialogElement>(null);
    const canShow = useCanShow();
    const isPresent = usePresence(canShow && open, dialogRef);
    const triggerElement = useTrigger(trigger, undefined, {
      'aria-haspopup': 'dialog',
      onClick: (event: MouseEvent<HTMLElement>) => {
        if (event.defaultPrevented) return;
        // Safari does not focus a button on click, and the focus must be able to return to it.
        event.currentTarget.focus({ preventScroll: true });
        requestOpen(true, 'trigger');
      },
    });

    return (
      <>
        {triggerElement}
        {isPresent && (
          <ModalDialog
            {...props}
            open={open}
            dialogRef={dialogRef}
            forwardedRef={ref}
            onRequestClose={(reason) => requestOpen(false, reason)}
          />
        )}
      </>
    );
  }
);
Modal.displayName = 'Modal';

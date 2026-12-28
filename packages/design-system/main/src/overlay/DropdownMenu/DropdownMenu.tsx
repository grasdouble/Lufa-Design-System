'use client';

import type { ComponentPropsWithoutRef, ForwardedRef, KeyboardEvent, ReactElement, ReactNode, RefObject } from 'react';
import { forwardRef, useId, useImperativeHandle, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { clsx } from 'clsx';

import type { OpenStateProps } from '../internal/useOpenState';
import { useCanShow } from '../internal/parentShown';
import { useOpenState } from '../internal/useOpenState';
import { getPopupTriggerProps, usePopup } from '../internal/usePopup';
import { useTrigger, useTriggerRef } from '../internal/useTrigger';
import styles from './DropdownMenu.module.css';
import { DropdownMenuContext } from './DropdownMenuContext';

type CloseReason = 'trigger' | 'dismiss' | 'select';

/** Props for the `DropdownMenu` component, including those of its `div` element. */
export type DropdownMenuProps = OpenStateProps<CloseReason> & {
  /**
   * Button that opens and closes the menu, and names it. A component must pass its ref and its props
   * to the button it renders, like `Button` and `IconButton`.
   */
  trigger: ReactElement;

  /** `DropdownMenuItem`, `DropdownMenuGroup` and `DropdownMenuSeparator` elements. */
  children: ReactNode;

  /**
   * Edge of the menu aligned with the same edge of the trigger, in the reading direction.
   * @default 'start'
   */
  align?: 'start' | 'end';

  // Declared, because TypeScript accepts any undeclared attribute with a hyphen in JSX.
  /** Not available: the trigger names the menu. */
  'aria-label'?: never;

  /** Not available: the trigger names the menu. */
  'aria-labelledby'?: never;
} & Omit<
    ComponentPropsWithoutRef<'div'>,
    'popover' | 'role' | 'tabIndex' | 'children' | 'aria-label' | 'aria-labelledby'
  >;

type MenuSurfaceProps = Omit<DropdownMenuProps, 'trigger' | keyof OpenStateProps<CloseReason>> & {
  triggerRef: RefObject<HTMLElement | null>;
  forwardedRef: ForwardedRef<HTMLDivElement>;
  startsAtEnd: boolean;
  onRequestClose: (reason: CloseReason) => void;
};

/** Time without a key after which typed letters start a new search. */
const SEARCH_TIMEOUT = 500;

const getItems = (menu: HTMLElement) => [
  ...menu.querySelectorAll<HTMLElement>("[role='menuitem']:not([hidden], [hidden] *)"),
];

/** The next item whose text starts with what was typed, or goes on with the current one. */
function findItem(items: HTMLElement[], currentIndex: number, typed: string): HTMLElement | undefined {
  // The same letter again goes to the next item that starts with it.
  const isRepeated = [...typed].every((letter) => letter === typed[0]);
  const text = isRepeated ? typed[0] : typed;
  const start = Math.max(isRepeated ? currentIndex + 1 : currentIndex, 0);
  return [...items.slice(start), ...items.slice(0, start)].find((item) =>
    item.textContent.trim().toLocaleLowerCase().startsWith(text)
  );
}

/** The menu itself, mounted while it is open. */
const MenuSurface = ({
  triggerRef,
  forwardedRef,
  startsAtEnd,
  onRequestClose,
  align = 'start',
  className,
  children,
  onKeyDown,
  ...props
}: MenuSurfaceProps) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const search = useRef({ typed: '', time: 0 });
  useImperativeHandle(forwardedRef, () => menuRef.current!, []);

  usePopup({
    surfaceRef: menuRef,
    triggerRef,
    onShow: () => {
      const menu = menuRef.current!;
      const trigger = triggerRef.current!;
      // The trigger may have an `id` of its own, which only its element knows.
      trigger.id ||= `${menu.id}-trigger`;
      menu.setAttribute('aria-labelledby', trigger.id);
      const items = getItems(menu);
      (items.at(startsAtEnd ? -1 : 0) ?? menu).focus({ preventScroll: true });
    },
    onDismiss: () => onRequestClose('dismiss'),
    onFocusOut: () => onRequestClose('dismiss'),
  });

  /** Renders at once, so that the focus is back on the trigger before what comes next. */
  const close = (reason: CloseReason) => flushSync(() => onRequestClose(reason));

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const { key } = event;

    if (key === 'Tab') {
      // The browser then moves the focus from the trigger, unless the parent keeps the menu open.
      close('dismiss');
      if (menuRef.current) event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const items = getItems(event.currentTarget);
    const index = items.indexOf(document.activeElement as HTMLElement);
    const targets: Partial<Record<string, HTMLElement>> = {
      ArrowDown: items[(index + 1) % items.length],
      ArrowUp: items.at(index > 0 ? index - 1 : -1),
      Home: items[0],
      End: items.at(-1),
    };

    if (key in targets) {
      event.preventDefault();
      targets[key]?.focus();
    } else if (key === ' ') {
      // A button does it itself, unlike a link.
      const item = items[index];
      if (!item || item instanceof HTMLButtonElement) return;
      event.preventDefault();
      item.click();
    } else if (key.length === 1) {
      event.preventDefault();
      const { typed, time } = search.current;
      const isContinued = event.timeStamp - time < SEARCH_TIMEOUT;
      search.current = { typed: (isContinued ? typed : '') + key.toLocaleLowerCase(), time: event.timeStamp };
      findItem(items, index, search.current.typed)?.focus();
    }
  };

  return (
    <div
      {...props}
      ref={menuRef}
      popover="auto"
      role="menu"
      tabIndex={-1}
      data-placement="bottom"
      data-align={align}
      className={clsx(styles.dropdownmenu, className)}
      onKeyDown={handleKeyDown}
    >
      <DropdownMenuContext.Provider value={() => close('select')}>{children}</DropdownMenuContext.Provider>
    </div>
  );
};

/**
 * Menu of actions, opened by a button.
 *
 * Accessibility contract: a `menu` role, named by its trigger through `aria-labelledby`. The trigger
 * has `aria-haspopup="menu"`, `aria-expanded` and, while the menu is open, `aria-controls`.
 * Keyboard: Enter, Space and the down arrow on the trigger open the menu on its first item, and the up
 * arrow on its last one. In the menu, the arrows go through the items and around the ends, Home and
 * End go to the first and the last ones, and letters go to the next item that starts with them. Enter
 * and Space select an item. Escape closes the menu, and Tab closes it and moves on. Disabled items
 * can receive the focus, but not be selected. A press outside also closes the menu, and the focus
 * returns to the trigger unless it is already elsewhere. The menu is not rendered while it is closed.
 *
 * @example
 * ```tsx
 * <DropdownMenu trigger={<IconButton icon="menu" label="Actions on invoice 42" />}>
 *   <DropdownMenuItem icon="download" onSelect={download}>Download</DropdownMenuItem>
 *   <DropdownMenuItem as="a" href="/invoices/42">Open</DropdownMenuItem>
 *   <DropdownMenuSeparator />
 *   <DropdownMenuItem variant="danger" onSelect={() => setConfirming(true)}>Delete</DropdownMenuItem>
 * </DropdownMenu>
 * ```
 */
export const DropdownMenu = forwardRef<HTMLDivElement, DropdownMenuProps>(
  ({ trigger, open: controlledOpen, defaultOpen, onOpenChange, id: ownId, ...props }, ref) => {
    const [open, requestOpen] = useOpenState({ open: controlledOpen, defaultOpen, onOpenChange });
    const [startsAtEnd, setStartsAtEnd] = useState(false);
    const canShow = useCanShow();
    const isPresent = canShow && open;
    const generatedId = `lufa-dropdown-menu-${useId()}`;
    const id = ownId ?? generatedId;
    const triggerRef = useTriggerRef();

    const requestFromTrigger = (nextOpen: boolean, atEnd: boolean) => {
      setStartsAtEnd(atEnd);
      requestOpen(nextOpen, 'trigger');
    };
    const triggerElement = useTrigger(trigger, triggerRef, {
      ...getPopupTriggerProps('menu', { id, isPresent, onPress: () => requestFromTrigger(!open, false) }),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.defaultPrevented || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
        event.preventDefault();
        requestFromTrigger(true, event.key === 'ArrowUp');
      },
    });

    return (
      <>
        {triggerElement}
        {isPresent && (
          <MenuSurface
            {...props}
            id={id}
            triggerRef={triggerRef}
            forwardedRef={ref}
            startsAtEnd={startsAtEnd}
            onRequestClose={(reason) => requestOpen(false, reason)}
          />
        )}
      </>
    );
  }
);
DropdownMenu.displayName = 'DropdownMenu';

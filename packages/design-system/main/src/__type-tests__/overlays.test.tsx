/**
 * Type Tests for Spinner, IconButton, and the overlay components
 *
 * Checked at compile-time by TypeScript: each `@ts-expect-error` fails the typecheck
 * when the props accept what the comment says they refuse.
 */

import { useRef } from 'react';

import { Spinner } from '../feedback';
import { Button, IconButton } from '../interaction';
import {
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Modal,
  Popover,
  Tooltip,
} from '../overlay';

export function SpinnerTests({ optional }: { optional?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  <Spinner ref={ref} label="Loading results" size="xl" id="spinner" />;
  <Spinner decorative size="xs" />;

  // @ts-expect-error A spinner is named, or decorative.
  <Spinner />;
  // @ts-expect-error A decorative spinner exposes no label.
  <Spinner decorative label="Loading" />;
  // @ts-expect-error The label could be undefined.
  <Spinner label={optional} />;
  // @ts-expect-error `decorative={false}` still needs a label.
  <Spinner decorative={false} />;
  // @ts-expect-error The label is a prop, not children.
  <Spinner label="Loading">Loading</Spinner>;
  // @ts-expect-error The role is fixed.
  <Spinner label="Loading" role="alert" />;
}

export function IconButtonTests({ optional }: { optional?: string }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const anchorRef = useRef<HTMLAnchorElement>(null);

  <IconButton ref={buttonRef} icon="trash" label="Delete" onClick={(event) => event.currentTarget.form} />;
  <IconButton icon="x" label="Close" appearance="solid" variant="danger" size="sm" radius="full" type="submit" />;
  <IconButton icon="x" label="Close" loading disabled aria-describedby="help" />;
  <IconButton as="a" ref={anchorRef} href="/settings" icon="settings" label="Settings" />;
  <IconButton icon="x" label="Close" tooltip />;

  // @ts-expect-error An icon button needs a name.
  <IconButton icon="trash" />;
  // @ts-expect-error The label could be undefined.
  <IconButton icon="trash" label={optional} />;
  // @ts-expect-error An icon button needs an icon.
  <IconButton label="Delete" />;
  // @ts-expect-error `label` is the name.
  <IconButton icon="trash" label="Delete" aria-label="Remove" />;
  // @ts-expect-error `label` is the name.
  <IconButton icon="trash" label="Delete" aria-labelledby="other" />;
  // @ts-expect-error It shows one icon and no text.
  <IconButton icon="trash" label="Delete">
    Delete
  </IconButton>;
  // @ts-expect-error The icon is `icon`.
  <IconButton icon="trash" label="Delete" iconRight="check" />;
  // @ts-expect-error It is square.
  <IconButton icon="trash" label="Delete" fullWidth />;
  // @ts-expect-error The deprecated visual types of Button are not available.
  <IconButton icon="trash" label="Delete" type="ghost" />;
  // @ts-expect-error A button has no destination.
  <IconButton icon="trash" label="Delete" href="/" />;
  // @ts-expect-error The ref follows `as`.
  <IconButton as="a" ref={buttonRef} href="/" icon="home" label="Home" />;
}

export function ModalTests({ optional }: { optional?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  <Modal ref={dialogRef} trigger={<Button>Terms</Button>} title="Terms" size="xl" hideTitle closeLabel="Fermer">
    Content
  </Modal>;
  <Modal
    open
    onOpenChange={(open, reason) => {
      open satisfies boolean;
      reason satisfies 'trigger' | 'escape' | 'backdrop' | 'close-button' | 'form';
    }}
    title={<strong>Edit</strong>}
    description="Your public profile."
    initialFocusRef={buttonRef}
    returnFocusRef={buttonRef}
    footer={<Button ref={buttonRef}>Save</Button>}
    onCancel={(event) => event.currentTarget.returnValue}
  >
    Content
  </Modal>;
  <Modal defaultOpen role="alertdialog" title="Delete?" description="This cannot be undone.">
    Content
  </Modal>;

  // @ts-expect-error A modal needs a title.
  <Modal>Content</Modal>;
  // @ts-expect-error The title could be undefined.
  <Modal title={optional}>Content</Modal>;
  // @ts-expect-error `null` renders no title.
  <Modal title={null}>Content</Modal>;
  // @ts-expect-error The title names the modal, also when it is hidden.
  <Modal hideTitle aria-label="Terms">
    Content
  </Modal>;
  // @ts-expect-error The title names the modal.
  <Modal title="Terms" aria-label="Something else">
    Content
  </Modal>;
  // @ts-expect-error The title names the modal.
  <Modal title="Terms" aria-labelledby="other">
    Content
  </Modal>;
  // @ts-expect-error The description is a prop.
  <Modal title="Terms" aria-describedby="other">
    Content
  </Modal>;
  // @ts-expect-error An alert dialog needs a description.
  <Modal role="alertdialog" title="Delete?">
    Content
  </Modal>;
  // @ts-expect-error A modal needs content.
  <Modal title="Terms" />;
  // @ts-expect-error A modal is a dialog or an alert dialog.
  <Modal role="menu" title="Terms">
    Content
  </Modal>;
  // @ts-expect-error The trigger is an element, which receives the handlers.
  <Modal trigger="Open" title="Terms">
    Content
  </Modal>;
  // @ts-expect-error `full` is not a size.
  <Modal size="full" title="Terms">
    Content
  </Modal>;
}

export function TooltipTests({ optional }: { optional?: string }) {
  const elementRef = useRef<HTMLElement>(null);

  <Tooltip trigger={<Button>Publish</Button>}>Visible to everyone</Tooltip>;
  <Tooltip
    ref={elementRef}
    trigger={<Button iconLeft="search" />}
    purpose="label"
    placement="bottom"
    open
    onOpenChange={(open, reason) => {
      open satisfies boolean;
      reason satisfies 'hover' | 'focus' | 'dismiss';
    }}
  >
    Search
  </Tooltip>;

  // @ts-expect-error A tooltip needs a trigger.
  <Tooltip>Visible to everyone</Tooltip>;
  // @ts-expect-error A tooltip needs a text.
  <Tooltip trigger={<Button>Publish</Button>} />;
  // @ts-expect-error The text could be undefined.
  <Tooltip trigger={<Button>Publish</Button>}>{optional}</Tooltip>;
  // @ts-expect-error A tooltip holds text: nothing in it can be reached.
  <Tooltip trigger={<Button>Publish</Button>}>
    <a href="/help">Help</a>
  </Tooltip>;
  // @ts-expect-error A tooltip is above or below its trigger.
  <Tooltip trigger={<Button>Publish</Button>} placement="left">
    Visible to everyone
  </Tooltip>;
}

export function PopoverTests() {
  const ref = useRef<HTMLDivElement>(null);
  const trigger = <Button>Filters</Button>;

  <Popover ref={ref} aria-label="Filters" trigger={trigger} placement="top" align="center" className="wide">
    Content
  </Popover>;
  <Popover
    aria-labelledby="title"
    trigger={trigger}
    defaultOpen
    onOpenChange={(open, reason) => {
      open satisfies boolean;
      reason satisfies 'trigger' | 'dismiss' | 'focus-out';
    }}
  >
    Content
  </Popover>;

  // @ts-expect-error A popover needs a name.
  <Popover trigger={trigger}>Content</Popover>;
  // @ts-expect-error It has one name.
  <Popover aria-label="Filters" aria-labelledby="title" trigger={trigger}>
    Content
  </Popover>;
  // @ts-expect-error A popover needs a trigger.
  <Popover aria-label="Filters">Content</Popover>;
  // @ts-expect-error The role is fixed.
  <Popover aria-label="Filters" trigger={trigger} role="menu">
    Content
  </Popover>;
  // @ts-expect-error The component sets the native attribute.
  <Popover aria-label="Filters" trigger={trigger} popover="manual">
    Content
  </Popover>;
}

export function DropdownMenuTests() {
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const trigger = <Button>Actions</Button>;

  <DropdownMenu
    ref={menuRef}
    trigger={trigger}
    align="end"
    onOpenChange={(open, reason) => {
      open satisfies boolean;
      reason satisfies 'trigger' | 'dismiss' | 'select';
    }}
  >
    <DropdownMenuItem ref={buttonRef} icon="download" onSelect={() => undefined}>
      Download
    </DropdownMenuItem>
    <DropdownMenuItem as="a" ref={anchorRef} href="/invoices" disabled>
      Invoices
    </DropdownMenuItem>
    <DropdownMenuSeparator className="wide" />
    <DropdownMenuGroup label="Danger zone">
      <DropdownMenuItem variant="danger">Delete</DropdownMenuItem>
    </DropdownMenuGroup>
  </DropdownMenu>;

  // @ts-expect-error A menu needs a trigger, which names it.
  <DropdownMenu>Items</DropdownMenu>;
  // @ts-expect-error The trigger names the menu.
  <DropdownMenu trigger={trigger} aria-label="Actions">
    Items
  </DropdownMenu>;
  // @ts-expect-error A menu is aligned with an edge of its trigger.
  <DropdownMenu trigger={trigger} align="center">
    Items
  </DropdownMenu>;
  // @ts-expect-error The item is named `variant`, not `tone`.
  <DropdownMenuItem tone="danger">Delete</DropdownMenuItem>;
  // @ts-expect-error An item needs a text.
  <DropdownMenuItem icon="download" />;
  // @ts-expect-error A button has no destination.
  <DropdownMenuItem href="/invoices">Invoices</DropdownMenuItem>;
  // @ts-expect-error The role is fixed.
  <DropdownMenuItem role="menuitemcheckbox">Paid</DropdownMenuItem>;
  // @ts-expect-error The ref follows `as`.
  <DropdownMenuItem as="a" ref={buttonRef} href="/invoices">
    Invoices
  </DropdownMenuItem>;
  // @ts-expect-error A group needs a label.
  <DropdownMenuGroup>Items</DropdownMenuGroup>;
  // @ts-expect-error A separator is empty.
  <DropdownMenuSeparator>Or</DropdownMenuSeparator>;
}

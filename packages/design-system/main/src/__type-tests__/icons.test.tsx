/**
 * Type Tests for the props that take an icon
 *
 * Checked at compile-time by TypeScript: each `@ts-expect-error` fails the typecheck
 * when the props accept what the comment says they refuse.
 */

import type { IconName, IconProps, IconSource } from '../content';
import { Icon } from '../content';
import { Button, IconButton } from '../interaction';
import { DropdownMenuItem } from '../overlay';

const Rocket = () => <svg viewBox="0 0 24 24" />;

/** An interface can still extend the published props of a named icon. */
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- the interface is what is tested
interface StatusIconProps extends IconProps {
  status: string;
}

export function NamedIconTests({ name, status, ...props }: StatusIconProps) {
  <Icon {...props} name={name} aria-describedby={status} />;
  <Icon as="i" name="user" size="lg" color="success" title="User" />;
  <Button iconLeft="check" iconRight={name} />;
  <IconButton icon="trash" label="Delete" />;
  <DropdownMenuItem icon="download">Download</DropdownMenuItem>;
}

export function CustomIconTests({ source, text }: { source: IconSource; text: string }) {
  <Icon size="lg" color="success" title="Launch">
    <Rocket />
  </Icon>;
  <Icon as="i">
    <svg viewBox="0 0 24 24" />
  </Icon>;
  <Button iconLeft={<Rocket />} iconRight={source} />;
  <Button as="a" href="/" iconLeft={<Rocket />} />;
  <IconButton icon={<Rocket />} label="Launch" />;
  <DropdownMenuItem icon={<Rocket />}>Launch</DropdownMenuItem>;
  'user' satisfies IconName satisfies IconSource;

  // @ts-expect-error Not a known name.
  <Button iconLeft="rocket" />;
  // @ts-expect-error Not a known name.
  <Button iconRight={text} />;
  // @ts-expect-error Not a known name.
  <IconButton icon="rocket" label="Launch" />;
  // @ts-expect-error Not a known name.
  <DropdownMenuItem icon="rocket">Launch</DropdownMenuItem>;
  // @ts-expect-error Not a known name.
  <Icon name="rocket" />;

  // @ts-expect-error A component, not an element: write `<Rocket />`.
  <Button iconLeft={Rocket} />;
  // @ts-expect-error A component, not an element: write `<Rocket />`.
  <Button iconRight={Rocket} />;
  // @ts-expect-error A component, not an element: write `<Rocket />`.
  <IconButton icon={Rocket} label="Launch" />;
  // @ts-expect-error A component, not an element: write `<Rocket />`.
  <DropdownMenuItem icon={Rocket}>Launch</DropdownMenuItem>;
  // @ts-expect-error A component, not an element: write `<Rocket />`.
  <Icon>{Rocket}</Icon>;

  // @ts-expect-error Either a name or an SVG.
  <Icon />;
  // @ts-expect-error A name, or an SVG, not both.
  <Icon name="user">
    <Rocket />
  </Icon>;
  // @ts-expect-error A text is not an icon.
  <Icon>user</Icon>;
}

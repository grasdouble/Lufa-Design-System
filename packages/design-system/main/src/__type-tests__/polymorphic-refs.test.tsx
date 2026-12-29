/**
 * Type Tests for Polymorphic Component Refs
 *
 * This file contains type-level tests to ensure proper type inference
 * for refs in polymorphic components.
 *
 * These tests are checked at compile-time by TypeScript.
 */

import { useRef } from 'react';

import { Card } from '../composition/Card/Card';
import { Badge } from '../content/Badge/Badge';
import { Icon } from '../content/Icon/Icon';
import { Link } from '../content/Link/Link';
import { Text } from '../content/Text/Text';
import { AspectRatio } from '../foundation/AspectRatio/AspectRatio';
import { Bleed } from '../foundation/Bleed/Bleed';
import { Box } from '../foundation/Box/Box';
import { Center } from '../foundation/Center/Center';
import { Cluster } from '../foundation/Cluster/Cluster';
import { Container } from '../foundation/Container/Container';
import { Divider } from '../foundation/Divider/Divider';
import { Flex } from '../foundation/Flex/Flex';
import { Grid } from '../foundation/Grid/Grid';
import { Stack } from '../foundation/Stack/Stack';
import { Button } from '../interaction/Button/Button';
import { Label } from '../interaction/Label/Label';
import { VisuallyHidden } from '../utility/VisuallyHidden/VisuallyHidden';

/**
 * Test: Box component with different `as` props
 */
export function BoxRefTests() {
  // ✅ Default element (div)
  const divRef = useRef<HTMLDivElement>(null);
  <Box ref={divRef} padding="default" />;

  // ✅ As section
  const sectionRef = useRef<HTMLElement>(null);
  <Box as="section" ref={sectionRef} padding="default" />;

  // ✅ As article
  const articleRef = useRef<HTMLElement>(null);
  <Box as="article" ref={articleRef} padding="default" />;

  // ✅ Ref callback function
  <Box
    ref={(node) => {
      if (node) {
        // node should be HTMLDivElement for default 'div'
        const _test: HTMLDivElement = node;
      }
    }}
    padding="default"
  />;
}

/**
 * Test: Button component with different `as` props
 */
export function ButtonRefTests() {
  // ✅ Default element (button)
  const buttonRef = useRef<HTMLButtonElement>(null);
  <Button ref={buttonRef} appearance="solid" variant="primary">
    Click me
  </Button>;

  // ✅ As anchor link
  const linkRef = useRef<HTMLAnchorElement>(null);
  <Button as="a" href="/home" ref={linkRef} appearance="ghost">
    Home
  </Button>;

  // ✅ Ref callback for button
  <Button
    ref={(node) => {
      if (node) {
        // node should be HTMLButtonElement for default 'button'
        const _test: HTMLButtonElement = node;
      }
    }}
    appearance="solid"
  >
    Click
  </Button>;
}

export function ContainerRefTests() {
  const divRef = useRef<HTMLDivElement>(null);
  <Container ref={divRef}>Content</Container>;

  const sectionRef = useRef<HTMLElement>(null);
  <Container as="section" ref={sectionRef}>
    Content
  </Container>;

  const buttonRef = useRef<HTMLButtonElement>(null);
  <Container as="button" ref={buttonRef}>
    Content
  </Container>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error Container rendered as button requires an HTMLButtonElement ref.
  <Container as="button" ref={wrongRef}>
    Content
  </Container>;
}

export function BadgeRefTests() {
  const spanRef = useRef<HTMLSpanElement>(null);
  <Badge ref={spanRef}>Status</Badge>;

  const labelRef = useRef<HTMLLabelElement>(null);
  <Badge as="label" ref={labelRef}>
    Status
  </Badge>;

  const wrongRef = useRef<HTMLDivElement>(null);
  // @ts-expect-error Badge rendered as label requires an HTMLLabelElement ref.
  <Badge as="label" ref={wrongRef}>
    Status
  </Badge>;
}

/**
 * Test: Icon component with different `as` props
 */
export function IconRefTests() {
  // ✅ Default element (span)
  const spanRef = useRef<HTMLSpanElement>(null);
  <Icon name="user" ref={spanRef} />;

  // ✅ As div
  const divRef = useRef<HTMLDivElement>(null);
  <Icon name="check" as="div" ref={divRef} />;

  // ✅ Ref callback
  <Icon
    name="heart"
    ref={(node) => {
      if (node) {
        const _test: HTMLSpanElement = node;
      }
    }}
  />;
}

/**
 * Test: Stack component with different `as` props
 */
export function StackRefTests() {
  // ✅ Default element (div)
  const divRef = useRef<HTMLDivElement>(null);
  <Stack ref={divRef} spacing="default" />;

  // ✅ As nav
  const navRef = useRef<HTMLElement>(null);
  <Stack as="nav" ref={navRef} direction="horizontal" />;

  // ✅ As ul
  const ulRef = useRef<HTMLUListElement>(null);
  <Stack as="ul" ref={ulRef} spacing="compact" />;
}

/**
 * Test: Text component with different `as` props
 */
export function TextRefTests() {
  // ✅ Default element (p)
  const pRef = useRef<HTMLParagraphElement>(null);
  <Text ref={pRef} variant="body">
    Hello
  </Text>;

  // ✅ As h1
  const h1Ref = useRef<HTMLHeadingElement>(null);
  <Text as="h1" ref={h1Ref} variant="h1">
    Title
  </Text>;

  // ✅ As span
  const spanRef = useRef<HTMLSpanElement>(null);
  <Text as="span" ref={spanRef} variant="caption">
    Caption
  </Text>;
}

/**
 * Test: Divider component with different `as` props
 */
export function DividerRefTests() {
  // ✅ Default element (hr)
  const hrRef = useRef<HTMLHRElement>(null);
  <Divider ref={hrRef} />;

  // ✅ As div
  const divRef = useRef<HTMLDivElement>(null);
  <Divider as="div" ref={divRef} orientation="vertical" />;
}

/**
 * Test: Link component with different `as` props
 */
export function LinkRefTests() {
  // ✅ Default element (a)
  const anchorRef = useRef<HTMLAnchorElement>(null);
  <Link href="https://example.com" ref={anchorRef}>
    Example
  </Link>;

  // ✅ As span (for router links)
  const spanRef = useRef<HTMLSpanElement>(null);
  <Link as="span" ref={spanRef} variant="plain">
    Span link
  </Link>;

  // ✅ Ref callback for anchor
  <Link
    href="/home"
    ref={(node) => {
      if (node) {
        // node should be HTMLAnchorElement for default 'a'
        const _test: HTMLAnchorElement = node;
      }
    }}
  >
    Home
  </Link>;
}

export function CardRefTests() {
  const defaultRef = useRef<HTMLDivElement>(null);
  <Card ref={defaultRef}>Content</Card>;

  const articleRef = useRef<HTMLElement>(null);
  <Card as="article" ref={articleRef}>
    Content
  </Card>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error Card renders a div by default and rejects the ref of another element.
  <Card ref={wrongRef}>Content</Card>;
}

export function ClusterRefTests() {
  const defaultRef = useRef<HTMLDivElement>(null);
  <Cluster ref={defaultRef}>Content</Cluster>;

  const ulRef = useRef<HTMLUListElement>(null);
  <Cluster as="ul" ref={ulRef}>
    Content
  </Cluster>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error Cluster renders a div by default and rejects the ref of another element.
  <Cluster ref={wrongRef}>Content</Cluster>;
}

export function BleedRefTests() {
  const defaultRef = useRef<HTMLDivElement>(null);
  <Bleed ref={defaultRef}>Content</Bleed>;

  const figureRef = useRef<HTMLElement>(null);
  <Bleed as="figure" ref={figureRef}>
    Content
  </Bleed>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error Bleed renders a div by default and rejects the ref of another element.
  <Bleed ref={wrongRef}>Content</Bleed>;
}

export function AspectRatioRefTests() {
  const defaultRef = useRef<HTMLDivElement>(null);
  <AspectRatio ref={defaultRef}>Content</AspectRatio>;

  const figureRef = useRef<HTMLElement>(null);
  <AspectRatio as="figure" ref={figureRef}>
    Content
  </AspectRatio>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error AspectRatio renders a div by default and rejects the ref of another element.
  <AspectRatio ref={wrongRef}>Content</AspectRatio>;
}

export function FlexRefTests() {
  const defaultRef = useRef<HTMLDivElement>(null);
  <Flex ref={defaultRef}>Content</Flex>;

  const navRef = useRef<HTMLElement>(null);
  <Flex as="nav" ref={navRef}>
    Content
  </Flex>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error Flex renders a div by default and rejects the ref of another element.
  <Flex ref={wrongRef}>Content</Flex>;
}

export function GridRefTests() {
  const defaultRef = useRef<HTMLDivElement>(null);
  <Grid ref={defaultRef}>Content</Grid>;

  const ulRef = useRef<HTMLUListElement>(null);
  <Grid as="ul" ref={ulRef}>
    Content
  </Grid>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error Grid renders a div by default and rejects the ref of another element.
  <Grid ref={wrongRef}>Content</Grid>;
}

export function CenterRefTests() {
  const defaultRef = useRef<HTMLDivElement>(null);
  <Center ref={defaultRef}>Content</Center>;

  const sectionRef = useRef<HTMLElement>(null);
  <Center as="section" ref={sectionRef}>
    Content
  </Center>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error Center renders a div by default and rejects the ref of another element.
  <Center ref={wrongRef}>Content</Center>;
}

export function LabelRefTests() {
  const defaultRef = useRef<HTMLLabelElement>(null);
  <Label ref={defaultRef}>Content</Label>;

  const spanRef = useRef<HTMLSpanElement>(null);
  <Label as="span" ref={spanRef}>
    Content
  </Label>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // @ts-expect-error Label renders a label by default and rejects the ref of another element.
  <Label ref={wrongRef}>Content</Label>;
}

export function VisuallyHiddenRefTests() {
  const defaultRef = useRef<HTMLSpanElement>(null);
  <VisuallyHidden ref={defaultRef}>Content</VisuallyHidden>;

  const h2Ref = useRef<HTMLHeadingElement>(null);
  <VisuallyHidden as="h2" ref={h2Ref}>
    Content
  </VisuallyHidden>;

  const wrongRef = useRef<HTMLAnchorElement>(null);
  // `HTMLSpanElement` adds no member, so any element ref fits the default; `button` has its own.
  // @ts-expect-error VisuallyHidden rendered as button requires an HTMLButtonElement ref.
  <VisuallyHidden as="button" ref={wrongRef}>
    Content
  </VisuallyHidden>;
}

/**
 * Type Safety Tests
 *
 * The following would cause TypeScript errors (commented out):
 */

// ❌ Wrong ref type for element
// const buttonRef = useRef<HTMLButtonElement>(null);
// <Box ref={buttonRef} />  // Error: Ref<HTMLButtonElement> not assignable to Ref<HTMLDivElement>

// ❌ Wrong ref type for 'as' prop
// const divRef = useRef<HTMLDivElement>(null);
// <Button as="a" href="/test" ref={divRef} />  // Error: Should be HTMLAnchorElement

// ❌ Missing required props
// <Icon ref={useRef(null)} />  // Error: Property 'name' is missing

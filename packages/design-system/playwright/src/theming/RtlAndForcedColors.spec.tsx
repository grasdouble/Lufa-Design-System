/**
 * Right-to-left and forced-colors rendering of the components with directional or
 * background-drawn parts. Badge, Accordion and DotNav (direction), Badge, Divider, DotNav and
 * Input (forced colors), and Select, Checkbox, Switch and RadioGroup (both) have their own
 * geometry, so their specs cover it.
 */

import { expect, test } from '@playwright/experimental-ct-react';

import {
  Accordion,
  Alert,
  Badge,
  Bleed,
  Button,
  Card,
  Cluster,
  Container,
  DotNav,
  Flex,
  Grid,
  Icon,
  Input,
  Label,
  Link,
  Stack,
  Text,
  Textarea,
} from '@grasdouble/lufa_design-system';

const items = ['First', 'Second'].map((label) => <span key={label}>{label}</span>);

test.describe('Right to left', () => {
  const rows = [
    { name: 'Stack', subject: <Stack direction="horizontal">{items}</Stack> },
    { name: 'Flex', subject: <Flex>{items}</Flex> },
    { name: 'Cluster', subject: <Cluster>{items}</Cluster> },
    { name: 'Grid', subject: <Grid columns={2}>{items}</Grid> },
    {
      name: 'Button with icons',
      subject: (
        <Button iconLeft="check" iconRight="star">
          Save
        </Button>
      ),
    },
    { name: 'Loading Button', subject: <Button loading>Saving</Button> },
  ];
  for (const { name, subject } of rows) {
    test(`${name} lays out its parts in reading order`, async ({ mount }) => {
      const component = await mount(
        <div style={{ width: '400px' }}>
          <div dir="ltr">{subject}</div>
          <div dir="rtl">{subject}</div>
        </div>
      );
      const positions = (dir: string) =>
        component
          .locator(`[dir=${dir}] > * > *`)
          .evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect().x));
      const ltr = await positions('ltr');
      const rtl = await positions('rtl');
      expect(new Set(ltr).size).toBeGreaterThan(1);
      expect(ltr).toEqual([...ltr].sort((a, b) => a - b));
      expect(rtl).toEqual([...rtl].sort((a, b) => b - a));
    });
  }

  const blocks = [
    { name: 'Text', subject: <Text>Content</Text> },
    { name: 'Label', subject: <Label>Content</Label> },
    { name: 'Alert', subject: <Alert>Content</Alert> },
    { name: 'Card', subject: <Card>Content</Card> },
  ];
  for (const { name, subject } of blocks) {
    test(`${name} starts its content at the inline start`, async ({ mount }) => {
      const component = await mount(
        <div style={{ width: '400px' }}>
          <div dir="ltr">{subject}</div>
          <div dir="rtl">{subject}</div>
        </div>
      );
      const gaps = (dir: string) =>
        component.locator(`[dir=${dir}] > *`).evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const content = range.getBoundingClientRect();
          const box = element.getBoundingClientRect();
          return [content.left - box.left, box.right - content.right].map(Math.round);
        });
      const [start, end] = await gaps('ltr');
      expect(start).toBeLessThan(end);
      expect(await gaps('rtl')).toEqual([end, start]);
    });
  }

  test('Bleed covers its container, and the whole viewport when full', async ({ mount, page }) => {
    const component = await mount(
      <div dir="rtl">
        <Container size="xs" paddingInline="default" data-testid="container">
          <Bleed inline={16} data-testid="partial">
            Callout
          </Bleed>
          <Bleed inline="full" data-testid="full">
            Hero
          </Bleed>
        </Container>
      </div>
    );
    const container = (await component.getByTestId('container').boundingBox())!;
    expect(await component.getByTestId('partial').boundingBox()).toMatchObject({
      x: container.x,
      width: container.width,
    });
    expect(await component.getByTestId('full').boundingBox()).toMatchObject({
      x: 0,
      width: page.viewportSize()!.width,
    });
  });
});

test.describe('Forced colors', () => {
  test.beforeEach(({ page }) => page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' }));

  const boundaries = [
    { name: 'Card', subject: <Card>Content</Card> },
    { name: 'Badge', subject: <Badge>Content</Badge> },
    { name: 'Input', subject: <Input aria-label="Content" /> },
    { name: 'Textarea', subject: <Textarea aria-label="Content" /> },
    { name: 'Outline Button', subject: <Button appearance="outline">Content</Button> },
    { name: 'Solid Button', subject: <Button>Content</Button> },
    { name: 'Alert', subject: <Alert>Content</Alert> },
  ];
  for (const { name, subject } of boundaries) {
    test(`${name} keeps a visible edge, at the same size, without its background`, async ({ mount, page }) => {
      const component = await mount(<div style={{ backgroundColor: 'Canvas' }}>{subject}</div>);
      const edge = await component.evaluate((parent) => {
        const style = getComputedStyle(parent.firstElementChild!);
        const canvas = getComputedStyle(parent).backgroundColor;
        // An outline drawn outside the box could be clipped, so only an inner one counts as an edge.
        return [
          [style.borderTopStyle, style.borderTopWidth, style.borderTopColor, '-1px'],
          [style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset],
        ].some(
          ([line, width, color, offset]) => line === 'solid' && width === '1px' && offset === '-1px' && color !== canvas
        );
      });
      expect(edge).toBe(true);

      const size = await component.locator('> *').boundingBox();
      await page.emulateMedia({ forcedColors: 'none' });
      expect(await component.locator('> *').boundingBox()).toEqual(size);
    });
  }

  const focusables = [
    { name: 'Button', subject: <Button>Content</Button> },
    { name: 'Link', subject: <Link href="#content">Content</Link> },
    { name: 'Accordion', subject: <Accordion summary="Question">Content</Accordion> },
    {
      name: 'DotNav',
      subject: <DotNav sections={[{ id: 'content', label: 'Content' }]} activeId="" onSelect={() => undefined} />,
    },
  ];
  for (const { name, subject } of focusables) {
    test(`${name} shows its focus ring`, async ({ mount, page }) => {
      await mount(<div style={{ backgroundColor: 'Canvas' }}>{subject}</div>);
      const readRing = () =>
        page.evaluate(() => {
          const { outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(document.activeElement!);
          const probe = document.body.appendChild(document.createElement('i'));
          probe.style.backgroundColor = 'Canvas';
          const canvas = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return { outlineStyle, outlineWidth, outlineOffset, visible: outlineColor !== canvas };
        });
      await page.keyboard.press('Tab');
      expect(await readRing()).toEqual({
        outlineStyle: 'solid',
        outlineWidth: '2px',
        outlineOffset: '2px',
        visible: true,
      });
    });
  }

  test('Icon draws its glyph in the forced text color, whatever its color', async ({ mount }) => {
    const component = await mount(
      <div style={{ backgroundColor: 'Canvas', color: 'CanvasText' }}>
        <Icon name="check" />
        <Icon name="check" color="error" />
      </div>
    );
    const text = await component.evaluate((element) => getComputedStyle(element).color);
    await expect(component).not.toHaveCSS('background-color', text);
    for (const glyph of await component.locator('svg').all()) await expect(glyph).toHaveCSS('stroke', text);
  });
});

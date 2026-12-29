import type { ElementType } from 'react';
import { useRef, useState } from 'react';

import {
  Accordion,
  Alert,
  AspectRatio,
  Badge,
  Bleed,
  Box,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  Center,
  Checkbox,
  Cluster,
  Container,
  Divider,
  DotNav,
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Flex,
  FormField,
  Grid,
  Icon,
  IconButton,
  Input,
  Label,
  Link,
  Modal,
  Pagination,
  Popover,
  Radio,
  RadioGroup,
  Select,
  Spinner,
  Stack,
  Switch,
  Tab,
  Table,
  TableSortHeader,
  TabList,
  TabPanel,
  Tabs,
  Text,
  Textarea,
  VisuallyHidden,
} from '@grasdouble/lufa_design-system';

const COMPONENTS: Record<string, ElementType> = {
  AspectRatio,
  Badge,
  Bleed,
  Box,
  Button,
  Card,
  Center,
  Cluster,
  Container,
  Divider,
  Flex,
  Grid,
  Icon,
  Label,
  Link,
  Stack,
  Text,
  VisuallyHidden,
};

const REQUIRED_PROPS: Partial<Record<string, Record<string, unknown>>> = {
  Bleed: { inline: 8 },
  Icon: { name: 'star' },
};

/** Components that draw their own content. */
const WITHOUT_CHILDREN = ['Divider', 'Icon'];

/** Renders a component as is, with another tag, and with everything a consumer can pass to its element. */
export function ElementContractHarness({ name, as }: { name: string; as: ElementType }) {
  const ref = useRef<Element>(null);
  const [clicked, setClicked] = useState('nothing');
  const Component = COMPONENTS[name];
  const props = { ...REQUIRED_PROPS[name], children: WITHOUT_CHILDREN.includes(name) ? undefined : 'Content' };

  return (
    <div>
      <style>{'.consumer { opacity: 0.5; }'}</style>
      <Component {...props} data-testid="default" />
      <Component {...props} as={as} data-testid="plain" />
      <Component
        {...props}
        as={as}
        ref={ref}
        id="custom"
        className="consumer"
        style={{ outlineOffset: '3px' }}
        aria-label="Custom"
        data-testid="custom"
        onClick={(event: React.MouseEvent) =>
          setClicked(event.currentTarget === ref.current ? 'the ref element' : 'another element')
        }
      />
      <output data-testid="clicked">{clicked}</output>
    </div>
  );
}

type HiddenProps = { hidden: true };

const RADIO = <Radio value="a" label="A" />;

/** Every component that renders an element, and the props that change its `display`. */
const HIDDEN_SUBJECTS = {
  Accordion: (props: HiddenProps) => (
    <Accordion summary="Question" {...props}>
      Content
    </Accordion>
  ),
  Alert: (props: HiddenProps) => <Alert {...props}>Content</Alert>,
  AspectRatio: (props: HiddenProps) => <AspectRatio {...props}>Content</AspectRatio>,
  Badge: (props: HiddenProps) => <Badge {...props}>Content</Badge>,
  'Badge dot': (props: HiddenProps) => (
    <Badge dot {...props}>
      Content
    </Badge>
  ),
  Bleed: (props: HiddenProps) => (
    <Bleed inline={8} {...props}>
      Content
    </Bleed>
  ),
  Box: (props: HiddenProps) => <Box {...props}>Content</Box>,
  'Box display': (props: HiddenProps) => (
    <Box display="flex" {...props}>
      Content
    </Box>
  ),
  Breadcrumb: (props: HiddenProps) => (
    <Breadcrumb {...props}>
      <BreadcrumbItem current>Content</BreadcrumbItem>
    </Breadcrumb>
  ),
  BreadcrumbItem: (props: HiddenProps) => (
    <Breadcrumb>
      <BreadcrumbItem current {...props}>
        Content
      </BreadcrumbItem>
    </Breadcrumb>
  ),
  Button: (props: HiddenProps) => <Button {...props}>Content</Button>,
  Card: (props: HiddenProps) => <Card {...props}>Content</Card>,
  Center: (props: HiddenProps) => <Center {...props}>Content</Center>,
  'Center inline': (props: HiddenProps) => (
    <Center inline {...props}>
      Content
    </Center>
  ),
  Checkbox: (props: HiddenProps) => <Checkbox label="Content" {...props} />,
  'Checkbox without a label': (props: HiddenProps) => <Checkbox aria-label="Content" {...props} />,
  Cluster: (props: HiddenProps) => <Cluster {...props}>Content</Cluster>,
  Container: (props: HiddenProps) => <Container {...props}>Content</Container>,
  Divider: (props: HiddenProps) => <Divider {...props} />,
  'Divider vertical': (props: HiddenProps) => <Divider orientation="vertical" {...props} />,
  DotNav: (props: HiddenProps) => (
    <DotNav sections={[{ id: 'a', label: 'A' }]} activeId="a" onSelect={() => undefined} {...props} />
  ),
  Flex: (props: HiddenProps) => <Flex {...props}>Content</Flex>,
  'Flex inline': (props: HiddenProps) => (
    <Flex inline {...props}>
      Content
    </Flex>
  ),
  FormField: (props: HiddenProps) => (
    <FormField label="Content" {...props}>
      <Input />
    </FormField>
  ),
  Grid: (props: HiddenProps) => <Grid {...props}>Content</Grid>,
  'Grid inline': (props: HiddenProps) => (
    <Grid inline {...props}>
      Content
    </Grid>
  ),
  Icon: (props: HiddenProps) => <Icon name="star" {...props} />,
  IconButton: (props: HiddenProps) => <IconButton icon="star" label="Content" {...props} />,
  Input: (props: HiddenProps) => <Input aria-label="Content" {...props} />,
  'Input fullWidth': (props: HiddenProps) => <Input aria-label="Content" fullWidth {...props} />,
  Label: (props: HiddenProps) => <Label {...props}>Content</Label>,
  Link: (props: HiddenProps) => (
    <Link href="#content" {...props}>
      Content
    </Link>
  ),
  Modal: (props: HiddenProps) => (
    <Modal defaultOpen title="Content" {...props}>
      Content
    </Modal>
  ),
  Pagination: (props: HiddenProps) => <Pagination page={1} pageCount={3} onPageChange={() => undefined} {...props} />,
  /** One popover or menu closes the others, so these are open inside one another. */
  Popover: (props: HiddenProps) => (
    <Popover defaultOpen aria-label="Content" trigger={<Button>Open</Button>} {...props}>
      <section data-name="DropdownMenu">
        <DropdownMenu defaultOpen trigger={<Button>Open</Button>} {...props}>
          <section data-name="DropdownMenuItem">
            <DropdownMenuItem {...props}>Content</DropdownMenuItem>
          </section>
          <section data-name="DropdownMenuGroup">
            <DropdownMenuGroup label="Content" {...props} />
          </section>
          <section data-name="DropdownMenuSeparator">
            <DropdownMenuSeparator {...props} />
          </section>
        </DropdownMenu>
      </section>
    </Popover>
  ),
  Radio: (props: HiddenProps) => (
    <RadioGroup label="Group">
      <Radio value="a" label="Content" {...props} />
    </RadioGroup>
  ),
  RadioGroup: (props: HiddenProps) => (
    <RadioGroup label="Content" {...props}>
      {RADIO}
    </RadioGroup>
  ),
  Select: (props: HiddenProps) => <Select aria-label="Content" {...props} />,
  Spinner: (props: HiddenProps) => <Spinner label="Content" {...props} />,
  Stack: (props: HiddenProps) => <Stack {...props}>Content</Stack>,
  Switch: (props: HiddenProps) => <Switch label="Content" {...props} />,
  Tab: (props: HiddenProps) => (
    <Tabs defaultValue="a">
      <TabList aria-label="Content">
        <Tab value="a" {...props}>
          Content
        </Tab>
      </TabList>
    </Tabs>
  ),
  TabList: (props: HiddenProps) => (
    <Tabs defaultValue="a">
      <TabList aria-label="Content" {...props}>
        <Tab value="a">Content</Tab>
      </TabList>
    </Tabs>
  ),
  TabPanel: (props: HiddenProps) => (
    <Tabs defaultValue="a">
      <TabPanel value="a" {...props}>
        Content
      </TabPanel>
    </Tabs>
  ),
  Table: (props: HiddenProps) => (
    <Table caption="Content" {...props}>
      <tbody />
    </Table>
  ),
  TableSortHeader: (props: HiddenProps) => (
    <Table caption="Content">
      <thead>
        <tr>
          <TableSortHeader onSortChange={() => undefined} {...props}>
            Content
          </TableSortHeader>
        </tr>
      </thead>
    </Table>
  ),
  Tabs: (props: HiddenProps) => (
    <Tabs defaultValue="a" {...props}>
      Content
    </Tabs>
  ),
  Text: (props: HiddenProps) => <Text {...props}>Content</Text>,
  Textarea: (props: HiddenProps) => <Textarea aria-label="Content" {...props} />,
  VisuallyHidden: (props: HiddenProps) => <VisuallyHidden {...props}>Content</VisuallyHidden>,
};

/** Renders every component with the native `hidden` attribute, next to its name. */
export function HiddenHarness() {
  return (
    <div>
      {Object.entries(HIDDEN_SUBJECTS).map(([name, render]) => (
        <section key={name} data-name={name}>
          {render({ hidden: true })}
        </section>
      ))}
    </div>
  );
}

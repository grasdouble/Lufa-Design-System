/**
 * Compiled only, by `pnpm typecheck:consumer`. The package imports itself by its name, so TypeScript reads
 * its `exports` and the built `dist`, as in an app. A type that does not resolve becomes `any`: each
 * `@ts-expect-error` then reports an unused directive.
 */
import type { ButtonProps, IconName, ToastStore } from '@grasdouble/lufa_design-system';
import {
  Box,
  Button,
  createToastStore,
  FormField,
  getContrastRatio,
  Icon,
  Input,
  Modal,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Toaster,
  useTheme,
} from '@grasdouble/lufa_design-system';

import '@grasdouble/lufa_design-system/style.css';

const buttonProps: ButtonProps = { appearance: 'outline', variant: 'danger' };
const iconName: IconName = 'search';
const toasts: ToastStore = createToastStore();

export function App() {
  const { theme } = useTheme();
  const ratio: number = getContrastRatio('#fff', '#000');

  return (
    <Box as="main" padding="default" data-active={theme}>
      <Button {...buttonProps} iconLeft={iconName} onClick={(event) => event.currentTarget.form?.reset()}>
        Reset {ratio}
      </Button>
      <Button iconLeft={<svg viewBox="0 0 24 24" />}>Own icon</Button>
      <Button as="a" href="/home">
        Home
      </Button>
      <FormField label="Name">
        <Input onChange={(event) => event.target.value.trim()} />
      </FormField>
      <Tabs defaultValue="one" onValueChange={(value) => value.trim()}>
        <TabList aria-label="Pages">
          <Tab value="one">One</Tab>
        </TabList>
        <TabPanel value="one">Content</TabPanel>
      </Tabs>
      <Modal title="Terms" onOpenChange={(open, reason) => open || reason === 'escape'}>
        Text
      </Modal>
      <Toaster store={toasts} />
    </Box>
  );
}

export function Rejected() {
  return (
    <>
      {/* @ts-expect-error Unknown variant, declared next to the component */}
      <Button variant="unknown" />
      {/* @ts-expect-error Unknown spacing, declared in the shared utils */}
      <Box padding="unknown" />
      {/* @ts-expect-error Unknown icon name */}
      <Icon name="unknown" />
      {/* @ts-expect-error A component, not an element */}
      <Button iconLeft={App} />
      {/* @ts-expect-error `href` needs `as="a"` */}
      <Button href="/home" />
    </>
  );
}

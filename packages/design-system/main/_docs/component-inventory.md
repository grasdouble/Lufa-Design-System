# UI Component Inventory - Lufa Design System

**Package**: `@grasdouble/lufa_design-system`  
**Location**: `packages/design-system/main/src/`

This file describes only some of the components. The complete list is in [Architecture > Exported Components](../../_docs/architecture.md#41-exported-components). The types of each component, in its `.tsx` file, are the reference for the props.

---

## Component Catalog

### 1. Box - Universal Layout Primitive

**File**: `foundation/Box/Box.tsx`  
**Type**: Layout primitive (polymorphic)  
**Purpose**: Flexible container for layout compositions

**Props**:

- **Element**: `as`, `div` by default
- **Spacing**: `padding`, `paddingX`, `paddingY`, `paddingTop/Right/Bottom/Left`, `margin`, `marginX`, `marginY`, `marginTop/Right/Bottom/Left` (none, tight, compact, default, comfortable, spacious)
- **Background**: `background` (page, surface, success, error, warning, info, overlay, on-primary, on-secondary, on-success, on-error, on-warning, on-info)
- **Border**: `borderRadius` (none, small, default, medium, large, full), `borderWidth` (none, thin, medium, thick), `borderColor` (default, strong, success, error, warning, info)
- **Shadow**: `shadow` (none, small, medium, large, extra-large)
- **Display**: `display` (block, inline-block, flex, inline-flex, grid, none), `grow`
- **Responsive visibility**: `show`, `hide`, `showFrom`, `hideFrom`

**Example Usage**:

```tsx
<Box padding="default" background="surface">
  Content
</Box>

<Box as="section" padding="spacious" borderRadius="medium">
  <h2>Section Title</h2>
</Box>
```

---

### 2. Stack - Directional Layout Container

**File**: `foundation/Stack/Stack.tsx`  
**Type**: Layout primitive (flexbox-based, polymorphic)  
**Purpose**: Stack elements with consistent spacing

**Props**:

- **Element**: `as`, `div` by default
- **Direction**: `direction` (vertical, horizontal), or one value for each breakpoint
- **Spacing**: `spacing` (none, tight, compact, default, comfortable, spacious)
- **Alignment**: `align` (start, center, end, stretch, baseline), `justify` (start, center, end, space-between, space-around, space-evenly)
- **Layout**: `wrap`, `grow`
- **Responsive visibility**: `show`, `hide`, `showFrom`, `hideFrom`

**Example Usage**:

```tsx
<Stack direction={{ base: 'vertical', md: 'horizontal' }} spacing="default">
  <Text>First</Text>
  <Text>Second</Text>
</Stack>
```

---

### 3. Divider - Visual Separator Component

**File**: `foundation/Divider/Divider.tsx`  
**Type**: Foundation component (spatial separation)  
**Purpose**: Line between two areas

**Props**:

- **Element**: `as` (hr, div). By default, `hr` for a horizontal line and `div` with `role="separator"` for a vertical one
- **Orientation**: `orientation` (horizontal, vertical)
- **Emphasis**: `emphasis` (subtle, default, moderate, strong, bold), for the color and the thickness
- **Spacing**: `spacing` (compact, default, comfortable)
- **Line**: `lineStyle` (solid, dashed)

**Example Usage**:

```tsx
<Divider emphasis="strong" />

<Stack direction="horizontal">
  <div>Content 1</div>
  <Divider orientation="vertical" />
  <div>Content 2</div>
</Stack>
```

---

### 4. Text - Typography Primitive

**File**: `content/Text/Text.tsx`  
**Type**: Typography primitive (polymorphic)  
**Purpose**: Consistent text styling across the design system

**Props**:

- **Element**: `as`, `p` by default. The variant does not change the element
- **Variant**: `variant` (h1, h2, h3, h4, h5, h6, body-large, body, body-small, caption, label)
- **Color**: `color` (primary, secondary, tertiary, success, error, warning, info, inverse)
- **Font**: `fontFamily` (inherit, body, heading, code), `weight` (normal, medium, semibold, bold)
- **Alignment**: `align` (start, left, center, right, justify)
- **Transform**: `transform` (none, uppercase, lowercase, capitalize)

**Example Usage**:

```tsx
<Text as="h1" variant="h1" weight="bold">
  Page Title
</Text>

<Text variant="body" color="secondary">
  This is body text.
</Text>
```

---

### 5. Icon - Icon Display Component

**File**: `content/Icon/Icon.tsx`  
**Type**: Display component (polymorphic)  
**Purpose**: Icon from the Lucide library, or your own SVG

**Props**:

- **Icon**: `name` (an `IconName`), or one SVG element in `children`
- **Size**: `size` (xs, sm, md, lg, xl)
- **Color**: `color` (currentColor, primary, secondary, success, error, warning, info, muted)
- **Accessibility**: `title`. Without it, the icon is decorative and hidden from assistive technology

---

### 6. Button - Interactive Action Element

**File**: `interaction/Button/Button.tsx`  
**Type**: Interactive component (polymorphic)  
**Purpose**: Button with several appearances, variants, sizes and states

**Props**:

- **Appearance**: `appearance` (solid, outline, ghost)
- **Variant**: `variant` (primary, secondary, success, danger, warning, info, neutral)
- **Size**: `size` (sm, md, lg)
- **Radius**: `radius` (none, sm, base, md, full)
- **Icons**: `iconLeft`, `iconRight` (IconSource: a name or an SVG element)
- **States**: `loading`, `disabled`, `fullWidth`
- **Element**: `as`, `button` by default
- **Native type**: `type` (button, submit, reset), `button` by default

An icon-only button needs an accessible name, such as `aria-label`. `IconButton` requires it.

**Example Usage**:

```tsx
<Button appearance="solid" variant="primary" size="md">
  Click me
</Button>

<Button appearance="solid" variant="success" iconLeft="check">
  Save
</Button>

<Button appearance="solid" variant="primary" loading>
  Saving...
</Button>

<Button as="a" href="/home" appearance="ghost" variant="neutral">
  Home
</Button>
```

---

### 7. Badge - Status Indicator Component

**File**: `content/Badge/Badge.tsx`  
**Type**: Display component (status indicators)  
**Purpose**: Short status, with a color for its meaning

**Props**:

- **Variant**: `variant` (default, success, danger, warning, info)
- **Size**: `size` (sm, md, lg)
- **Dot**: `dot` (boolean), adds a visual dot before the text
- **Element**: `as` (span, div, label), `span` by default

**Example Usage**:

```tsx
<Badge variant="success">Active</Badge>

<Badge variant="danger" dot>
  Failed
</Badge>
```

---

### 8. Interaction Form Controls - Textarea, Select, Checkbox, Switch, RadioGroup

Source: `src/interaction/` (`Textarea/`, `Select/`, `ChoiceControl/`, `Checkbox/`, `Switch/`, `RadioGroup/`). Radio is in `RadioGroup/Radio.tsx` and is only valid inside a RadioGroup.

| Component  | Source                      | Name source                                                | Wrapper gets `className`/`style`          |
| ---------- | --------------------------- | ---------------------------------------------------------- | ----------------------------------------- |
| Textarea   | `Textarea/Textarea.tsx`     | FormField, Label with `htmlFor`, or `aria-label`           | No; the `<textarea>` gets them            |
| Select     | `Select/Select.tsx`         | FormField, Label with `htmlFor`, or `aria-label`           | Yes (`<span>`)                            |
| Checkbox   | `Checkbox/Checkbox.tsx`     | `label`, `aria-label`, or `aria-labelledby` (one required) | Yes (`<div>`)                             |
| Switch     | `Switch/Switch.tsx`         | `label`, `aria-label`, or `aria-labelledby` (one required) | Yes (`<div>`)                             |
| RadioGroup | `RadioGroup/RadioGroup.tsx` | Its own `label` (legend)                                   | Yes (`<fieldset>`, which also gets `ref`) |
| Radio      | `RadioGroup/Radio.tsx`      | `label`, `aria-label`, or `aria-labelledby` (one required) | Yes (`<div>`)                             |

Documentation: `docusaurus/docs/interaction/{Textarea,Select,Checkbox,Switch,RadioGroup}.mdx`. Stories: `storybook/src/stories/interaction/`.

### 9. Feedback, Overlay - Spinner, Toaster, Modal, Tooltip, Popover, DropdownMenu

**Files**: `feedback/Spinner/Spinner.tsx`, `feedback/Toast/Toaster.tsx`, `feedback/Toast/toastStore.ts`, `overlay/Modal/Modal.tsx`, `overlay/Tooltip/Tooltip.tsx`, `overlay/Popover/Popover.tsx`, `overlay/DropdownMenu/DropdownMenu.tsx`
**Type**: Feedback and overlay components
**Purpose**: Show work in progress, short transient messages, and dialogs

**Features**:

- Spinner: `size`, `label` (status region) or `decorative`
- Toaster with `createToastStore()`: `show`, `dismiss`, `subscribe`, `getSnapshot`; three visible toasts; errors and actions stay until dismissed
- Modal: built on the native `dialog`; `trigger` or controlled `open`; `role="alertdialog"` with `description`; `onOpenChange(open, reason)`
- Tooltip: `purpose` `description` or `label`; `placement`; opens on keyboard focus and after a delay on hover
- Popover: non-modal; required `aria-label` or `aria-labelledby`; `placement`, `align`; `onOpenChange(open, reason)`
- DropdownMenu: menu of actions named by its trigger; `DropdownMenuItem`, `DropdownMenuGroup`, `DropdownMenuSeparator`; keyboard navigation

**Docs**: `docusaurus/docs/feedback/Spinner.mdx`, `docusaurus/docs/feedback/Toaster.mdx`, `docusaurus/docs/overlay/Modal.mdx`, `docusaurus/docs/overlay/Tooltip.mdx`, `docusaurus/docs/overlay/Popover.mdx`, `docusaurus/docs/overlay/DropdownMenu.mdx`

### 10. IconButton - Icon-only Action

**File**: `interaction/IconButton/IconButton.tsx`
**Type**: Interaction component, built on Button
**Purpose**: Square button with only an icon and a required accessible `label`

**Docs**: `docusaurus/docs/interaction/IconButton.mdx`

### 11. Navigation, Table - Breadcrumb, Pagination, Tabs, Table

**Files**: `navigation/Breadcrumb/Breadcrumb.tsx`, `navigation/Pagination/Pagination.tsx`, `navigation/Tabs/Tabs.tsx`, `content/Table/Table.tsx`, `content/Table/TableSortHeader.tsx`
**Type**: Navigation and content components
**Purpose**: Path to the current page, pages of a list, views of one page, and tables with sortable headers

**Features**:

- Breadcrumb: `nav` landmark of `BreadcrumbItem`; `current` sets `aria-current="page"`; `as` takes a router link
- Pagination: pages are buttons with `onPageChange`, or links with `getLinkProps` and `linkAs`; `getPageLabel` must contain the visible text; focus kept on a step that becomes unavailable when the router ref is passed
- Tabs: `Tabs`, `TabList`, `Tab`, `TabPanel`; `activation` `automatic` or `manual`; panels stay mounted; throws outside Tabs
- Table: required `caption`, `hideCaption`; the scrolling region is a tab stop only while the table overflows; `TableSortHeader` with `sort` and `onSortChange`; the consumer sorts the rows

**Docs**: `docusaurus/docs/navigation/Breadcrumb.mdx`, `docusaurus/docs/navigation/Pagination.mdx`, `docusaurus/docs/navigation/Tabs.mdx`, `docusaurus/docs/content/Table.mdx`

---

## Related Documentation

- [Design System README](../../README.md)
- [Tokens Package](../../tokens/README.md)
- [Story Guide](../../storybook/_docs/story-guide.md)
- [Playwright Tests](../../playwright/README.md)
- [Architecture & Decisions](../../_docs/architecture.md)
- [Roadmap](../../_docs/overview.md#roadmap)

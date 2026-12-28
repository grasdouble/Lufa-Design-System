---
'@grasdouble/lufa_design-system-docusaurus': patch
'@grasdouble/lufa_design-system-storybook': patch
---

docs: correct installation, theming, Divider, typography and token-name references to match source; add Accordion, Alert and FormField pages with live demos; add Breadcrumb, Pagination, Tabs and Table pages with live demos; list getting-started, token and accessibility pages in the sidebar; add a FormField story covering label, description, error, required and a custom select control

- Link: documents the underline default, when `plain` is allowed (navigation only), and `inverse` on primary fills; stories and examples match
- Theming and colour pages: high-contrast examples use the black page, white text and light-blue accent values of the bundled theme; the testing guide wraps plain links in `<nav>`
- Typography: primitive font weights are marked as not for components; the semantic weight tokens (`normal`, `medium`, `semibold`) are documented as the ones to use, with the rule for components and themes
- Architecture notes: the mode selectors use `[data-theme][data-mode='…']`, matching the bundled themes
- Theming guide: the tertiary text example is `#6b7280` (4.83:1 on white; was `#9ca3af`, 2.54:1); the opacity token is `--lufa-semantic-interactive-opacity-disabled`; the Input page documents read-only and disabled text
- Form controls: new pages with live demos and new stories for Textarea, Select, Checkbox, Switch, and RadioGroup (with Radio); the FormField and Input pages link to them
- Spinner, IconButton, Modal and Toaster: new pages with live demos, stories under Feedback, Interaction and Overlay, and entries in the sidebar and the component overview
- Tooltip, Popover and DropdownMenu: new pages with live demos, stories under Overlay, and entries in the sidebar and the component overview; the IconButton page documents its `tooltip` prop
- Navigation and Table: new pages with live demos and stories under Navigation and Content, and entries in the sidebar and the component overview; the component status table lists every component
- The documentation of the published components is in the `.d.ts` types; the JavaScript no longer contains JSDoc comments
- Installation: the guide and the package READMEs state the GitHub Packages registry line, the `read:packages` token passed through `GITHUB_TOKEN`, what a 401 means, and that `lucide-react` is not a dependency to install
- Remove the unused `lucide-react` dependency of both packages
- Bundlers and Next.js: new page on what an app downloads, and on the components that a React Server Component can use
- Icon, Button, IconButton and DropdownMenu: how to use your own SVG, with a live demo and a story
- Flex, Cluster, Grid and DotNav: the pages, demos and stories use the shared words and `aria-label`

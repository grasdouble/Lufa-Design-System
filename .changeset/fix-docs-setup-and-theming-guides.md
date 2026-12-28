---
"@grasdouble/lufa_design-system-docusaurus": patch
"@grasdouble/lufa_design-system-storybook": patch
---

docs: correct installation, theming, Divider, typography and token-name references to match source; add Accordion, Alert and FormField pages with live demos; list getting-started, token and accessibility pages in the sidebar; add a FormField story covering label, description, error, required and a custom select control
- Link: documents the underline default, when `plain` is allowed (navigation only), and `inverse` on primary fills; stories and examples match
- Theming and colour pages: high-contrast examples use the black page, white text and light-blue accent values of the bundled theme; the testing guide wraps plain links in `<nav>`
- Typography: primitive font weights are marked as not for components; the semantic weight tokens (`normal`, `medium`, `semibold`) are documented as the ones to use, with the rule for components and themes
- Architecture notes: the mode selectors use `[data-theme][data-mode='…']`, matching the bundled themes
- Form controls: new pages with live demos and new stories for Textarea, Select, Checkbox, Switch, and RadioGroup (with Radio); the FormField and Input pages link to them

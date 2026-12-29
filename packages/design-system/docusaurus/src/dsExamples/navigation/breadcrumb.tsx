import { Breadcrumb, BreadcrumbItem } from '@grasdouble/lufa_design-system';

/**
 * Path to this page. The links go to real pages, and the last item, with its `href`, is the page the reader is on.
 */
export function LiveDemo() {
  return (
    <Breadcrumb>
      <BreadcrumbItem href="/docs/intro">Home</BreadcrumbItem>
      <BreadcrumbItem href="/docs/components/overview">Components</BreadcrumbItem>
      <BreadcrumbItem current href="/docs/navigation/breadcrumb">
        Breadcrumb
      </BreadcrumbItem>
    </Breadcrumb>
  );
}

'use client';

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { forwardRef, useId, useLayoutEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';

import type { VisibleLabel } from '../../interaction/ChoiceControl';
import type { ComponentSize } from '../../utils/component-values';
import { VisuallyHidden } from '../../utility/VisuallyHidden';
import styles from './Table.module.css';

/** Props for the `Table` component, including those of its `table` element. */
export type TableProps = {
  /** Title of the table, above it. It names the table. */
  caption: VisibleLabel;

  /**
   * Hides the caption, which still names the table.
   * @default false
   */
  hideCaption?: boolean;

  /**
   * Space in the cells, and size of the text.
   * @default 'md'
   */
  size?: ComponentSize;

  /** Native `thead`, `tbody` and `tfoot` elements, with their rows. */
  children: ReactNode;

  // Declared, because TypeScript accepts any undeclared attribute with a hyphen in JSX.
  /** Not available: `caption` names the table. */
  'aria-label'?: never;

  /** Not available: `caption` names the table. */
  'aria-labelledby'?: never;
} & Omit<ComponentPropsWithoutRef<'table'>, 'children' | 'aria-label' | 'aria-labelledby'>;

/**
 * Table built on the native elements, which the consumer writes as children.
 *
 * `className`, `style`, `dir`, and `hidden` apply to the wrapper that scrolls. The ref and every other
 * prop go to the native table. Align a column of numbers with `style={{ textAlign: 'end' }}` on its cells.
 *
 * Accessibility contract: the native elements supply every role, and `caption` names the table, also
 * when it is hidden. Consumers must write the headers as `th`: with `scope="col"` in the `thead`, and
 * with `scope="row"` on the cell that names its row, usually the first one. Keyboard: a table wider
 * than its place scrolls sideways, in a `region` named by the caption that is a tab stop, for the arrow
 * keys. A table that fits is neither, and the markup of the server never is. Controls in the cells keep
 * their own keys and tab stops. In a table that scrolls, a control comes fully into view when the keyboard
 * reaches it.
 *
 * @example
 * ```tsx
 * <Table caption="Invoices">
 *   <thead>
 *     <tr>
 *       <th scope="col">Client</th>
 *       <th scope="col" style={{ textAlign: 'end' }}>Amount</th>
 *     </tr>
 *   </thead>
 *   <tbody>
 *     <tr>
 *       <th scope="row">Ada</th>
 *       <td style={{ textAlign: 'end' }}>100</td>
 *     </tr>
 *   </tbody>
 * </Table>
 * ```
 */
export const Table = forwardRef<HTMLTableElement, TableProps>(
  ({ caption, hideCaption = false, size = 'md', className, style, dir, hidden, children, ...props }, ref) => {
    const captionId = `lufa-table-${useId()}-caption`;
    const scrollerRef = useRef<HTMLDivElement>(null);
    const isPressing = useRef(false);
    const [isScrollable, setScrollable] = useState(false);

    useLayoutEffect(() => {
      const scroller = scrollerRef.current!;
      let place = 0;
      let content = 0;
      // Also runs once at the start, before the table is painted.
      const observer = new ResizeObserver((entries) => {
        for (const { target, contentBoxSize, borderBoxSize } of entries) {
          if (target === scroller) place = contentBoxSize[0].inlineSize;
          else content = borderBoxSize[0].inlineSize;
        }
        // Each of these widths is rounded in its own way, so one pixel between them proves nothing.
        const isSpilling = scroller.scrollWidth - scroller.clientWidth > 1;
        setScrollable(isSpilling || content - place >= 0.5);
      });
      observer.observe(scroller);
      // The place stays the same when a new content makes the table wider.
      observer.observe(scroller.firstElementChild!);
      return () => observer.disconnect();
    }, []);

    return (
      <div
        ref={scrollerRef}
        {...(isScrollable && { role: 'region', tabIndex: 0, 'aria-labelledby': captionId })}
        className={clsx(styles.scroller, className)}
        style={style}
        dir={dir}
        hidden={hidden}
        // A press gives the focus in the same task. `:active` cannot tell it: Firefox only sets it after the
        // focus event. In the capture phase, because a control in a cell can stop the propagation.
        onMouseDownCapture={() => {
          isPressing.current = true;
          setTimeout(() => {
            isPressing.current = false;
          });
        }}
        onFocus={(event) => {
          // The browser leaves a control that is partly visible as it is, with its focus ring cut. Not
          // during a press, which must end on the same control.
          if (isScrollable && !isPressing.current && event.target.matches(':focus-visible')) {
            event.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }
        }}
      >
        <table {...props} ref={ref} className={clsx(styles.table, styles[`size-${size}`])}>
          <caption id={captionId} className={hideCaption ? undefined : styles.caption}>
            {hideCaption ? <VisuallyHidden>{caption}</VisuallyHidden> : caption}
          </caption>
          {children}
        </table>
      </div>
    );
  }
);
Table.displayName = 'Table';

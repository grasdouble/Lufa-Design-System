import type { ForwardedRef } from 'react';
import { forwardRef, memo } from 'react';

/**
 * Status message.
 *
 * Accessibility contract: exposes `role="status"` and adds no keyboard behavior.
 */
export const OnExport = () => <div role="status" />;

/**
 * Accessibility contract: the native button supplies its role and keyboard activation.
 *
 * @example
 * <OnImplementation />
 */
const OnImplementationImpl = (_: object, ref: ForwardedRef<HTMLButtonElement>) => <button ref={ref} type="button" />;

export const OnImplementation = memo(forwardRef(OnImplementationImpl));

/** Accessibility contract: adds no ARIA role or tab stop. */
const Local = () => <div />;
export { Local };

export const notAComponent = () => null;

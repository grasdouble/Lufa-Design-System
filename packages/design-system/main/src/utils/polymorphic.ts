import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ComponentRef, ElementType, Ref } from 'react';

/**
 * Ref type inferred from a polymorphic component's rendered element.
 */
export type PolymorphicRef<T extends ElementType> = ComponentPropsWithRef<T>['ref'];

/**
 * Combines component-owned props with the props of the element selected through `as`.
 */
export type PolymorphicProps<T extends ElementType, OwnProps = object> = OwnProps & {
  /** HTML element or React component to render. */
  as?: T;
} & Omit<ComponentPropsWithoutRef<T>, keyof OwnProps | 'as'>;

/**
 * Polymorphic props including a ref inferred from the selected element.
 */
export type PolymorphicPropsWithRef<T extends ElementType, OwnProps = object> = PolymorphicProps<T, OwnProps> & {
  /** Ref forwarded to the rendered element. */
  ref?: PolymorphicRef<T>;
};

/**
 * Adds a typed ref to complete polymorphic props, which already include `as` and the native attributes.
 *
 * Unlike `PolymorphicRef`, it rejects a ref on a custom component that does not accept one.
 */
export type WithElementRef<T extends ElementType, Props> = Props & {
  /** Ref forwarded to the rendered element. */
  ref?: Ref<ComponentRef<T>>;
};

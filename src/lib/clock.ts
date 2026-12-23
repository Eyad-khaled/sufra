/**
 * The time a server component renders at. Server components render once per
 * request, so reading the clock there is not the render-impurity the
 * react-hooks/purity rule guards against in client components.
 */
export const requestTime = () => Date.now();

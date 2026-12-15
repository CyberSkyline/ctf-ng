export const SITE_NAME = 'President\'s Cup';

/**
 * Sets the document title to "{page} | President's Cup" (WCAG 2.4.2).
 *
 * React 19 hoists <title> into <head>, ahead of the entrypoint's static
 * "President's Cup" <title>, and removes it when the component unmounts.
 * A branch that renders no PageTitle therefore falls back to the bare
 * site name, so render one in every branch a route can return (including
 * errors and loading) to keep the page name in the title.
 */
export default function PageTitle({ page }: { page: string }) {
  return <title>{`${page} | ${SITE_NAME}`}</title>;
}

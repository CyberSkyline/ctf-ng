import { TbExternalLink } from 'react-icons/tb';

/**
 * Marks a link that opens in a new tab (WCAG G201): a decorative external-link icon for sighted users
 * and hidden "(opens in new tab)" text for screen readers. Place it as the last child of the link.
 * Pass icon={false} when the link already has its own icon (e.g. a download button).
 */
export default function NewTabIndicator({ icon = true }: { icon?: boolean }) {
  return (
    <>
      {icon && <TbExternalLink aria-hidden className="ms-0.5 inline-block align-[-0.125em]" />}
      <span className="sr-only"> (opens in new tab)</span>
    </>
  );
}

/**
 * True when href points to another site over http(s). Relative links, same-host links,
 * in-page anchors and non-web schemes such as mailto: are not external.
 */
export function isExternalHref(href: string | undefined) {
  if (!href) {
    return false;
  }
  try {
    const url = new URL(href, window.location.href);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.host !== window.location.host;
  } catch {
    return false;
  }
}

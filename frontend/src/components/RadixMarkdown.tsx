import {
  Blockquote,
  Code,
  Em,
  Heading,
  Link,
  Strong,
  Table,
  Text,
} from '@radix-ui/themes';
import { type ReactNode, useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import NewTabIndicator, { isExternalHref } from './NewTabIndicator';

const DISALLOWED_TAGS = [ 'input', 'picture', 'source', 'kbd', 'script' ];

const SELF_ROOT_PATH = window.location.origin;
const PRESCUP_DOMAIN = 'presidentscup.us';

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames : defaultSchema.tagNames?.filter((t) => !DISALLOWED_TAGS.includes(t)),
  attributes : {
    ...defaultSchema.attributes,
    img : [
      // Only allow src urls from predefined domains
      [ 'src', /^\// ],
      [ 'src', new RegExp(`^${SELF_ROOT_PATH}`) ],
      [ 'src', new RegExp(`^${PRESCUP_DOMAIN}`) ],
    ],
  },
};

/**
 * Mapping of html elements to their themed Radix UI counterparts to use when rendering markdown.
 */
const COMPONENTS: Components = {
  p : ({ children }) => <Text as="p" color="gray" className="!mb-2 last:!mb-0">{children}</Text>,
  em : ({ children }) => <Em>{children}</Em>,
  strong : ({ children }) => <Strong>{children}</Strong>,
  code : ({ children }) => <Code color="gray">{children}</Code>,
  pre : ({ children }) => <pre className="[&>code]:block [&>code]:mb-2 [&>code]:!p-2">{children}</pre>,
  blockquote : ({ children }) => <Blockquote>{children}</Blockquote>,
  a : ({ href, children }) => (isExternalHref(href)
    ? (
      <Link href={href} target="_blank" rel="noopener noreferrer">
        {children}
        <NewTabIndicator />
      </Link>
    )
    : <Link href={href}>{children}</Link>),
  ul : ({ children }) => <ul className="list-disc list-inside mb-2 ms-2">{children}</ul>,
  ol : ({ children }) => <ol className="list-decimal list-inside mb-2 ms-2">{children}</ol>,
  li : ({ children }) => <Text asChild color="gray" mb="1"><li>{children}</li></Text>,
  table : ({ children }) => <Table.Root className="w-fit max-w-full mb-2">{children}</Table.Root>,
  thead : ({ children }) => <Table.Header>{children}</Table.Header>,
  tbody : ({ children }) => <Table.Body>{children}</Table.Body>,
  tr : ({ children }) => <Table.Row>{children}</Table.Row>,
  th : ({ children }) => <Table.ColumnHeaderCell>{children}</Table.ColumnHeaderCell>,
  td : ({ children }) => <Table.Cell>{children}</Table.Cell>,
};

const HEADING_SIZES = [ '6', '5', '4', '3', '3', '3' ] as const;

/**
 * Markdown h1-h6 as Radix headings. headingOffset shifts the rendered level down (capped at h6) so
 * markdown can sit under the page's own headings (WCAG 1.3.1); the visual size follows the markdown level.
 */
function headingComponents(headingOffset: number): Components {
  return Object.fromEntries(HEADING_SIZES.map((size, i) => {
    const Tag = `h${Math.min(i + 1 + headingOffset, 6)}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    return [ `h${i + 1}`, ({ children }: { children?: ReactNode }) => <Heading size={size} as={Tag}>{children}</Heading> ];
  }));
}

// Suppress gray color to allow elements to inherit from parent in cases where that makes more sense (i.e. announcement callouts)
const INHERIT_COLOR_COMPONENTS: Components = {
  ...COMPONENTS,
  p : ({ children }) => <Text as="p" className="!mb-2 last:!mb-0">{children}</Text>,
  li : ({ children }) => <Text asChild mb="1"><li>{children}</li></Text>,
};

/**
 * Renders the given string as markdown using Radix UI components.
 * Defaults paragraph/list text to gray. Pass inheritColor to pick up a colored container's color instead.
 * Pass headingOffset to render markdown headings that many levels lower (e.g. 1 turns # into h2).
 */
export default function RadixMarkdown({ children, inheritColor = false, headingOffset = 0 }: {
  children: string;
  inheritColor?: boolean;
  headingOffset?: number;
}) {
  const components = useMemo(() => ({
    ...(inheritColor ? INHERIT_COLOR_COMPONENTS : COMPONENTS),
    ...headingComponents(headingOffset),
  }), [ inheritColor, headingOffset ]);

  return (
    <ReactMarkdown
      components={components}
      remarkPlugins={[ remarkGfm ]}
      rehypePlugins={[ rehypeRaw, [ rehypeSanitize, SANITIZE_SCHEMA ] ]}
    >
      {children}
    </ReactMarkdown>
  );
}

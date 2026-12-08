import { Grid, Heading } from '@radix-ui/themes';
import type { Event } from '@/types';
import EventCard, { type HeadingLevel } from './EventCard';

/**
 * headingLevel is the level of this section's top heading: the year when one
 * is shown, otherwise the event cards themselves.
 */
export default function EventSection({ year, eventsInYear, headingLevel = 3 }: {
  year?: string,
  eventsInYear: Event[],
  headingLevel?: HeadingLevel,
}) {
  const showYear = year !== undefined && year !== 'Unknown';
  const cardLevel = showYear ? Math.min(headingLevel + 1, 6) as HeadingLevel : headingLevel;

  return (
    <section key={year}>
      {showYear && (
        <Heading as={`h${headingLevel}` as const} className="!mb-3" size="4">
          {year}
        </Heading>
      )}
      <Grid
        columns={{
          initial : '1', xs : '1', sm : '2', lg : '3',
        }}
        gap="3"
      >
        {eventsInYear.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            headingLevel={cardLevel}
          />
        ))}
      </Grid>
    </section>
  );
}

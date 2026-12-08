import type { Event } from '@/types';
import {
  Box,
  Flex,
  Grid,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import { groupBy } from 'lodash';
import { Fragment, useMemo } from 'react';
import type { HeadingLevel } from './EventCard';
import EventSection from './EventSection';

export default function EventGrid({
  events, loading = false, group = false, headingLevel = 3,
} : { events: Event[], loading?: boolean, group?: boolean, headingLevel?: HeadingLevel }) {
  const sortedEvents = useMemo(() => events.slice().sort((a, b) => {
    const dateA = a.start_time ? new Date(a.start_time).getTime() : 0;
    const dateB = b.start_time ? new Date(b.start_time).getTime() : 0;
    return dateA - dateB;
  }), [ events ]);

  const groupedEvents = useMemo(() => {
    if (!group) return { Unknown : sortedEvents };
    return groupBy(sortedEvents, (event) => (event.start_time ? new Date(event.start_time).getFullYear().toString() : 'Unknown'));
  }, [ sortedEvents, group ]);

  return (
    <Flex direction="column" gap="8">
      {loading && (
        <Box>
          {group && <Text as="div" aria-hidden className="!mb-3" size="4" weight="bold"><Skeleton>YYYY</Skeleton></Text>}
          <Grid
            columns={{
              initial : '1', xs : '1', sm : '2', lg : '3',
            }}
            gap="3"
          >
            <Skeleton className="min-h-48 !rounded-lg" />
            <Skeleton className="min-h-48 !rounded-lg" />
            <Skeleton className="min-h-48 !rounded-lg" />
          </Grid>
        </Box>
      )}
      {[ ...Object.entries(groupedEvents) ]
        .reverse()
        .map(([ year, eventsInYear ]) => (
          <Fragment key={year}>
            <EventSection
              year={year}
              eventsInYear={eventsInYear}
              headingLevel={headingLevel}
            />
          </Fragment>
        ))}
    </Flex>
  );
}

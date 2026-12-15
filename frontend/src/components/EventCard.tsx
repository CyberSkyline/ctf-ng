import { TeamIcon, UserIcon } from '@/constants';
import type { Event } from '@/types';
import { formatDate } from '@/util';
import {
  Box,
  Card,
  Flex,
  Heading,
  Inset,
  Text,
} from '@radix-ui/themes';
import EventBadge from 'components/EventBadge';
import EventGraphic from 'components/EventGraphic';
import { TbCalendarEvent, TbClock } from 'react-icons/tb';
import { Link } from 'react-router';

export type HeadingLevel = 2 | 3 | 4 | 5 | 6;

/**
 * Only the event name is a link, so the link's accessible name is just the
 * name (WCAG 2.4.4). The link's ::after stretches over the whole card to keep
 * it clickable; see .card-link in index.css.
 */
export default function EventCard({ event, headingLevel = 3 }: { event: Event, headingLevel?: HeadingLevel }) {
  const individual = event.max_team_size === 1;

  return (
    <Card className="card-link">
      <Flex direction="row" gap="4" className="h-full">
        <Inset side="left" className="empty:hidden shrink-0">
          <EventGraphic event={event} className="w-32 shadow !rounded-none" />
        </Inset>
        <Flex direction="column" gap="2" className="flex-grow" justify="between">
          <Box>
            <Heading as={`h${headingLevel}` as const} size="4">
              <Link to={`/events/${event.id}`} className="card-link-target">{event.name}</Link>
            </Heading>
            <EventBadge eventId={event.id} size="2" className="mt-2" />
          </Box>
          <Flex direction="column">
            <Text size="2" color="gray">
              {individual ? (
                <>
                  <UserIcon className="inline" />
                  {' '}
                  Individual
                </>
              ) : (
                <>
                  <TeamIcon className="inline" />
                  {` Teams of 2${event.max_team_size > 2 ? `-${event.max_team_size}` : ''}`}
                </>
              )}
            </Text>

            { event.start_time && (
              <Text size="2" color="gray">
                <TbCalendarEvent className="inline" aria-label="Event start time" />
                {' '}
                {formatDate(event.start_time, {
                  year : 'numeric', month : 'numeric', day : 'numeric', hour : '2-digit', minute : '2-digit',
                })}
              </Text>
            ) }

            { event.time_limit_minutes && (
              <Text size="2" color="gray">
                <TbClock className="inline" aria-label="Event time limit" />
                {' '}
                {
                  new Intl.DurationFormat('en')
                    .format({
                      hours : Math.floor(event.time_limit_minutes / 60),
                      minutes : event.time_limit_minutes % 60,
                    })
                }
              </Text>
            ) }
          </Flex>
        </Flex>
      </Flex>
    </Card>
  );
}

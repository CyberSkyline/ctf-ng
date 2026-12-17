import { useMyAnnouncements } from '@/hooks/announcements';
import { useMyEvents } from '@/hooks/events';

import { AnnouncementIcon, COLOR_WARNING } from '@/constants';
import {
  Callout,
  Container,
  Flex,
  Heading,
  Text,
} from '@radix-ui/themes';
import { ErrorCallout } from 'components/Callouts';
import HeaderContainer from 'components/HeaderContainer';
import RadixMarkdown from 'components/RadixMarkdown';
import { isEmpty, map } from 'lodash';
import PastEvents from 'routes/dashboard/PastEvents';
import UpcomingEvents from 'routes/dashboard/UpcomingEvents';
import EventCard from 'components/EventCard';
import PageTitle from 'components/PageTitle';
import useServerTime from '@/hooks/serverTime';

export default function Dashboard() {
  const { data, error } = useMyEvents();
  const { data : announcements, error : announcementError } = useMyAnnouncements();
  const currentTime = useServerTime();

  const liveEvents = data?.filter(
    (event) => {
      if (event.start_time && currentTime.now < new Date(event.start_time)) {
        // events that haven't started yet shouldn't be shown
        return false;
      }

      if (event.end_time && currentTime.now > new Date(event.end_time)) {
        // events that have ended shouldn't be shown
        return false;
      }

      return true;
    },
  );

  if (error) {
    return (
      <>
        <PageTitle page="Dashboard" />
        <ErrorCallout>{error.message}</ErrorCallout>
      </>
    );
  }

  return (
    <>
      <PageTitle page="Dashboard" />
      <Heading as="h1" className="sr-only">Dashboard</Heading>
      {announcementError && <ErrorCallout className="mb-3">{announcementError.message}</ErrorCallout>}
      <HeaderContainer>
        {!isEmpty(announcements) && (
          <Flex direction="column" gap="3" className="mb-3">
            {
            map(announcements, ({ id, title, message }) => (
              <Callout.Root variant="surface" color={COLOR_WARNING} key={id}>
                <Callout.Icon>
                  {/* Decorative: every announcement was read as "Warning", whatever it said (WCAG 1.1.1). */}
                  <AnnouncementIcon aria-hidden />
                </Callout.Icon>
                <Flex direction="column" className="-mt-[2px]">
                  <Text weight="bold" size="3">{title}</Text>
                  <RadixMarkdown inheritColor>{message}</RadixMarkdown>
                </Flex>
              </Callout.Root>
            ))
          }
          </Flex>
        )}
        {liveEvents && liveEvents.length > 0 && (
          <Flex direction="column" gap="3">
            {liveEvents.map((event) => (
              <EventCard key={event.id} event={event} headingLevel={2} />
            ))}
          </Flex>
        )}
      </HeaderContainer>

      <Container size="4">
        <Flex direction="column" gap="4" my="8">
          <Heading as="h2" size="6">Your Upcoming Events</Heading>
          <UpcomingEvents />

          <PastEvents />
        </Flex>
      </Container>
    </>
  );
}

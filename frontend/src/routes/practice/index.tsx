import { usePracticeEvents } from '@/hooks/events';
import {
  Button,
  Card,
  Container,
  Flex,
  Heading,
} from '@radix-ui/themes';
import RadixMarkdown from 'components/RadixMarkdown';
import { Link } from 'react-router';
import PageTitle from 'components/PageTitle';

export default function Practice() {
  const { data } = usePracticeEvents();
  const practiceEvent = data?.[0];
  const practiceBtnText = 'Go to Practice Area';

  return (
    <Container size="2" align="center" className="mt-12">
      <PageTitle page="Practice" />
      <Card size="4" className="max-w-2xl">
        <Flex direction="column" gap="4">
          <Heading as="h1" size="6" align="center">Practice Area Notice</Heading>
          <Flex
            direction="column"
            gap="4"
            align="center"
            flexGrow="1"
            overflowY="auto"
            px="4"
            className="max-h-[50vh]"
          >
            <RadixMarkdown>
              {`
The Practice Area hosts President's Cup challenges and is open to all. Participants can earn certificates of completion for
 each challenge, which may be used for PDU/CPE credits.

Our team is working to convert and transfer all legacy challenges onto this platform.

For additional resources, visit the [prescup-challenges GitHub](https://github.com/cisagov/prescup-challenges) for solution guides,
 challenge code, virtual machine builds, and containers.

For questions about access or eligibility, please [contact the President's Cup team](mailto:presidentscup@cisa.dhs.gov).
              `}
            </RadixMarkdown>
          </Flex>
          <Flex justify="between" className="border-t border-[var(--gray-7)]" pt="4">
            {practiceEvent ? (
              <Button asChild>
                <Link to={`/events/${practiceEvent.id}`}>{practiceBtnText}</Link>
              </Button>
            ) : (
              <Button disabled>{practiceBtnText}</Button>
            )}
          </Flex>
        </Flex>
      </Card>
    </Container>
  );
}

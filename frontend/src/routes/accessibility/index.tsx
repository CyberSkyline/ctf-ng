import {
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Link as RadixLink,
  Text,
} from '@radix-ui/themes';
import { KEYBOARD_TERMINAL_REQUEST_PATH, OtherAccommodations, TIMED_EVENT_WARNING } from 'components/Accommodations';
import HeaderContainer from 'components/HeaderContainer';
import PageTitle from 'components/PageTitle';
import { Link } from 'react-router';

// Section 508 accommodation statement, linked from the global footer.
export default function AccessibilityPage() {
  return (
    <>
      <PageTitle page="Accessibility" />

      <HeaderContainer>
        <Heading as="h1" size="8">Accessibility</Heading>
        <Text as="p" color="gray">
          We want everyone to be able to compete. This page lists the accommodations we offer and how to ask for them.
        </Text>
      </HeaderContainer>

      <Container size="2" my="8">
        <Flex direction="column" gap="8">
          <Flex direction="column" gap="3" asChild>
            <section aria-labelledby="keyboard-terminal">
              <Heading as="h2" size="5" id="keyboard-terminal">Keyboard terminal for your workspace</Heading>
              <Text as="p">
                Your Kali workspace normally opens as a graphical desktop. That desktop is a picture streamed to your
                browser, so screen readers can&apos;t read it and some keyboard shortcuts don&apos;t work.
              </Text>
              <Text as="p">
                The keyboard terminal gives you a text shell into the same workspace instead. It works with screen
                readers and the keyboard, and has the same tools.
              </Text>
              <Card size="2">
                <Flex direction="column" gap="3">
                  <Heading as="h3" size="3">How to get it</Heading>
                  <ol className="list-decimal pl-5 flex flex-col gap-1">
                    <li>Select Request Keyboard Terminal. This opens a support ticket for you.</li>
                    <li>An admin turns it on for your account.</li>
                    <li>Open any challenge. Your workspace now opens as a terminal.</li>
                  </ol>
                  <Text as="p" size="2" color="gray">
                    {TIMED_EVENT_WARNING}
                  </Text>
                  <div>
                    <Button asChild>
                      <Link to={KEYBOARD_TERMINAL_REQUEST_PATH}>Request Keyboard Terminal</Link>
                    </Button>
                  </div>
                </Flex>
              </Card>
            </section>
          </Flex>

          <Flex direction="column" gap="3" asChild>
            <section aria-labelledby="other-accommodations">
              <Heading as="h2" size="5" id="other-accommodations">Other accommodations</Heading>
              <OtherAccommodations />
            </section>
          </Flex>

          <Flex direction="column" gap="3" asChild>
            <section aria-labelledby="our-commitment">
              <Heading as="h2" size="5" id="our-commitment">Our commitment</Heading>
              <Text as="p">
                This platform aims to meet Section 508 and WCAG 2.1 AA. If something blocks you,
                {' '}
                <RadixLink asChild><Link to="/support/createTicket">please tell us</Link></RadixLink>
                .
              </Text>
            </section>
          </Flex>
        </Flex>
      </Container>
    </>
  );
}

import {
  Button,
  Card,
  Flex,
  Heading,
  Link as RadixLink,
  Text,
} from '@radix-ui/themes';
import { TbArrowRight, TbUserCircle } from 'react-icons/tb';
import { Link } from 'react-router';
import PageTitle from 'components/PageTitle';

export default function Landing() {
  return (
    <Flex className="absolute inset-0 overflow-hidden bg-dots-1" align="center" justify="center" direction="column" gap="3" p="3">
      <PageTitle page="Home" />
      <Heading as="h1" size="8">Welcome to President&apos;s Cup</Heading>
      <Card size="3" className="max-w-172">
        <Flex direction="row" gap="8">
          <Flex direction="column" gap="2" flexGrow="1" flexBasis="0">
            <Text color="gray">
              To register and participate, you must log in. You may also view event details and standings without logging in.
            </Text>
            <Text color="gray">
              See
              {' '}
              <RadixLink href="https://presidentscup.cisa.gov">presidentscup.cisa.gov</RadixLink>
              {' '}
              for more information about the President&apos;s Cup Cybersecurity Competition.
            </Text>
          </Flex>
          <Flex direction="column" gap="2" flexGrow="1" flexBasis="0">
            <Button asChild size="4">
              <Link to="/login">
                Log In
                <TbUserCircle />
              </Link>
            </Button>
            <Button variant="soft" size="3" asChild>
              <Link to="/events">
                View Events
                <TbArrowRight />
              </Link>
            </Button>
          </Flex>
        </Flex>
      </Card>
    </Flex>
  );
}

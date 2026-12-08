import {
  Box,
  Container,
  Flex,
  Heading,
} from '@radix-ui/themes';
import { InfoCallout } from 'components/Callouts';
import PageTitle from 'components/PageTitle';

/**
 * Global application configuration forms for admins.
 */
export default function AdminSettings() {
  return (
    <Container size="4">
      <PageTitle page="Admin Settings" />
      <Flex direction="column" gap="4">
        <Box>
          <Heading>Section</Heading>
          <InfoCallout>
            Config form.
          </InfoCallout>
        </Box>
        <Box>
          <Heading>Section</Heading>
          <InfoCallout>
            Config form.
          </InfoCallout>
        </Box>
        <Box>
          <Heading>Section</Heading>
          <InfoCallout>
            Config form.
          </InfoCallout>
        </Box>
      </Flex>
    </Container>
  );
}

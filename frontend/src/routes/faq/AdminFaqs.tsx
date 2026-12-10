import { Heading, Link as RadixLink, Text } from '@radix-ui/themes';
import { Link } from 'react-router';
import Accordion from 'components/Accordion';
import NewTabIndicator from 'components/NewTabIndicator';
import { useAuth } from '@/hooks/users';
import { useGlobalPermission } from '@/hooks/permissions';

export default function AdminFaqs() {
  const { isUnauthenticated } = useAuth();
  const { granted } = useGlobalPermission('CAN_ACCESS_ADMIN_PANEL');

  if (isUnauthenticated || !granted) {
    return null;
  }

  return (
    <>
      <Heading as="h2">Admin FAQs</Heading>
      <Accordion.Root
        type="multiple"
      >
        <Accordion.Item value="a0">
          <Accordion.Header>
            <Accordion.Trigger>
              Restart vs Recycle
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>
            <Text as="p">
              On the
              {' '}
              <RadixLink asChild><Link to="/admin/deployments">Admin Deployments page</Link></RadixLink>
              , select a challenge. In the detail pane, you can modify the environment by either recycling the container or restarting it.
            </Text>
            <Text as="p">
              Restarting the container will simply stop and start the existing container. All saved data will be preserved, but unsaved work may be lost.
              This process will make the container unavailable for a short period of time.
            </Text>
            <Text as="p">
              Recycling the container will stop and delete the container and start a new one with the same configuration. All data will be lost.
            </Text>
          </Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="a1">
          <Accordion.Header>
            <Accordion.Trigger>
              Updating User Information
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>
            <Text as="p">
              Do not update user email addresses. Direct them to change it in the
              {' '}
              <RadixLink href="https://access.cisa.gov/" target="_blank" rel="noopener noreferrer">
                CISA Access Portal
                <NewTabIndicator />
              </RadixLink>
              . This prevents a desync between the Okta server and our login logic.
              If a user has an expo account, you can update it in the admin panel.
            </Text>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </>
  );
}

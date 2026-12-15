import { useCurrentUser } from '@/hooks/users';
import {
  Container,
  Flex,
  Heading,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import HeaderContainer from 'components/HeaderContainer';
import PageTitle from 'components/PageTitle';
import EmailPreferences from './EmailPreferences';
import NotificationPreferences from './NotificationPreferences';
import SponsorInfo from './SponsorInfo';
import UserStats from './UserStats';
import WorkspaceRestartModal from './WorkspaceRestartModal';

export default function Profile() {
  const { data : currentUser } = useCurrentUser();

  return (
    <>
      <PageTitle page="Profile" />

      <HeaderContainer>
        <Skeleton loading={!currentUser}>
          <Heading
            as="h1"
            size="8"
            className="w-fit"
            aria-label={currentUser ? `Profile for ${currentUser.name}` : undefined}
          >
            {currentUser?.name || 'Loading'}
          </Heading>
        </Skeleton>
        <Skeleton loading={!currentUser}>
          <Text color="gray">{currentUser?.email || 'loading@loading.com'}</Text>
        </Skeleton>
        <SponsorInfo />
      </HeaderContainer>

      <Container size="2" my="8">
        <Flex direction="column" gap="8">
          <UserStats />
          <EmailPreferences />
          <NotificationPreferences />
          <WorkspaceRestartModal />
        </Flex>
      </Container>
    </>
  );
}

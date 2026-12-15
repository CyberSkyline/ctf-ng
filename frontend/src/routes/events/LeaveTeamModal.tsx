import { COLOR_NEGATIVE } from '@/constants';
import { leaveMyTeam, useMyTeamMembers } from '@/hooks/events';
import { useCurrentUser } from '@/hooks/users';
import type { Event } from '@/types';
import { Button, Flex, Text } from '@radix-ui/themes';
import { ErrorCallout } from 'components/Callouts';
import Modal from 'components/Modal';
import { useId } from 'react';
import { TbDoorExit } from 'react-icons/tb';
import { useNavigate } from 'react-router';

export default function LeaveTeamModal({ event }: { event: Event }) {
  const navigate = useNavigate();
  const reasonId = useId();
  const { data : members } = useMyTeamMembers(event.id);
  const { data : currentUser } = useCurrentUser();
  const isIndividual = event.max_team_size === 1;
  const transferCaptain = !!members && !!currentUser && members.length > 1 && members.find((member) => member.user_id === currentUser.id)?.role === 'captain';

  const leaveTeam = () => leaveMyTeam(event.id).then(() => {
    navigate('/events');
  });

  const modal = (
    <Modal
      title={isIndividual ? 'Unregister from Event' : 'Leave Team'}
      description={`Are you sure you want to ${isIndividual ? 'unregister' : 'leave this team'}?
        You will no longer have access to participate in this event unless you register again.`}
      trigger={(
        <Button
          variant="ghost"
          color={COLOR_NEGATIVE}
          disabled={!members || transferCaptain}
          aria-describedby={transferCaptain ? reasonId : undefined}
        >
          <TbDoorExit aria-hidden />
          {isIndividual ? 'Unregister' : 'Leave Team'}
        </Button>
      )}
      onSubmit={leaveTeam}
      submitVerb={isIndividual ? 'Unregister' : 'Leave Team'}
      submitColor={COLOR_NEGATIVE}
      submitDisabled={transferCaptain}
    >
      {transferCaptain && (
        <ErrorCallout>
          You must assign a new captain prior to leaving the team.
        </ErrorCallout>
      )}
    </Modal>
  );

  if (!transferCaptain) return modal;

  // The reason was in a tooltip on the disabled button, which can't be focused or hovered, so nobody could read
  // it (WCAG 1.3.1, 2.1.1). Show it as text instead.
  return (
    <Flex direction="column" gap="1" align="start">
      {modal}
      <Text id={reasonId} size="1" color="gray">You must assign a new captain before leaving the team.</Text>
    </Flex>
  );
}

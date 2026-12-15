import { COLOR_HINT } from '@/constants';
import { redeemHint, useChallenge } from '@/hooks/challenge';
import type { Hint } from '@/types';
import {
  Button,
  Flex,
  Popover,
  Table,
  Text,
} from '@radix-ui/themes';
import { ErrorCallout, WarningCallout } from 'components/Callouts';
import Modal from 'components/Modal';
import RequireEventPermission from 'components/RequireEventPermission';
import { useEffect, useRef, useState } from 'react';
import { TbBulb, TbLockOpen } from 'react-icons/tb';

function HintRow({ hint, eventId }: {hint: Hint, eventId: number}) {
  const [ loading, setLoading ] = useState(false);
  const [ error, setError ] = useState<Error | undefined>();
  // The redeem went through but the refresh didn't bring the hint's text.
  const [ notLoaded, setNotLoaded ] = useState(false);
  const redeemed = useRef(false);
  const bodyRef = useRef<HTMLSpanElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // Confirm is disabled while loading, which drops focus to the page, and the next Tab would then close the
  // popover along with its message. Once a redeem ends with a message, put focus back on Confirm (WCAG 2.4.3).
  useEffect(() => {
    if (!loading && (error || notLoaded)) confirmRef.current?.focus();
  }, [ loading, error, notLoaded ]);

  // The Redeem button unmounts once the hint is revealed, which would drop focus to the page; move it to the
  // hint text instead (WCAG 2.4.3). Only after a redeem from here, not for hints that were already revealed.
  useEffect(() => {
    if (hint.body && redeemed.current) {
      redeemed.current = false;
      // After the popover's own close handling, which tries to return focus to its (removed) trigger.
      requestAnimationFrame(() => bodyRef.current?.focus());
    }
  }, [ hint.body ]);

  const handleRedeem = async () => {
    setLoading(true);
    setError(undefined);
    setNotLoaded(false);
    redeemed.current = true;
    return redeemHint(eventId, hint.challenge_id, hint.id)
      .then((refreshed) => {
        // If the refresh didn't bring the hint text, say so, and stop waiting for it: a later revalidation
        // revealing it must not pull focus away from wherever the user has moved on to.
        if (!refreshed?.hints.find((h) => h.id === hint.id)?.body) {
          redeemed.current = false;
          setNotLoaded(true);
        }
      })
      .catch((err: Error) => {
        // Errors were swallowed, so a failed redeem looked like nothing happened (WCAG 3.3.1).
        redeemed.current = false;
        setError(err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <Table.Row key={hint.id}>
      <Table.Cell>{hint.preview}</Table.Cell>
      <Table.Cell>
        {hint.deduction}
      </Table.Cell>
      <Table.Cell align="right">
        {hint.body
          ? <Text ref={bodyRef} tabIndex={-1}>{hint.body}</Text>
          : (
            <RequireEventPermission
              eventId={eventId}
              permission="CAN_PLAY_CHALLENGES"
              permissionDeniedPlaceholder={(
                <Button variant="ghost" disabled type="button">
                  <TbLockOpen />
                  Redeem
                </Button>
              )}
            >
              {/* Clear a redeem's message on close, so reopening starts fresh. */}
              <Popover.Root
                onOpenChange={(open) => {
                  if (!open) {
                    setError(undefined);
                    setNotLoaded(false);
                  }
                }}
              >
                <Popover.Trigger>
                  <Button variant="ghost" color={COLOR_HINT} type="button">
                    <TbLockOpen />
                    Redeem
                  </Button>
                </Popover.Trigger>
                <Popover.Content width="360px">
                  <Text>
                    Are you sure you want to redeem
                    {' '}
                    {hint.preview}
                    ?
                  </Text>
                  <br />
                  <Text color="gray" size="2">
                    This will deduct
                    {' '}
                    {hint.deduction}
                    {' '}
                    points from your score.
                  </Text>

                  {error && <ErrorCallout className="mt-2" announce>{error.message}</ErrorCallout>}
                  {notLoaded && (
                    <WarningCallout className="mt-2" announce>
                      The hint was redeemed, but it couldn&apos;t be loaded. Reload the page to see it.
                    </WarningCallout>
                  )}

                  <Flex direction="row" gap="2" mt="2" className="*:!grow">
                    <Popover.Close>
                      <Button variant="soft" color="gray">
                        Cancel
                      </Button>
                    </Popover.Close>
                    <Button ref={confirmRef} variant="soft" color={COLOR_HINT} onClick={handleRedeem} loading={loading}>
                      Confirm
                    </Button>
                  </Flex>
                </Popover.Content>
              </Popover.Root>
            </RequireEventPermission>
          )}
      </Table.Cell>
    </Table.Row>
  );
}

export default function HintsModal({
  eventId, challengeId,
}: {
    eventId: number;
    challengeId: number;
}) {
  const { data, error } = useChallenge(eventId, challengeId);

  return (
    <Modal
      title="Hints"
      description="Hints can be redeemed in exchange for a deduction from your score."
      trigger={(
        <Button variant="ghost" color={COLOR_HINT} className="!m-0">
          <TbBulb />
          Hints
        </Button>
      )}
    >
      {error && (
        <ErrorCallout>
          {error.message}
        </ErrorCallout>
      )}

      {data && (
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeaderCell>Hint Preview</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell>Deduction</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell><span className="sr-only">Hint</span></Table.ColumnHeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {data?.hints.map((hint) => (
              <HintRow key={hint.id} hint={hint} eventId={eventId} />
            ))}
          </Table.Body>
        </Table.Root>
      )}
    </Modal>
  );
}

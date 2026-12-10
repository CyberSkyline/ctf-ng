import { addNewTicketMessage, resolveMyTicket, useMyTicketMessages } from '@/hooks/support';
import { useCurrentUser } from '@/hooks/users';
import type { TicketAttachment } from '@/types';
import {
  Box,
  Button,
  Card,
  Container,
  DataList,
  Flex,
  Grid,
  Heading,
  Separator,
  Text,
} from '@radix-ui/themes';
import { ErrorCallout } from 'components/Callouts';
import PageTitle from 'components/PageTitle';
import RichTextEditor from 'components/RichTextEditor';
import { StatusBadge } from 'components/StatusBadge';
import SupportAttachmentUpload from 'components/SupportAttachmentUpload';
import TicketMessagesCard from 'components/TicketMessagesCard';
import { isNil, isUndefined, map } from 'lodash';
import { useState } from 'react';
import { TbArrowLeft } from 'react-icons/tb';
import { Link, useParams } from 'react-router';

export default function Detail() {
  const { idTicket } = useParams();
  const { data, error : errorMessages, isLoading } = useMyTicketMessages(Number(idTicket));
  const { data : currentUser, error : errorUser, isLoading : isLoadingUser } = useCurrentUser();
  const [ version, setVersion ] = useState<number>(0); // To reinit the RichTextEditor
  const [ newText, setNewText ] = useState<string>('');
  const [ replyError, setReplyError ] = useState<string | null>(null);
  const [ resolveError, setResolveError ] = useState<boolean>(false);
  const [ resolveLoading, setResolveLoading ] = useState<boolean>(false);
  const [ replyLoading, setReplyLoading ] = useState<boolean>(false);

  const pageTitle = <PageTitle page="Support Ticket Detail" />;

  if (isLoading || isLoadingUser) { return pageTitle; }

  if (isNil(currentUser) || errorUser) {
    return (
      <>
        {pageTitle}
        <ErrorCallout>
          {isUndefined(errorUser)
            ? 'User could not be found'
            : errorUser.message}
        </ErrorCallout>
      </>
    );
  }

  if (isNil(data) || errorMessages) {
    return (
      <>
        {pageTitle}
        <ErrorCallout>
          {isUndefined(errorMessages)
            ? 'The data for this ticket could not be found'
            : errorMessages.message}
        </ErrorCallout>
      </>
    );
  }

  const { messages, ticket, attachments } = data;

  const {
    subject,
    status,
    event_name : eventName,
    team_name : teamName,
    challenge_name : challengeName,
  } = ticket;

  const resolveTicket = () => {
    setResolveLoading(true);
    setResolveError(false);

    resolveMyTicket(ticket.id)
      .catch((err) => setResolveError(err.message))
      .finally(() => setResolveLoading(false));
  };

  const sendNewMessage = async () => {
    setReplyError(null);
    setReplyLoading(true);

    // add a new message to the ticket
    // Clear the editor only once the message is saved, so a failed send keeps the user's text (WCAG 3.3.1).
    addNewTicketMessage(ticket.id, newText)
      .then(() => {
        setNewText('');
        setVersion((prev) => prev + 1); // This forces reMount of RichTextEditor
      })
      .catch((err) => setReplyError(err.message))
      .finally(() => setReplyLoading(false));
  };

  return (
    <Container size="4">
      {pageTitle}
      {/* Side by side only from 768px; below that the sidebar was squeezed to about 90px at 320px (WCAG 1.4.10).
          Radix sm and Tailwind md are both 768px (Tailwind sm is 640px), so the widths switch with the direction. */}
      <Flex direction={{ initial : 'column', sm : 'row' }} gap="4">
        <Flex gap="3" direction="column" className="w-full md:w-5/7 min-w-0">
          <Box maxWidth="200px">
            <Button variant="ghost" asChild>
              <Link to="/support">
                <TbArrowLeft aria-hidden />
                Support
              </Link>
            </Button>
          </Box>
          <Heading as="h1" size="7">Ticket Detail</Heading>
          <Flex gap="2">
            <Text size="3" weight="bold">Subject:</Text>
            <Text>{subject}</Text>
          </Flex>
          <Box maxWidth="200px">
            <Button
              onClick={() => resolveTicket()}
              loading={resolveLoading}
              disabled={resolveLoading || status === 'closed'}
            >
              Mark Ticket as Resolved
            </Button>
            {resolveError && (
              <ErrorCallout announce>
                {resolveError}
              </ErrorCallout>
            )}
          </Box>
          <TicketMessagesCard
            messages={messages}
            currentUserId={currentUser.id}
          />
          <Flex gap="2" direction="column">
            <RichTextEditor
              initialValue={newText}
              onChange={setNewText}
              version={version}
              aria-label="Reply"
            />
            <Button
              onClick={sendNewMessage}
              loading={replyLoading}
              disabled={replyLoading || status === 'closed'}
            >
              Reply
            </Button>
            {replyError && (
              <ErrorCallout announce>
                {replyError}
              </ErrorCallout>
            )}
          </Flex>
        </Flex>

        <Card size="3" className="w-full md:w-2/7 h-fit">
          <Flex direction="column" gap="4">
            <DataList.Root orientation="vertical">
              <DataList.Item>
                <DataList.Label>Event</DataList.Label>
                <DataList.Value>{isNil(eventName) ? 'N/A' : eventName}</DataList.Value>
              </DataList.Item>
              <DataList.Item>
                <DataList.Label>Team</DataList.Label>
                <DataList.Value>{isNil(teamName) ? 'N/A' : teamName}</DataList.Value>
              </DataList.Item>
              <DataList.Item>
                <DataList.Label>Challenge</DataList.Label>
                <DataList.Value>{isNil(challengeName) ? 'N/A' : challengeName}</DataList.Value>
              </DataList.Item>
              <DataList.Item>
                <DataList.Label>Status</DataList.Label>
                <DataList.Value><StatusBadge status={status} /></DataList.Value>
              </DataList.Item>
            </DataList.Root>
            <Flex direction="column" gap="2">
              <Heading as="h2" size="2" weight="regular" color="gray">Attachments</Heading>
              <Separator size="4" />
              <SupportAttachmentUpload
                fileUploadPath={`/support/me/tickets/${idTicket}/upload`}
                ticketMutationUrl={`/support/me/tickets/${idTicket}`}
              />
              <Grid columns="2" gap="1">
                {map(attachments, (attachment : TicketAttachment) => (
                  <img key={attachment.id} src={attachment.download_url} alt={attachment.filename} />
                ))}
              </Grid>
            </Flex>
          </Flex>
        </Card>
      </Flex>
    </Container>
  );
}

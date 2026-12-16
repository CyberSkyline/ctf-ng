import { useMyChallenges } from '@/hooks/challenge';
import { useMyEvents } from '@/hooks/events';
import { createTicket } from '@/hooks/support';
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  TextField,
} from '@radix-ui/themes';
import { ErrorCallout } from 'components/Callouts';
import FormField from 'components/FormField';
import RequireEventPermission from 'components/RequireEventPermission';
import RichTextEditor from 'components/RichTextEditor';
import SelectDropdown from 'components/SelectDropdown';
import { isUndefined, map } from 'lodash';
import { useState } from 'react';
import {
  Controller,
  useForm,
  type Control,
  type FieldError,
} from 'react-hook-form';
import { TbArrowLeft } from 'react-icons/tb';
import { Link, useNavigate, useSearchParams } from 'react-router';
import PageTitle from 'components/PageTitle';

type CreateInputs = {
  subject: string,
  text: string,
  event_id?: string,
  challenge_id?: string,
}

// Pre-filled tickets, picked with ?request=<key>. Only these fixed texts can be filled in from the URL.
// event_id 'None' marks a request about the account, not an event, so there's no dropdown to work through first.
const TICKET_PRESETS: Record<string, { subject: string, text: string, event_id?: string }> = {
  'keyboard-terminal' : {
    subject : 'Keyboard terminal request',
    text : 'Please turn on the keyboard terminal for my account, so my workspace opens as a text terminal instead of the graphical desktop.',
    event_id : 'None',
  },
};

function ChallengesDropdown({ control, error, eventId }: {control: Control<CreateInputs>, error?: FieldError, eventId: number}) {
  const { data : challenges, error : challengeError } = useMyChallenges(eventId);
  const challengeOptions: {value: string, name: string}[] = map(
    challenges,
    (chall) => ({ value : chall.challenge_id.toString(), name : chall.challenge_name }),
  );

  if (!isUndefined(challengeError)) {
    return <ErrorCallout>{challengeError?.message}</ErrorCallout>;
  }
  return (
    <SelectDropdown
      control={control}
      rules={{
        validate : (value) => value !== '' || 'Please select a challenge or None',
      }}
      error={error}
      name="challenge_id"
      label="Challenge"
      options={challengeOptions}
      noneOption
    />
  );
}

export default function CreateTicket() {
  const navigate = useNavigate();
  const [ searchParams ] = useSearchParams();
  const preset = TICKET_PRESETS[searchParams.get('request') ?? ''];

  const {
    control,
    register,
    handleSubmit,
    formState : { errors },
    watch,
  } = useForm<CreateInputs>({
    defaultValues : {
      subject : preset?.subject,
      text : preset?.text,
      event_id : preset?.event_id ?? '',
      challenge_id : '',
    },
  });

  const watchedEvent: string | undefined = watch('event_id');

  const [ error, setError ] = useState<string | null>(null);
  const [ loading, setLoading ] = useState<boolean>(false);

  const { data : events, error : eventsError } = useMyEvents();
  const eventOptions: {value: string, name: string}[] = map(events, ({ id, name }) => ({ value : id.toString(), name }));

  if (!isUndefined(eventsError)) {
    return (
      <>
        <PageTitle page="Create Support Ticket" />
        <ErrorCallout>{eventsError?.message}</ErrorCallout>
      </>
    );
  }

  const create = async (data: CreateInputs) => {
    setLoading(true);
    // Clear the previous error so a repeated failure remounts the alert and is announced again.
    setError(null);

    createTicket({
      subject : data.subject,
      text : data.text,
      event_id : Number(data.event_id) || undefined,
      challenge_id : Number(data.challenge_id) || undefined,
    }).then((ticketId) => {
      navigate(`/support/${ticketId}`);
    }).catch((err) => {
      setError(err.message);
    }).finally(() => {
      setLoading(false);
    });
  };

  return (
    <Container size="4">
      <PageTitle page="Create Support Ticket" />
      <Flex gap="3" direction="column">
        <Box maxWidth="200px">
          <Button variant="ghost" asChild>
            <Link to="/support">
              <TbArrowLeft aria-hidden />
              Support
            </Link>
          </Button>
        </Box>
        <Heading as="h1" size="7">Create a New Support Ticket</Heading>
        <span>You can upload supporting images/screenshots after creating your initial support ticket.</span>

        <form
          onSubmit={handleSubmit(create)}
        >
          <Flex direction="column" gap="2">
            <FormField label="Subject" error={errors?.subject}>
              {(injected) => (
                <TextField.Root
                  placeholder="Subject"
                  {...register('subject', { required : 'Subject is required' })}
                  {...injected}
                />
              )}
            </FormField>
            <FormField label="Message" error={errors?.text}>
              {(injected, { labelId }) => (
                <Controller
                  name="text"
                  control={control}
                  rules={{ required : 'Message is required' }}
                  render={({ field }) => (
                    <RichTextEditor
                      initialValue={field.value}
                      onChange={field.onChange}
                      id={injected.id}
                      aria-labelledby={labelId}
                      aria-describedby={injected['aria-describedby']}
                      aria-invalid={injected['aria-invalid']}
                    />
                  )}
                />
              )}
            </FormField>

            <SelectDropdown
              control={control}
              rules={{
                validate : (value) => value !== '' || 'Please select an event or None',
              }}
              error={errors?.event_id}
              name="event_id"
              label="Event"
              options={eventOptions}
              noneOption
            />

            {watchedEvent !== 'None'
              && (
                <RequireEventPermission
                  eventId={Number(watchedEvent)}
                  permission="CAN_VIEW_CHALLENGES"
                  permissionDeniedPlaceholder={null}
                >
                  <ChallengesDropdown
                    control={control}
                    error={errors?.challenge_id}
                    eventId={Number(watchedEvent)}
                  />
                </RequireEventPermission>
              )}

            {error && <ErrorCallout announce>{error}</ErrorCallout>}

            <Button
              type="submit"
              loading={loading}
              disabled={loading}
            >
              Submit Ticket
            </Button>
          </Flex>
        </form>

      </Flex>
    </Container>
  );
}

import { Link as RadixLink, Text } from '@radix-ui/themes';

/** Opens the support ticket form pre-filled with a keyboard terminal request (see CreateTicket's presets). */
export const KEYBOARD_TERMINAL_REQUEST_PATH = '/support/createTicket?request=keyboard-terminal';

export const ACCOMMODATION_EMAILS = [
  'PresidentsCup@cisa.dhs.gov',
  'CISA.PACT_Compliance@cisa.dhs.gov',
] as const;

/** Shown wherever the keyboard terminal request is offered: an admin may not switch it on before a timed event starts. */
export const TIMED_EVENT_WARNING = 'Ask before you start a timed event. The timer can\'t be paused while you wait.';

/**
 * The official wording for accommodations other than the keyboard terminal
 */
export function OtherAccommodations() {
  const [ first, second ] = ACCOMMODATION_EMAILS;

  return (
    <Text as="p">
      If you require a reasonable modification to fully participate in President&apos;s Cup events, please email both
      {' '}
      <RadixLink href={`mailto:${first}`}>{first}</RadixLink>
      {' '}
      and
      {' '}
      <RadixLink href={`mailto:${second}`}>{second}</RadixLink>
      {' '}
      as soon as possible with your request.
    </Text>
  );
}

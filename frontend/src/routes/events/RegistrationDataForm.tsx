import { PC_YEAR } from '@/constants';
import { useTeamNameFromCode } from '@/hooks/events';
import {
  Box,
  Checkbox,
  Flex,
  SegmentedControl,
  Text,
  TextField,
} from '@radix-ui/themes';
import { ErrorCallout, InfoCallout, WarningCallout } from 'components/Callouts';
import FormField from 'components/FormField';
import { announce } from 'components/LiveAnnouncer';
import RadixMarkdown from 'components/RadixMarkdown';
import { useEffect, useState } from 'react';
import { Controller, type UseFormReturn, useWatch } from 'react-hook-form';
import { TbArrowRight, TbPlus } from 'react-icons/tb';
import { useParams } from 'react-router';

export default function RegistrationDataForm({
  rhf,
  isTeamGame,
  joinWithCode,
  eventId,
}: {
  rhf: UseFormReturn<{ leaderboardName: string; joinCode: string; termsConditions: boolean, selectedOption: string }>,
  isTeamGame: boolean,
  joinWithCode: boolean,
  eventId: number,
}) {
  const {
    register, control, formState : { errors }, setValue,
  } = rhf;
  const { inviteCode } = useParams();

  const selectedOption = useWatch({ control, name : 'selectedOption' });

  const inviteCodeWatched = useWatch({ control, name : 'joinCode' });
  const [ debouncedCode, setDebouncedCode ] = useState<string | undefined>();

  const { data, error } = useTeamNameFromCode(eventId, debouncedCode);

  useEffect(() => {
    if (inviteCode) {
      setValue('joinCode', inviteCode);
      setDebouncedCode(inviteCode);
    }
  }, [ inviteCode, setValue ]);

  useEffect(() => {
    if (!inviteCodeWatched) {
      setDebouncedCode(undefined);
      return;
    }

    const timeout = setTimeout(() => {
      const joinCode = inviteCodeWatched.indexOf('/') > -1 ? inviteCodeWatched.substring(inviteCodeWatched.lastIndexOf('/') + 1) : inviteCodeWatched;
      setDebouncedCode(joinCode);
    }, 500);

    // eslint-disable-next-line consistent-return
    return () => clearTimeout(timeout);
  }, [ inviteCodeWatched ]);

  // The team name appears below the field as the code is looked up, but silently (WCAG 4.1.3). Lookup failures
  // are already announced by their ErrorCallout.
  const teamName = data?.name;
  useEffect(() => {
    if (teamName) announce(`Team: ${teamName}`);
  }, [ teamName ]);

  function getDescription() {
    return isTeamGame ? 'Please do not use your real name or user name for your team name.'
      : 'Please do not use your real name for your leaderboard name.';
  }

  return (
    <>
      {isTeamGame && (
        <Controller
          control={control}
          name="selectedOption"
          render={({ field }) => (
            <FormField label="Team registration" labelAs="span">
              {(_injected, { labelId }) => (
                <SegmentedControl.Root
                  value={field.value}
                  onValueChange={(val) => field.onChange(val as 'create-team' | 'join-team')}
                  className="!h-16"
                  aria-labelledby={labelId}
                >
                  <SegmentedControl.Item value="create-team">
                    <TbPlus className="text-2xl mx-auto" aria-hidden />
                    Create New Team
                  </SegmentedControl.Item>
                  <SegmentedControl.Item value="join-team">
                    <TbArrowRight className="text-2xl mx-auto" aria-hidden />
                    Join Existing Team
                  </SegmentedControl.Item>
                </SegmentedControl.Root>
              )}
            </FormField>
          )}
        />
      )}

      {selectedOption === 'create-team' && (
        <>
          <WarningCallout announce>{getDescription()}</WarningCallout>
          <FormField label={isTeamGame ? 'Team Name' : 'Leaderboard Name'} error={errors?.leaderboardName}>
            {(injected) => (
              <TextField.Root
                placeholder={isTeamGame ? 'Enter your team name' : 'Enter your leaderboard name'}
                {...register('leaderboardName', {
                  required : {
                    value : true, message : 'This field is required',
                  },
                  maxLength : {
                    value : 100, message : 'Name must be at most 100 characters',
                  },
                })}
                {...injected}
              />
            )}
          </FormField>
        </>
      )}

      {(selectedOption === 'join-team') && (
        <>
          {!joinWithCode && (
            <InfoCallout announce>
              Open an invite link provided by your team captain or enter the invite code below to join the team.
            </InfoCallout>
          )}
          {error
            && <ErrorCallout announce>{error.message}</ErrorCallout>}
          <FormField label="Invite Code" error={errors?.joinCode}>
            {(injected) => (
              <TextField.Root
                readOnly={joinWithCode}
                {...register('joinCode', {
                  required : {
                    value : true, message : 'An invite code is required to join an existing team',
                  },
                })}
                {...injected}
              />
            )}
          </FormField>
          {data && (
          <p>
            <b>Team: </b>
            {data.name}
          </p>
          )}
        </>
      )}

      <Box className="text-sm">
        <RadixMarkdown>
          {`I acknowledge that I have read and understand the
          [eligibility criteria](https://presidentscup.cisa.gov/pc${PC_YEAR}/#eligibility)
          and [contest rules](https://presidentscup.cisa.gov/pc${PC_YEAR}/#rules)
          for CISA's President's Cup Cybersecurity Competition. I agree to (1) comply with these criteria and rules and
          (2) accept all decisions made by CISA and the contest administrators regarding the competition.
          I will lodge all complaints or concerns I may have regarding the competition through my employer agency, which may submit them to CISA on my behalf.`}
        </RadixMarkdown>
      </Box>

      <FormField label={null} error={errors?.termsConditions}>
        {(injected) => (
          <Controller
            control={control}
            name="termsConditions"
            rules={{
              required : {
                value : true, message : 'You must accept the terms and conditions to register',
              },
            }}
            defaultValue={false}
            render={({ field }) => (
              <Text as="label" size="2">
                <Flex gap="2">
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked)}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    {...injected}
                  />
                  I agree to the Terms and Conditions
                </Flex>
              </Text>
            )}
          />
        )}
      </FormField>
    </>
  );
}

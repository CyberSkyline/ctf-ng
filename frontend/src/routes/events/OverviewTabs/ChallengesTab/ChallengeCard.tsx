import { COLOR_POSITIVE, COLOR_WARNING, type AccentColor } from '@/constants';
import type { Challenge, MeChallenge } from '@/types';
import { prettyPrintTag, tagComparator } from '@/util';
import {
  Badge,
  Box,
  Card,
  Flex,
  Heading,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import ChallengeIcon from 'components/ChallengeIcon';
import { memo, useMemo } from 'react';
import * as tb from 'react-icons/tb';
import { TbCircleCheckFilled, TbPercentage0 } from 'react-icons/tb';
import { Link } from 'react-router';

function getPercentageIcon(progress: number) {
  let percentage: number;
  if (progress <= 0) {
    percentage = 0;
  } else if (Math.abs(progress - 0.25) < 0.02) {
    percentage = 25;
  } else if (Math.abs(progress - 0.33) < 0.02) {
    percentage = 33;
  } else if (Math.abs(progress - 0.66) < 0.02) {
    percentage = 66;
  } else if (Math.abs(progress - 0.75) < 0.02) {
    percentage = 75;
  } else if (progress >= 1) {
    percentage = 100;
  } else {
    // don't allow rounding to an empty or full circle - clamp between 10 and 90
    percentage = Math.min(90, Math.max(10, Math.round(progress * 10) * 10));
  }

  const iconName = `TbPercentage${percentage}`;
  const Icon = tb[iconName as keyof typeof tb] || TbPercentage0;
  return <Icon aria-hidden />;
}

function ChallengeCard({
  challenge,
  progress,
}: {
  challenge: Challenge,
  progress: MeChallenge | undefined,
}) {
  const complete = progress && progress.num_questions_solved === progress.num_questions_available;
  const inProgress = progress && progress.num_attempts_made > 0 && !complete;

  const sortedTags = useMemo(
    () => [ ...challenge.tags ].sort(tagComparator),
    [ challenge.tags ],
  );

  let color: AccentColor | undefined;

  if (complete) {
    color = COLOR_POSITIVE;
  } else if (inProgress) {
    color = COLOR_WARNING;
  }

  return (
    <Card asChild>
      <Link to={`./challenge/${challenge.id}`}>
        <Flex direction="column" gap="3" justify="between" className="h-full">
          <Box>
            <Flex direction="row" align="center" gap="1">
              <Text size="4" color={color}>
                <ChallengeIcon icon={challenge?.icon} />
              </Text>
              <Heading as="h2" size="4" color={color}>{challenge.name}</Heading>
              <Box flexGrow="1" />
              {/* Status is otherwise shown only by the icon and title colour (WCAG 1.1.1, 1.4.1). */}
              {complete && (
                <Text size="2" color={color}>
                  <TbCircleCheckFilled aria-hidden />
                  <span className="sr-only">Completed</span>
                </Text>
              )}
              {inProgress && (
                <Text size="2" color={color}>
                  {getPercentageIcon(progress.num_questions_solved / progress.num_questions_available)}
                  <span className="sr-only">
                    {`In progress, ${progress.num_questions_solved} of ${progress.num_questions_available} questions solved`}
                  </span>
                </Text>
              )}
              <Skeleton loading={!progress}>
                <Text size="2" color={color}>
                  <span aria-hidden>
                    {progress?.total_points_scored ?? '000'}
                    /
                    {progress?.total_points_available ?? '000'}
                  </span>
                  {progress && (
                    <span className="sr-only">
                      {`${progress.total_points_scored} of ${progress.total_points_available} points`}
                    </span>
                  )}
                </Text>
              </Skeleton>
            </Flex>
            <Text color="gray">{challenge.summary}</Text>
          </Box>
          {sortedTags.length > 0 && (
            <Flex direction="row" gap="1" wrap="wrap">
              {sortedTags.map((tag) => (
                <Badge
                  key={tag}
                  size="1"
                  radius="full"
                  color="gray"
                >
                  {prettyPrintTag(tag)}
                </Badge>
              ))}
            </Flex>
          )}
        </Flex>
      </Link>
    </Card>
  );
}

// use memo here to skip re-rendering cards if data is unchanged, keeps the challenge list snappy when searching/filtering
export default memo(ChallengeCard);

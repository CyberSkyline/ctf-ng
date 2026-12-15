import { COLOR_NEGATIVE } from '@/constants';
import { Text } from '@radix-ui/themes';

const plural = (n: number) => `${n} character${n === 1 ? '' : 's'}`;

/**
 * "N characters remaining" for a length-limited field (WCAG 1.3.1). Pass it as a FormField hint so it's
 * linked to the field as its description and read on focus; it isn't a live region, so typing stays quiet.
 */
export default function CharacterCounter({ value, limit }: { value: string | undefined, limit: number }) {
  const remaining = limit - (value?.length ?? 0);

  return (
    <Text size="2" color={remaining < 0 ? COLOR_NEGATIVE : 'gray'}>
      {remaining >= 0 ? `${plural(remaining)} remaining` : `${plural(-remaining)} over the limit`}
    </Text>
  );
}

import { ChallengeIcon as ChallengeIconConst } from '@/constants';
import type { IconType } from 'react-icons';
import * as tb from 'react-icons/tb';

export default function ChallengeIcon({ icon }: { icon: string | undefined }) {
  const Icon = icon ? (tb as Record<string, IconType>)[icon] : null;
  // Decorative: the challenge name always sits next to it.
  return Icon ? <Icon aria-hidden /> : <ChallengeIconConst aria-hidden />;
}

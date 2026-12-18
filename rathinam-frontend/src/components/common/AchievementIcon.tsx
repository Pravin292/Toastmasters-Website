import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Award, CalendarCheck, Coins, Crown, Flame, Footprints, Landmark, Medal, Trophy, UserCheck, UserCog } from 'lucide-react';

/** The achievement definitions name their icon in the database ("footsteps", "user-check"); this turns the name into a real icon. */
const ICONS: Record<string, LucideIcon> = {
  footsteps: Footprints,
  'calendar-check': CalendarCheck,
  'building-columns': Landmark,
  'award-star': Medal,
  'user-check': UserCheck,
  'users-gear': UserCog,
  'coin-gold': Coins,
  fire: Flame,
  'crown-gold': Crown,
  'trophy-champion': Trophy,
};

const TONE: Record<string, string> = {
  ATTENDANCE: 'sky',
  MEETING_ROLES: 'maroon',
  POINTS: 'yellow',
  RANKING: 'blue',
};

interface Props {
  name?: string | null;
  category?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export const AchievementIcon: React.FC<Props> = ({ name, category, size = 'md' }) => {
  const Icon = (name && ICONS[name]) || Award;
  const px = size === 'lg' ? 34 : size === 'sm' ? 18 : 24;
  return (
    <span className={`ach-icon ach-icon-${size} tone-${TONE[category ?? ''] ?? 'blue'}`} aria-hidden="true">
      <Icon size={px} strokeWidth={2.2} />
    </span>
  );
};

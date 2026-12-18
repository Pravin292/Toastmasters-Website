import React from 'react';
import { AlertTriangle, Check, CircleDashed, HelpCircle, Minus } from 'lucide-react';
import { LevelState } from '../../types';

export const STATE_LABEL: Record<LevelState, string> = {
  COMPLETED: 'Completed',
  IN_PROGRESS: 'In progress',
  NOT_STARTED: 'Not started',
  NOT_VERIFIED: 'Not verified',
  NEEDS_REVIEW: 'Needs review',
};

const ICON: Record<LevelState, React.ReactNode> = {
  COMPLETED: <Check size={16} aria-hidden="true" />,
  IN_PROGRESS: <CircleDashed size={16} aria-hidden="true" />,
  NOT_STARTED: <Minus size={16} aria-hidden="true" />,
  NOT_VERIFIED: <HelpCircle size={16} aria-hidden="true" />,
  NEEDS_REVIEW: <AlertTriangle size={16} aria-hidden="true" />,
};

/** One level's status as a small badge. Colour is never the only signal: each state has its own icon and label. */
export const LevelPill: React.FC<{ state: LevelState; level?: number; showLabel?: boolean }> = ({ state, level, showLabel }) => (
  <span className={`level-pill is-${state.toLowerCase().replace('_', '-')}`} title={`${level ? `Level ${level}: ` : ''}${STATE_LABEL[state]}`}>
    {ICON[state]}
    <span className={showLabel ? '' : 'sr-only'}>{STATE_LABEL[state]}</span>
  </span>
);

import { motion, useReducedMotion } from 'motion/react';
import { DiagramIcon, streamlineIconCredit, type IconReference } from '../packages/infographics';
import { Arrow, Footer, Heading, Label, Reveal, SketchShape, useSketch } from '../packages/infographics/primitives';
import { themes } from '../packages/infographics/theme';
import type { GalleryStory } from './stories';

const events = [
  { x: 118, time: '09:00', label: 'Write batch A', icon: 'streamline-ultimate-color:notes-paper-text', step: 0 },
  { x: 356, time: '09:15', label: 'Take snapshot', icon: 'streamline-ultimate-color:database-1', step: 1 },
  { x: 594, time: '09:30', label: 'Write batch B', icon: 'streamline-ultimate-color:notes-paper-text', step: 2 },
  { x: 832, time: '09:45', label: 'Volume fails', icon: 'streamline-ultimate-color:alarm-bell-ring', step: 2 }
] satisfies readonly { x: number; time: string; label: string; icon: IconReference; step: number }[];

function SnapshotRecovery() {
  const { theme, stage, staticMode } = useSketch();
  const reduced = useReducedMotion();
  const range = { x: 356, y: 233, height: 24, fill: theme.redWash, 'aria-hidden': true } as const;
  const end = 832 - range.x;

  return (
    <>
      <Heading kicker="09 / Recovery timeline" title="What did the snapshot keep?"
        subtitle="Restoring one snapshot brings back the writes saved at that point in time." markerWidth={485} />
      {staticMode || reduced ? (
        (staticMode || stage >= 2) && <rect {...range} width={end} />
      ) : (
        <motion.rect {...range} data-snapshot-window="" initial={false}
          animate={{ width: stage >= 2 ? end : 0 }} transition={{ duration: 0.65, ease: 'easeOut' }} />
      )}
      <Arrow from={[63, 245]} to={[898, 245]} seed={1280} color={theme.muted} />
      {events.map(({ x, time, label, icon, step }) => (
        <Reveal key={time} step={step}>
          <circle cx={x} cy={194} r={31} fill={themes.paper.surface} aria-hidden="true" />
          <DiagramIcon icon={icon} x={x - 24} y={170} size={48} />
          <circle cx={x} cy={245} r={5} fill={theme.ink} aria-hidden="true" />
          <Label x={x} y={276} size={17} color={theme.muted} anchor="middle">{time}</Label>
          <Label x={x} y={305} hand size={27} weight={700} anchor="middle">{label}</Label>
        </Reveal>
      ))}
      <Reveal step={3}>
        <Arrow from={[356, 319]} to={[356, 370]} seed={1282} color={theme.green} />
        <SketchShape kind="path" d="M467 380 V454" seed={1284} stroke={theme.rule} />
        <circle cx={102} cy={405} r={33} fill={themes.paper.surface} aria-hidden="true" />
        <DiagramIcon icon="streamline-ultimate-color:database-1" x={77} y={380} size={50} />
        <Label x={153} y={404} hand size={31} weight={700} color={theme.green}>Batch A restored</Label>
        <Label x={153} y={432} size={20}>Present in the 09:15 snapshot.</Label>
        <Label x={514} y={404} hand size={31} weight={700} color={theme.red}>Batch B beyond the snapshot</Label>
        <Label x={514} y={432} size={20}>Written at 09:30, after the recovery point.</Label>
      </Reveal>
      <Footer>{streamlineIconCredit}</Footer>
    </>
  );
}

export const snapshotRecovery = {
  id: 'snapshot-recovery',
  number: '09',
  title: 'Snapshot recovery',
  kind: 'Animated timeline',
  height: 520,
  description: 'In this illustrative timeline, batch A is written at 09:00 and a snapshot captures it at 09:15. Batch B is written at 09:30, before a volume failure at 09:45. Restoring the 09:15 snapshot recovers batch A. Batch B was written after the snapshot and is absent from the restored volume.',
  steps: [
    'Batch A is written to the volume at 09:00.',
    'The 09:15 snapshot captures the volume with batch A in it.',
    'Batch B is written after the snapshot. The volume fails at 09:45.',
    'Restore the 09:15 snapshot. It brings back batch A. Batch B was written after the recovery point.'
  ],
  source: { title: 'Amazon EBS snapshots · AWS documentation', url: 'https://docs.aws.amazon.com/ebs/latest/userguide/ebs-snapshots.html' },
  Graphic: SnapshotRecovery
} satisfies GalleryStory;

import type { IconReference } from '../packages/infographics/core';
import type { Story } from '../packages/infographics/figures';
import { DiagramIcon, streamlineIconCredit, type IconPacks } from '../packages/infographics/icons';
import { Arrow, Footer, Heading, Label, Reveal, useSketch } from '../packages/infographics/primitives';
import { themes } from '../packages/infographics/theme';

function Gauge({ width, height }: { width: number; height: number }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} fill="none"
      stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 19a10 10 0 1 1 18 0H3Z" fill="#e2edf0" />
      <path d="M5.5 13.5h1.5M7 8.5l1 1M12 6.5V8M17 8.5l-1 1M18.5 13.5H17M12 15l4-4" />
      <circle cx="12" cy="15" r="1.25" fill="currentColor" />
    </svg>
  );
}

const iconPacks = { fieldlab: { gauge: Gauge } } satisfies IconPacks;

const stages = [
  { icon: 'streamline-ultimate-color:notes-paper-text', label: 'Field note', detail: 'capture the reading', x: 113 },
  { icon: 'streamline-ultimate-color:desktop-computer-pc', label: 'Intake', detail: 'check units and time', x: 295 },
  { icon: 'streamline-ultimate-color:database-1', label: 'Readings', detail: 'store the observation', x: 476 },
  { icon: 'fieldlab:gauge', label: 'Alert rule', detail: 'compare to the limit', x: 660 },
  { icon: 'streamline-ultimate-color:alarm-bell-ring', label: 'Notification', detail: 'send to the team', x: 850 }
] satisfies readonly { icon: IconReference; label: string; detail: string; x: number }[];

function ObservationFlow() {
  const { theme } = useSketch();
  const centerY = 218;
  const size = 68;

  return (
    <>
      <Heading kicker="07 / Illustrated process" title="From reading to alert."
        subtitle="Keep every valid reading. Notify the team when one crosses the limit." markerWidth={366} />
      {stages.map(({ icon, label, detail, x }, index) => {
        const previous = stages[index - 1];
        return (
          <Reveal step={index} key={icon}>
            {previous && <Arrow from={[previous.x + 52, centerY]} to={[x - 52, centerY]}
              seed={950 + index * 2} label={index === 4 ? 'over limit' : undefined}
              color={index === 4 ? theme.red : theme.muted} />}
            <circle cx={x} cy={centerY} r={45} fill={themes.paper.surface} aria-hidden="true" />
            <DiagramIcon icon={icon} x={x - size / 2} y={centerY - size / 2} size={size}
              iconPacks={iconPacks} color={themes.paper.blue} />
            <Label x={x} y={297} hand size={29} weight={700} anchor="middle">{label}</Label>
            <Label x={x} y={321} size={18} anchor="middle" color={theme.muted}>{detail}</Label>
          </Reveal>
        );
      })}
      <Reveal step={3}>
        <Arrow from={[660, 333]} to={[660, 382]} seed={971} color={theme.muted} />
        <Label x={638} y={377} hand size={23} color={theme.muted} anchor="end">Within limit</Label>
        <Label x={681} y={377} size={18}>Record only</Label>
      </Reveal>
      <Footer>{streamlineIconCredit}</Footer>
    </>
  );
}

export const observationAlert = {
  id: 'observation-alert',
  number: '07',
  title: 'From reading to alert',
  kind: 'Illustrated process',
  height: 456,
  description: 'In this illustrative workflow, a field worker records a reading. Intake checks the units and timestamp, then saves the observation. An alert rule compares the saved reading to a limit. The record is kept either way, and a reading over the limit triggers a notification.',
  steps: [
    'A field worker captures a reading.',
    'Intake checks the units and timestamp.',
    'Store the valid observation before evaluating the alert rule.',
    'Compare the reading to the limit. Within the limit, keep the record.',
    'Over the limit, keep the record and notify the team.'
  ],
  Graphic: ObservationFlow
} satisfies Story & { kind: string };

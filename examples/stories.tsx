import type { BarsSpec } from '../packages/infographics/core';
import { BarPlot, type Story } from '../packages/infographics/figures';
import {
  Arrow, Footer, Heading, Label, Lines, Marker, Note, Panel, Reveal, SketchShape, useSketch
} from '../packages/infographics/primitives';
import { requestDelivery } from './request-delivery';
import { observationAlert } from './observation-alert';
import { cacheAside } from './cache-aside';
import { snapshotRecovery } from './snapshot-recovery';
import { fieldnotesDeploy } from './fieldnotes-deploy';
import { cliCustomThemes, cliIntroduction } from './cli-import-studies';

export type GalleryStory = Story & {
  number: string;
  kind: string;
  source?: { title: string; url: string };
};

function EventSourcing() {
  const { theme } = useSketch();
  return (
    <>
      <Heading kicker="01 / Architecture" title="Keep the history." markerWidth={275}
        subtitle="Event sourcing records accepted changes in order, then derives views from the log." />

      <Reveal step={0}>
        <SketchShape kind="path" seed={21} fill={theme.blueWash} stroke={theme.blue}
          d="M56 202 L194 203 L222 227 L221 313 L56 313 Z M194 203 L194 228 L221 228" />
        <Label x={73} y={243} size={29} hand weight={700}>Command</Label>
        <Label x={74} y={278} size={21}>Accept payment</Label>
        <Note x={56} y={354} color={theme.blue}>a request</Note>
      </Reveal>

      <Reveal step={1}>
        <Arrow from={[226, 261]} to={[286, 261]} seed={23} />
        <SketchShape kind="ellipse" seed={25} x={396} y={265} w={207} h={147} fill={theme.wash} />
        <Label x={396} y={250} size={28} hand weight={700} anchor="middle">Order aggregate</Label>
        <Lines x={396} y={280} size={19} anchor="middle" lines={['Check invariants', 'Emit domain events']} />
        <Note x={390} y={363} anchor="middle">the rules live here</Note>
      </Reveal>

      <Reveal step={2}>
        <Arrow from={[502, 264]} to={[573, 264]} seed={28} />
        <SketchShape kind="path" seed={31} fill={theme.redWash} stroke={theme.red}
          d="M582 171 L912 172 L913 339 L582 340 Z" />
        <Label x={602} y={204} hand size={29} weight={700}>Immutable event stream</Label>
        {['OrderPlaced', 'ItemAdded', 'OrderPaid'].map((event, index) => (
          <g key={event}>
            <path d={`M599 ${220 + index * 36} H896`} stroke={theme.red} opacity={0.45} />
            <Label x={602} y={244 + index * 36} size={17} color={theme.red}>0{index + 1}</Label>
            <Label x={642} y={244 + index * 36} size={20}>{event}</Label>
            {index === 2 && <Note x={890} y={317} anchor="end">new fact</Note>}
          </g>
        ))}
        <Note x={900} y={375} anchor="end">append only</Note>
      </Reveal>

      <Reveal step={3}>
        <Arrow from={[722, 344]} to={[621, 414]} seed={40} curve={28} label="replay" color={theme.green} />
        <Panel x={326} y={386} w={282} h={76} seed={42} title="Read model" lines={['Order overview']} fill={theme.greenWash} stroke={theme.green} />
      </Reveal>
      <Footer>Events describe accepted facts. Projections are derived views.</Footer>
    </>
  );
}

function Ports() {
  const { theme } = useSketch();
  return (
    <>
      <Heading kicker="02 / Architecture" title="Protect the centre." markerWidth={303}
        subtitle="Adapters connect to the outside world through application-owned contracts." />
      <Reveal step={0}>
        <SketchShape kind="ellipse" x={480} y={296} w={320} h={248} seed={51} fill={theme.blueWash} stroke={theme.blue} />
        <SketchShape kind="ellipse" x={480} y={296} w={198} h={138} seed={52} fill={theme.wash} />
        <Label x={480} y={290} hand size={32} weight={700} anchor="middle">Domain</Label>
        <Label x={480} y={317} size={20} anchor="middle">business rules</Label>
        <Label x={480} y={209} size={21} anchor="middle">Application</Label>
        <Note x={480} y={399} anchor="middle">owns the ports</Note>
      </Reveal>
      <Reveal step={1}>
        <Panel x={47} y={243} w={181} h={103} seed={54} title="HTTP adapter" lines={['Incoming request']} fill={theme.greenWash} />
        <Arrow from={[232, 294]} to={[315, 294]} seed={55} label="calls" />
        <Label x={274} y={337} hand size={21} anchor="middle">input port</Label>
      </Reveal>
      <Reveal step={2}>
        <Panel x={730} y={243} w={182} h={103} seed={57} title="Persistence" lines={['Database adapter']} fill={theme.redWash} />
        <Arrow from={[644, 294]} to={[725, 294]} seed={58} label="uses" />
        <Label x={685} y={337} hand size={21} anchor="middle">output port</Label>
        <Note x={812} y={397} anchor="middle">replaceable</Note>
      </Reveal>
      <Footer>Source-code dependencies point inward, even when runtime calls point outward.</Footer>
    </>
  );
}

const milestones = [
  { x: 122, y: 295, label: 'Discover', lines: ['Identify the need', 'and constraints.'] },
  { x: 355, y: 240, label: 'Specify', lines: ['Define behaviour', 'and acceptance.'] },
  { x: 598, y: 306, label: 'Implement', lines: ['Build a vertical', 'slice.'] },
  { x: 827, y: 250, label: 'Verify', lines: ['Collect objective', 'evidence.'] }
];

function Timeline() {
  const { theme } = useSketch();
  return (
    <>
      <Heading kicker="03 / Process" title="From intent to evidence." markerWidth={382}
        subtitle="An illustrative development workflow connects decisions to evidence." />
      {milestones.map(({ x, y, label, lines }, index) => {
        const previous = milestones[index - 1];
        return (
          <Reveal key={label} step={index}>
            {previous && <Arrow from={[previous.x + 29, previous.y]} to={[x - 30, y]} curve={34} seed={70 + index * 2} />}
            <SketchShape kind="ellipse" x={x} y={y} w={52} h={52} seed={81 + index}
              fill={index === 3 ? theme.greenWash : theme.wash} />
            <Label x={x} y={y + 9} hand size={25} anchor="middle">0{index + 1}</Label>
            <Label x={x} y={y - 43} hand size={31} weight={700} anchor="middle">{label}</Label>
            <Lines x={x} y={y + 62} lines={lines} anchor="middle" size={21} />
          </Reveal>
        );
      })}
      <Reveal step={3}>
        <Note x={44} y={442}>New evidence can send you back to an earlier step.</Note>
      </Reveal>
      <Footer>Use your project’s lifecycle procedure for formal verification.</Footer>
    </>
  );
}

function Comparison() {
  const { theme } = useSketch();
  return (
    <>
      <Heading kicker="04 / Comparison" title="Ask, or listen?" markerWidth={228}
        subtitle="Two ways to move measurements from a device to its consumer." />
      <SketchShape kind="path" d="M480 171 L480 434" stroke={theme.rule} strokeWidth={1} seed={91} />
      <Reveal step={0}>
        <Label x={64} y={198} hand weight={700} size={35}>Polling</Label>
        <Note x={64} y={230} color={theme.blue}>“Anything new yet?”</Note>
        <Label x={89} y={279} size={20}>Client</Label>
        <Label x={366} y={279} size={20}>Device</Label>
        <SketchShape kind="path" d="M115 290V380 M392 290V380" stroke={theme.rule} seed={92} />
        <Arrow from={[124, 317]} to={[384, 317]} seed={94} label="request" color={theme.blue} />
        <Arrow from={[384, 361]} to={[124, 361]} seed={96} label="response" />
        <Label x={63} y={422} size={20}>The client chooses when to request a reading.</Label>
      </Reveal>
      <Reveal step={1}>
        <Label x={511} y={198} hand weight={700} size={35}>Subscription</Label>
        <Note x={511} y={230} color={theme.green}>“Tell me when it changes.”</Note>
        <Label x={538} y={279} size={20}>Client</Label>
        <Label x={811} y={279} size={20}>Device</Label>
        <SketchShape kind="path" d="M563 290V380 M838 290V380" stroke={theme.rule} seed={98} />
        <Arrow from={[572, 317]} to={[830, 317]} seed={99} label="subscribe" />
        <Arrow from={[830, 361]} to={[572, 361]} seed={101} label="update" color={theme.green} />
        <Label x={511} y={422} size={20}>The producer delivers subscribed updates.</Label>
      </Reveal>
      <Footer>Consider timing, delivery semantics, resources and failure handling.</Footer>
    </>
  );
}

export const encodingSpec = {
  kind: 'bars',
  id: 'encoding-chart',
  title: 'The cost of a byte',
  description: 'Hypothetical normalized sizes. JSON 100, CBOR 62, TLV 41 relative units.',
  unit: 'Relative units · JSON = 100',
  data: [
    { label: 'JSON', value: 100 },
    { label: 'CBOR', value: 62 },
    { label: 'TLV', value: 41 }
  ]
} satisfies BarsSpec;

function ChartStory() {
  const { theme } = useSketch();
  return (
    <>
      <Heading kicker="05 / Data study" title="Make the bytes visible." markerWidth={356}
        subtitle="A hypothetical example using an indexed message size." />
      <BarPlot data={encodingSpec.data} unit={encodingSpec.unit} />
      <Marker x={44} y={426} width={225} seed={109} />
      <Note x={44} y={438} color={theme.ink}>Also measure decode cost.</Note>
      <Footer>Values are illustrative. Actual sizes depend on payload and encoding.</Footer>
    </>
  );
}

export const stories: readonly GalleryStory[] = [
  {
    id: 'event-sourcing', number: '01', title: 'Event sourcing', kind: 'Architecture',
    description: 'An order command goes to the aggregate. Accepted events are appended to a stream and replayed to build an order overview.',
    steps: [
      'A command expresses intent.',
      'The aggregate checks business invariants and produces events.',
      'Append the accepted facts to the immutable event stream.',
      'Replay the stream to build a read model for queries.'
    ],
    Graphic: EventSourcing
  },
  {
    id: 'ports-adapters', number: '02', title: 'Ports & adapters', kind: 'Architecture',
    description: 'The application surrounds the domain. Incoming and outgoing adapters connect via application-owned contracts.',
    steps: [
      'Keep domain rules independent of infrastructure.',
      'An incoming adapter invokes the input port.',
      'An outgoing adapter implements the output port.'
    ],
    Graphic: Ports
  },
  {
    id: 'traceability', number: '03', title: 'Development timeline', kind: 'Process',
    description: 'A four-stage illustrative path from discovery to verification.',
    steps: [
      'Discover the need and constraints.',
      'Specify behaviour and acceptance criteria.',
      'Implement a vertical slice.',
      'Verify behaviour and collect evidence.'
    ],
    Graphic: Timeline
  },
  {
    id: 'polling-subscription', number: '04', title: 'Polling vs subscription', kind: 'Comparison',
    description: 'In polling, the client requests a reading. In subscription delivery, the device sends updates after registration.',
    steps: [
      'The client periodically requests a measurement.',
      'The producer delivers subscribed updates.'
    ],
    Graphic: Comparison
  },
  {
    id: 'encoding-chart', number: '05', title: 'Encoding size', kind: 'Data study',
    description: encodingSpec.description,
    steps: [
      'JSON is the baseline at 100 relative units.',
      'This hypothetical CBOR payload is 62 relative units.',
      'This hypothetical TLV payload is 41 relative units.'
    ],
    Graphic: ChartStory
  },
  requestDelivery,
  observationAlert,
  cacheAside,
  snapshotRecovery
];

export const projectionStories: readonly GalleryStory[] = [
  fieldnotesDeploy,
  cliIntroduction,
  cliCustomThemes
];

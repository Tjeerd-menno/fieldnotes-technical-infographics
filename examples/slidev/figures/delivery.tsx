import {
  Arrow, DiagramIcon, Footer, Label, Lines, Marker, Reveal, SketchShape, StoryFigure,
  streamlineIconCredit, themes, useSketch, type IconReference, type Story
} from '@fieldnotes/infographics';

const actors = [
  { x: 118, label: 'Client', icon: 'streamline-ultimate-color:desktop-computer-pc' },
  { x: 350, label: 'API', icon: 'streamline-ultimate-color:notes-paper-text' },
  { x: 600, label: 'Job queue', icon: 'streamline-ultimate-color:database-1' },
  { x: 830, label: 'Worker', icon: 'streamline-ultimate-color:alarm-bell-ring' }
] satisfies { x: number; label: string; icon: IconReference }[];

const steps = [
  'The API validates the request, queues the job, and returns a URL the client can check.',
  'A worker picks up the queued job and records the outcome.',
  'The client polls the status URL until it sees a terminal result.'
] as const;

function DeliveryRoute() {
  const { theme } = useSketch();
  return <>
    {actors.map(({ x, icon, label }) => (
      <g key={label}>
        <circle cx={x} cy={92} r={45} fill={theme.surface} />
        <DiagramIcon icon={icon} x={x - 32} y={60} size={64} />
        <Label x={x} y={159} anchor="middle" size={32} hand weight={700}>{label}</Label>
      </g>
    ))}
    <Reveal step={0}>
      <Arrow from={[169, 84]} to={[296, 84]} seed={81} label="POST export" />
      <Arrow from={[404, 84]} to={[547, 84]} seed={85} color={theme.blue} label="Queue job" />
      <Arrow from={[297, 116]} to={[169, 116]} seed={89} color={theme.blue} />
      <Label x={235} y={143} anchor="middle" size={20} hand color={theme.blue}>202 + status URL</Label>
    </Reveal>
    <Reveal step={1}>
      <Arrow from={[652, 84]} to={[780, 84]} seed={93} color={theme.red} label="Pick up job" />
      <Arrow from={[830, 173]} to={[830, 209]} seed={97} color={theme.red} />
      <SketchShape kind="rect" x={743} y={216} w={175} h={51} seed={101} fill={theme.redWash} />
      <Label x={830} y={248} anchor="middle" size={26} hand weight={700}>Record outcome</Label>
    </Reveal>
    <Reveal step={2}>
      <Arrow from={[119, 177]} to={[354, 189]} seed={105} color={theme.green} curve={44} />
      <Label x={237} y={226} anchor="middle" size={23} hand weight={700} color={theme.green}>GET status</Label>
      <Arrow from={[354, 212]} to={[120, 213]} seed={109} color={theme.green} curve={68} />
      <Label x={237} y={265} anchor="middle" size={21} hand color={theme.green}>Current state or result</Label>
      <path d="M743 242H397V192H370" fill="none" stroke={theme.muted} strokeWidth={2} strokeDasharray="5 6" />
      <Label x={559} y={231} anchor="middle" size={21} hand color={theme.muted}>Outcome available to the API</Label>
    </Reveal>
    <Footer>{streamlineIconCredit}</Footer>
  </>;
}

const delivery = {
  id: 'slide-delivery',
  title: 'The request and the job take different paths',
  description: steps.join(' '),
  steps,
  width: 960,
  height: 325,
  Graphic: DeliveryRoute
} satisfies Story;

export function DeliveryFigure({ stage }: { stage?: number }) {
  return <>
    <StoryFigure story={delivery} stage={stage} staticMode={stage === undefined} />
    <p className="figure-caption" aria-live="polite">
      {steps[Math.min(stage ?? steps.length - 1, steps.length - 1)]}
    </p>
  </>;
}

function OutcomePaths() {
  const { theme } = useSketch();
  return <>
    <SketchShape kind="ellipse" x={185} y={70} w={168} h={74} seed={130} fill={theme.blueWash} />
    <Label x={185} y={80} size={26} anchor="middle" hand weight={700}>Running</Label>
    <path d="M185 110v64M79 174h212" fill="none" stroke={theme.rule} strokeWidth={2} />
    <Arrow from={[79, 174]} to={[79, 227]} seed={134} color={theme.green} />
    <Arrow from={[291, 174]} to={[291, 227]} seed={138} color={theme.red} />
    <Marker x={33} y={260} width={92} seed={142} />
    <Label x={79} y={259} size={26} anchor="middle" hand weight={700} color={theme.green}>Succeeded</Label>
    <Label x={291} y={259} size={26} anchor="middle" hand weight={700} color={theme.red}>Failed</Label>
    <Lines x={79} y={289} lines={['Return a', 'result link']} size={18} anchor="middle" />
    <Lines x={291} y={289} lines={['Return problem', 'details']} size={18} anchor="middle" />
  </>;
}

const outcomes = {
  id: 'slide-outcomes',
  title: 'Two terminal outcomes',
  description: 'A running job can succeed and surface a link to the result, or fail and surface problem details.',
  steps: ['Show the terminal state and its details.'],
  width: 370,
  height: 340,
  Graphic: OutcomePaths
} satisfies Story;

export function OutcomeFigure() {
  return <StoryFigure story={outcomes} theme={themes.blueprint} staticMode />;
}

import type { Story } from '../packages/infographics/figures';
import { Arrow, Footer, Heading, Label, Reveal, SketchShape, useSketch } from '../packages/infographics/primitives';

type ComponentKind = 'client' | 'api' | 'renderer' | 'queue' | 'status';

function ComponentDrawing({ kind, x, y, seed, label, detail }: {
  kind: ComponentKind;
  x: number;
  y: number;
  seed: number;
  label: string;
  detail: string;
}) {
  const { theme } = useSketch();
  const drawings: Record<ComponentKind, { outline: string; details: string; wash: string; accent: string }> = {
    client: {
      outline: 'M-38 -23 H35 Q39 -23 39 -19 V18 Q39 22 35 22 H-38 Q-42 22 -42 18 V-19 Q-42 -23 -38 -23 Z',
      details: 'M-41 -11 H38 M-33 -17 h2 m6 0 h2 m6 0 h2 M-28 -2 H8 M-28 7 H-5 M25 -2 l5 5 -5 5',
      wash: theme.blueWash,
      accent: theme.blue
    },
    api: {
      outline: 'M-31 -26 H32 V24 H-31 Z M-31 -10 H32 M-31 7 H32',
      details: 'M-22 -18 h5 m23 0 h16 M-22 -2 h5 m23 0 h16 M-22 15 h5 m23 0 h16 M-25 24 v6 m50 -6 v6',
      wash: theme.greenWash,
      accent: theme.green
    },
    renderer: {
      outline: 'M-35 -20 H-22 V-26 H30 V-12 H36 V24 H-35 Z',
      details: 'M-22 -20 V10 H22 V-12 L12 -20 Z M12 -20 V-11 H22 M-14 -7 H4 M-14 1 H12 M-35 15 H36 M25 -4 h4',
      wash: theme.wash,
      accent: theme.red
    },
    queue: {
      outline: 'M-38 -19 H37 L32 23 H-33 Z M-42 -24 H41 L37 -19 H-38 Z',
      details: 'M-27 -12 H-13 V9 H-27 Z M-7 -12 H7 V9 H-7 Z M13 -12 H27 V9 H13 Z M-9 16 H9',
      wash: theme.wash,
      accent: theme.red
    },
    status: {
      outline: 'M-28 -24 H14 L28 -10 V25 H-28 Z M14 -24 V-10 H28',
      details: 'M-16 -6 l4 4 7 -8 M1 -4 h13 M-16 8 l4 4 7 -8 M1 10 h13',
      wash: theme.greenWash,
      accent: theme.green
    }
  };
  const drawing = drawings[kind];

  return (
    <g transform={`translate(${x} ${y})`}>
      <g aria-hidden="true">
        <path d="M-36 35 Q0 37 37 34" stroke={theme.rule} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <SketchShape kind="path" d={drawing.outline} seed={seed} fill={drawing.wash} strokeWidth={2.2} roughness={0.65} />
        <path d={drawing.details} stroke={drawing.accent} strokeLinejoin="round" strokeLinecap="round" strokeWidth="2.4" fill="none" />
      </g>
      <Label x={0} y={65} hand size={25} weight={700} anchor="middle">{label}</Label>
      <Label x={0} y={86} size={16} color={theme.muted} anchor="middle">{detail}</Label>
    </g>
  );
}

function DeliveryComparison() {
  const { theme } = useSketch();

  return (
    <>
      <Heading kicker="06 / Illustrated architecture" title="Two ways to deliver a report."
        subtitle="When does the client get the report?" markerWidth={484} />
      <path d="M480 161 V617" stroke={theme.rule} strokeWidth="1.5" strokeDasharray="4 7" aria-hidden="true" />

      <Label x={49} y={199} hand size={36} weight={700}>Direct request</Label>
      <Label x={49} y={226} size={20} color={theme.muted}>The request stays open during the work.</Label>
      <Label x={512} y={199} hand size={36} weight={700}>Queued job</Label>
      <Label x={512} y={226} size={20} color={theme.muted}>The API acknowledges a job after enqueueing it.</Label>

      <Reveal step={0}>
        <ComponentDrawing kind="client" x={102} y={296} seed={610} label="Client" detail="requests a report" />
        <ComponentDrawing kind="api" x={241} y={296} seed={611} label="HTTP API" detail="holds the request" />
        <ComponentDrawing kind="renderer" x={382} y={296} seed={612} label="Renderer" detail="generates the PDF" />
        <Arrow from={[147, 296]} to={[204, 296]} seed={613} label="POST" />
        <Arrow from={[280, 296]} to={[338, 296]} seed={615} label="render" />
        <SketchShape kind="path" d="M382 390 V420 H241 V390 M234 399 L241 390 L248 399"
          seed={617} roughness={0.4} stroke={theme.muted} />
        <Label x={311} y={410} hand size={21} color={theme.muted} anchor="middle">PDF ready</Label>
        <SketchShape kind="path" d="M221 390 V467 H94 V391 M87 401 L94 391 L101 401"
          seed={618} roughness={0.4} stroke={theme.blue} strokeWidth={2.5} />
        <Label x={157} y={454} hand size={23} color={theme.blue} weight={700} anchor="middle">200 OK + PDF</Label>
      </Reveal>

      <Reveal step={1}>
        <ComponentDrawing kind="client" x={563} y={296} seed={620} label="Client" detail="requests a report" />
        <ComponentDrawing kind="api" x={704} y={296} seed={621} label="HTTP API" detail="accepts the job" />
        <ComponentDrawing kind="queue" x={855} y={296} seed={622} label="Durable queue" detail="holds pending work" />
        <Arrow from={[608, 296]} to={[667, 296]} seed={623} label="POST" />
        <Arrow from={[743, 296]} to={[808, 296]} seed={625} label="enqueue" />
        <SketchShape kind="path" seed={627} roughness={0.4} stroke={theme.blue} strokeWidth={2.5}
          d="M704 390 V429 H563 V391 M556 401 L563 391 L570 401" />
        <Label x={634} y={416} hand size={24} weight={700} color={theme.blue} anchor="middle">202 Accepted</Label>
        <Label x={634} y={452} size={17} color={theme.muted} anchor="middle">Includes a status URL</Label>
      </Reveal>

      <Reveal step={2}>
        <Arrow from={[855, 390]} to={[855, 484]} seed={630} color={theme.green} />
        <Label x={871} y={444} hand size={21} color={theme.green}>take job</Label>
        <ComponentDrawing kind="renderer" x={855} y={516} seed={632} label="Worker" detail="generates the PDF" />
        <ComponentDrawing kind="status" x={704} y={516} seed={633} label="Job status" detail="links to the PDF" />
        <Arrow from={[810, 516]} to={[740, 516]} seed={634} label="records" color={theme.green} />
      </Reveal>

      <Reveal step={3}>
        <SketchShape kind="path" d="M517 316 H503 V516 H670 M660 509 L670 516 L660 523"
          seed={637} roughness={0.4} stroke={theme.blue} strokeWidth={2.5} />
        <Label x={576} y={504} hand size={22} color={theme.blue} anchor="middle">GET status</Label>
        <Label x={49} y={537} hand size={27} weight={700}>One HTTP exchange</Label>
        <SketchShape kind="path" d="M50 548 H426 V577 H50 Z" seed={638}
          fill={theme.blueWash} stroke={theme.blue} roughness={0.5} />
        <Label x={238} y={568} size={17} color={theme.blue} anchor="middle">Request stays open during rendering</Label>
        <Label x={50} y={600} hand size={19} color={theme.muted}>POST</Label>
        <Label x={426} y={600} hand size={19} color={theme.muted} anchor="end">200 OK</Label>
      </Reveal>

      <Footer>Illustrative success paths. Handle errors and timeouts in either design.</Footer>
    </>
  );
}

export const requestDelivery = {
  id: 'request-delivery',
  number: '06',
  title: 'Direct vs queued requests',
  kind: 'Illustrated comparison',
  height: 684,
  description: 'Two ways to generate the same PDF. In a direct request, the client waits for the renderer. The API replies with 200 OK and the PDF. In the queued design the API adds work to a durable queue and replies with 202 Accepted and a status URL. A worker generates the PDF and records the result. The client polls that URL to find the completed report.',
  steps: [
    'Direct request: the client waits for the API to return the completed PDF.',
    'Queued request: after enqueueing the job, the API returns 202 Accepted and a status URL.',
    'A worker takes the job, renders the PDF, and records the result.',
    'The client checks the status URL and retrieves the report when it is ready.'
  ],
  Graphic: DeliveryComparison
} satisfies Story & { kind: string };

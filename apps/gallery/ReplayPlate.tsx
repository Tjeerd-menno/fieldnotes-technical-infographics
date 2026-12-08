import { Arrow, Label, Lines, Marker, Notebook, Note, SketchShape, type Theme } from '../../packages/infographics';

export function ReplayPlate({ theme }: { theme: Theme }) {
  return (
    <Notebook theme={theme} staticMode title="Replaying an event log"
      description="Recorded events flow from a log through projection rules to a read model. An application can rebuild the view by replaying the recorded events in order."
      width={620} height={390}>
      <text x="32" y="36" fill={theme.muted} fontFamily={theme.mono} fontSize="12" letterSpacing="2">FIELD STUDY / 01</text>
      <Note x={582} y={38} anchor="end" color={theme.blue}>the replay loop</Note>
      <SketchShape kind="path" d="M34 59 H585" seed={214} stroke={theme.rule} strokeWidth={1} />

      <SketchShape kind="path" d="M84 146 H216 L226 161 V259 H84 Z" fill={theme.blueWash} stroke={theme.blue} seed={221} />
      <SketchShape kind="path" d="M68 133 H205 L216 148 V246 H68 Z" fill={theme.surface} stroke={theme.blue} seed={222} />
      <SketchShape kind="path" d="M52 119 H193 L205 136 V231 H52 Z" fill={theme.surface} stroke={theme.blue} seed={223} />
      <Label x={67} y={148} size={25} hand weight={700}>Event log</Label>
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <Label x={68} y={174 + row * 21} size={15} color={theme.blue}>0{row + 1}</Label>
          <SketchShape kind="path" d={`M96 ${170 + row * 21} l${83 - row * 9} 0`} seed={225 + row} stroke={theme.blue} strokeWidth={1} />
        </g>
      ))}
      <Note x={61} y={286} color={theme.blue}>accepted facts</Note>
      <Arrow from={[69, 269]} to={[61, 235]} seed={229} curve={5} color={theme.blue} />

      <Arrow from={[225, 184]} to={[269, 184]} seed={232} />
      <SketchShape kind="ellipse" x={322} y={184} w={99} h={99} seed={234} fill={theme.wash} />
      <SketchShape kind="ellipse" x={322} y={184} w={73} h={73} seed={235} fill={theme.red} stroke={theme.red} fillStyle="cross-hatch" strokeWidth={0.7} roughness={0.5} />
      <SketchShape kind="ellipse" x={322} y={184} w={51} h={51} seed={237} fill={theme.surface} />
      <SketchShape kind="path" d="M306 184 C311 171 322 171 328 184 S344 196 350 183" seed={240} stroke={theme.red} strokeWidth={1.6} />
      <Label x={322} y={265} hand size={24} weight={700} anchor="middle">Projection</Label>
      <Arrow from={[372, 184]} to={[429, 184]} seed={243} />

      <SketchShape kind="path" d="M438 130 H543 L566 153 V240 H438 Z M543 131 V154 H565" seed={248} fill={theme.greenWash} stroke={theme.green} />
      <Label x={451} y={165} hand size={24} weight={700}>Read model</Label>
      <path d="M451 178H550 M451 196H550 M451 214H550 M485 178V216" stroke={theme.green} opacity=".55" fill="none" />
      <SketchShape kind="path" d="M497 187H540 M497 205H526" seed={249} stroke={theme.green} strokeWidth={1.3} />
      <Note x={562} y={273} anchor="end" color={theme.green}>a derived view</Note>

      <SketchShape kind="path" d="M532 284 Q460 330 325 327 Q190 325 143 295" stroke={theme.red} roughness={0.65} seed={252} />
      <SketchShape kind="path" d="M145 307 L143 295 L158 295" stroke={theme.red} seed={253} />
      <Marker x={232} y={338} width={192} seed={254} />
      <Lines x={324} y={349} lines={['replay from the log']} anchor="middle" hand weight={700} size={24} />
    </Notebook>
  );
}

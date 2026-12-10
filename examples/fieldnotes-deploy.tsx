import { motion, useReducedMotion } from 'motion/react';
import { useId } from 'react';
import type { Story } from '../packages/infographics/figures';
import { Arrow, Footer, Heading, Label, Note, Panel, Reveal, useSketch } from '../packages/infographics/primitives';
import revision from './fieldnotes-deploy.comparison.json';

const { before, after, comparison } = revision;
const baseCommit = before.provenance.revision.commit.slice(0, 7);
const headCommit = after.provenance.revision.commit.slice(0, 7);
const additions = new Set(comparison.changes.filter(change => change.status === 'added').map(change => change.id));
const destinations = {
  'job:deploy': { title: 'GitHub Pages', y: 170, seed: 1810 },
  'job:deploy-azure': { title: 'Azure Static Web Apps', y: 305, seed: 1820 }
};
const branches = Object.entries(destinations).flatMap(([job, layout]) => {
  const edge = after.extraction.relationships.find(edge => edge.kind === 'precedes'
    && edge.from === 'job:verify' && edge.to === job);
  return edge ? [{ ...layout, job, added: additions.has(job) && additions.has(edge.id) }] : [];
});

function DeploymentDependency({ y, seed, added }: { y: number; seed: number; added: boolean }) {
  const { theme, stage, staticMode } = useSketch();
  const clip = useId();
  const reduced = useReducedMotion();
  const arrow = <Arrow from={[318, 277]} to={[506, y + 42]} seed={seed} curve={added ? -22 : 22}
    color={added ? theme.green : theme.muted} />;
  if (!added || staticMode || reduced) return arrow;

  // Keep the destination arrowhead hidden until the advancing stroke reaches it.
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <motion.rect x={318} y={272} height={82} initial={false}
            animate={{ width: stage >= 1 ? 194 : 0 }} transition={{ duration: 0.55 }} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>{arrow}</g>
    </>
  );
}

function DeploymentChange() {
  const { theme } = useSketch();
  return (
    <>
      <Heading title="Azure joins the deployment workflow" markerWidth={620}
        subtitle="Deployment jobs run on pushes to main after verification." />
      <Panel x={55} y={236} w={256} h={82} seed={1801} title="Verify Fieldnotes"
        lines={['Push or pull request']} fill={theme.blueWash} stroke={theme.blue} />
      <Label x={391} y={284} hand size={23} anchor="middle" color={theme.muted}>needs: verify</Label>
      {branches.map(({ title, y, seed, job, added }) => (
        <Reveal key={job} step={added ? 1 : 0}>
          <DeploymentDependency y={y} seed={seed} added={added} />
          <Panel x={516} y={y} w={371} h={86} seed={seed + 2} title={title}
            lines={[job.slice('job:'.length)]} fill={added ? theme.greenWash : theme.surface}
            stroke={added ? theme.green : theme.rule} />
          {added && <Note x={516} y={y + 113} color={theme.green}>{`Added in ${headCommit}`}</Note>}
        </Reveal>
      ))}
      <Footer>{`GitHub Next Projections ${after.provenance.toolchain.projections} · ${baseCommit} to ${headCommit} · .github/workflows/verify.yml`}</Footer>
    </>
  );
}

export const fieldnotesDeploy = {
  id: 'fieldnotes-deploy',
  number: '10',
  kind: 'Workflow comparison',
  title: 'Azure joins the deployment workflow',
  height: 493,
  description: `GitHub Next Projections compared ${baseCommit} with ${headCommit}. Before the change, the GitHub Pages deployment depended on the verification job. The change added an Azure Static Web Apps deployment that also depends on verification. Verification runs on pushes and pull requests. Both deployment jobs run only on pushes to main. The diagram shows workflow declarations.`,
  steps: [
    `Before ${headCommit}, verification was the prerequisite for the GitHub Pages deploy job.`,
    `${headCommit} added deploy-azure and its dependency on verify. Both deployment jobs run only on pushes to main.`
  ],
  source: {
    title: `Compare ${baseCommit} and ${headCommit} on GitHub`,
    url: `https://github.com/Tjeerd-menno/fieldnotes-technical-infographics/compare/${before.provenance.revision.commit}...${after.provenance.revision.commit}`
  },
  Graphic: DeploymentChange
} satisfies Story & { kind: string; source: { title: string; url: string } };

/** Content contracts that can be used without React or a browser. */
export * from './theme.js';

export type FigureContent = {
  id: string;
  title: string;
  description: string;
};

/** A local SVG reference in the form `pack:name`. */
export type IconReference = `${string}:${string}`;

/** Theme colors a step's icon can take. */
export const stepTones = ['ink', 'muted', 'red', 'blue', 'green'] as const;
export type StepTone = typeof stepTones[number];
export type ProcessStep = { id?: string; label: string; caption: string; icon?: IconReference; tone?: StepTone };
export type BarDatum = { label: string; value: number };

export type ProcessSpec = FigureContent & {
  kind: 'process';
  steps: readonly ProcessStep[];
};

export type BarsSpec = FigureContent & {
  kind: 'bars';
  unit: string;
  data: readonly BarDatum[];
};

export type FigureSpec = ProcessSpec | BarsSpec;

function record(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${path} must be an object`);
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(`${path} must be a non-empty string`);
  }
  return value.trim();
}

function items(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(`${path} must be a non-empty array`);
  }
  return Array.from(value);
}

/** Validate and normalize a declarative figure before rendering externally sourced data. */
export function parseFigure(value: unknown): FigureSpec {
  const input = record(value, 'Figure');
  const id = text(input.id, 'id');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new TypeError('id must contain lowercase letters, digits and hyphens');
  }
  const content = {
    id,
    title: text(input.title, 'title'),
    description: text(input.description, 'description')
  };

  if (input.kind === 'process') {
    const stepIds = new Set<string>();
    const steps = items(input.steps, 'steps').map((item, index) => {
      const path = `steps[${index}]`;
      const step = record(item, path);
      const content: ProcessStep = {
        label: text(step.label, `${path}.label`),
        caption: text(step.caption, `${path}.caption`)
      };
      if (step.id !== undefined) {
        const id = text(step.id, `${path}.id`);
        if (stepIds.has(id)) throw new TypeError(`${path}.id must be unique within the process`);
        stepIds.add(id);
        content.id = id;
      }
      if (step.icon !== undefined) {
        const icon = text(step.icon, `${path}.icon`);
        if (!/^[a-z0-9][a-z0-9_-]*:[a-z0-9][a-z0-9_-]*$/.test(icon)) {
          throw new TypeError(`${path}.icon must be a lowercase pack:name reference`);
        }
        content.icon = icon as IconReference;
      }
      if (step.tone !== undefined) {
        if (!(stepTones as readonly unknown[]).includes(step.tone)) {
          throw new TypeError(`${path}.tone must be one of ${stepTones.join(', ')}`);
        }
        content.tone = step.tone as StepTone;
      }
      return content;
    });
    return { ...content, kind: 'process', steps };
  }
  if (input.kind === 'bars') {
    const unit = text(input.unit, 'unit');
    const data = items(input.data, 'data').map((item, index) => {
      const path = `data[${index}]`;
      const datum = record(item, path);
      if (typeof datum.value !== 'number' || !Number.isFinite(datum.value) || datum.value < 0) {
        throw new TypeError(`${path}.value must be a finite, non-negative number`);
      }
      return { label: text(datum.label, `${path}.label`), value: datum.value };
    });
    return { ...content, kind: 'bars', unit, data };
  }
  throw new TypeError('kind must be process or bars');
}

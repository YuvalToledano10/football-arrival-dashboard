import type { FormationPosition, FormationTemplate } from '../types/football';

const goalkeeper = (y = 0.5): FormationPosition => ({ x: 0.07, y, role: 'goalkeeper' });
const outfield = (x: number, y: number): FormationPosition => ({ x, y, role: 'outfield' });

export const formations: FormationTemplate[] = [
  {
    id: '4-3-3',
    name: '4-3-3',
    positions: [
      goalkeeper(),
      outfield(0.25, 0.14), outfield(0.24, 0.38), outfield(0.24, 0.62), outfield(0.25, 0.86),
      outfield(0.47, 0.25), outfield(0.43, 0.5), outfield(0.47, 0.75),
      outfield(0.7, 0.16), outfield(0.75, 0.5), outfield(0.7, 0.84),
    ],
  },
  {
    id: '4-2-3-1',
    name: '4-2-3-1',
    positions: [
      goalkeeper(),
      outfield(0.24, 0.14), outfield(0.23, 0.38), outfield(0.23, 0.62), outfield(0.24, 0.86),
      outfield(0.42, 0.35), outfield(0.42, 0.65),
      outfield(0.6, 0.18), outfield(0.62, 0.5), outfield(0.6, 0.82),
      outfield(0.76, 0.5),
    ],
  },
  {
    id: '4-4-2',
    name: '4-4-2',
    positions: [
      goalkeeper(),
      outfield(0.24, 0.14), outfield(0.23, 0.38), outfield(0.23, 0.62), outfield(0.24, 0.86),
      outfield(0.48, 0.14), outfield(0.46, 0.39), outfield(0.46, 0.61), outfield(0.48, 0.86),
      outfield(0.72, 0.36), outfield(0.72, 0.64),
    ],
  },
  {
    id: '3-5-2',
    name: '3-5-2',
    positions: [
      goalkeeper(),
      outfield(0.25, 0.23), outfield(0.22, 0.5), outfield(0.25, 0.77),
      outfield(0.47, 0.1), outfield(0.45, 0.3), outfield(0.42, 0.5), outfield(0.45, 0.7), outfield(0.47, 0.9),
      outfield(0.72, 0.35), outfield(0.72, 0.65),
    ],
  },
  {
    id: '5-3-2',
    name: '5-3-2',
    positions: [
      goalkeeper(),
      outfield(0.25, 0.1), outfield(0.23, 0.3), outfield(0.21, 0.5), outfield(0.23, 0.7), outfield(0.25, 0.9),
      outfield(0.48, 0.25), outfield(0.44, 0.5), outfield(0.48, 0.75),
      outfield(0.72, 0.36), outfield(0.72, 0.64),
    ],
  },
  {
    id: '4-1-4-1',
    name: '4-1-4-1',
    positions: [
      goalkeeper(),
      outfield(0.23, 0.14), outfield(0.22, 0.38), outfield(0.22, 0.62), outfield(0.23, 0.86),
      outfield(0.39, 0.5),
      outfield(0.56, 0.14), outfield(0.54, 0.38), outfield(0.54, 0.62), outfield(0.56, 0.86),
      outfield(0.76, 0.5),
    ],
  },
];

export const formationById = new Map(formations.map((formation) => [formation.id, formation]));

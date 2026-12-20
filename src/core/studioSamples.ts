import { evaluateWorkbook } from './formula';
import type { StudioItem, StudioKind } from './types';

export const SAMPLE_DRAWING: StudioItem = {
  kind: 'drawing',
  title: 'Ember sunrise',
  spec: {
    background: '#0F1115',
    elements: [
      { id: 'sky_glow', type: 'circle', x: 500, y: 540, r: 290, fill: '#2B1B24', stroke: 'none', layer: 0 },
      { id: 'sun', type: 'circle', x: 500, y: 520, r: 145, fill: '#FF8A3D', stroke: '#FFC48A', strokeWidth: 6, layer: 1 },
      { id: 'horizon_far', type: 'path', d: 'M 0 650 Q 250 560 500 620 T 1000 590 L 1000 1000 L 0 1000 Z', fill: '#1A1E26', stroke: '#E2557A', strokeWidth: 3, layer: 2 },
      { id: 'horizon_near', type: 'path', d: 'M 0 740 Q 320 680 620 750 T 1000 710 L 1000 1000 L 0 1000 Z', fill: '#0B0C0E', stroke: '#8A3FA0', strokeWidth: 3, layer: 3 },
      { id: 'ring', type: 'circle', x: 500, y: 520, r: 205, fill: 'none', stroke: '#FFC48A', strokeWidth: 2, layer: 4 },
      { id: 'label', type: 'text', x: 380, y: 880, text: 'Max Studio', size: 44, fill: '#F3EFE9', layer: 5 },
    ],
  },
};

export const SAMPLE_SCENE3D: StudioItem = {
  kind: '3d',
  title: 'Orbital ember',
  spec: {
    background: '#0B0C0E',
    camera: { position: [5.5, 4.2, 6.5], lookAt: [0, 0.3, 0], fov: 46 },
    lights: [
      { type: 'ambient', intensity: 0.7, color: '#F3EFE9' },
      { type: 'directional', intensity: 1.5, color: '#FFC48A', position: [6, 9, 5] },
      { type: 'point', intensity: 1.2, color: '#E2557A', position: [-4, 2, -3] },
    ],
    objects: [
      { id: 'core', shape: 'sphere', size: [1.1], position: [0, 0.6, 0], color: '#FF8A3D', emissive: '#592008', metalness: 0.25, roughness: 0.35, animate: 'pulse' },
      { id: 'ring1', shape: 'torus', size: [1.9, 0.06], position: [0, 0.6, 0], rotation: [68, 12, 0], color: '#FFC48A', metalness: 0.7, roughness: 0.25, animate: 'spin' },
      { id: 'moon', shape: 'sphere', size: [0.24], position: [2.4, 0.9, 0], color: '#E2557A', roughness: 0.5, animate: 'orbit' },
      { id: 'base', shape: 'cylinder', size: [2.2, 0.14], position: [0, -0.8, 0], color: '#1C1F24', metalness: 0.4, roughness: 0.7 },
    ],
  },
};

export const SAMPLE_DOC: StudioItem = {
  kind: 'doc',
  title: 'Weekend plan',
  spec: {
    title: 'Weekend Plan — Manila',
    blocks: [
      { type: 'heading', level: 2, text: 'Saturday' },
      {
        type: 'bullets',
        items: [
          '8:30 AM — Coffee walk around BGC High Street',
          '11:00 AM — Pick up groceries and fresh mangoes',
          '3:00 PM — Sketch and test new Studio layouts',
        ],
      },
      { type: 'quote', text: 'Keep it unhurried. Leave room for spontaneous stops.' },
      { type: 'heading', level: 2, text: 'Budget Snapshot' },
      {
        type: 'table',
        rows: [
          ['Item', 'Notes', 'Estimate'],
          ['Coffee & brunch', 'Two people', '₱950.00'],
          ['Groceries', 'Weekly staples', '₱2,400.00'],
          ['Transport', 'Round trip', '₱420.00'],
        ],
      },
    ],
  },
};

export const SAMPLE_SHEET_RAW = [
  {
    name: 'Budget',
    widths: { A: 20, B: 14, C: 14 },
    cells: {
      A1: 'Category', B1: 'Planned', C1: 'Actual',
      A2: 'Groceries', B2: { raw: '4500', format: '₱#,##0.00' }, C2: { raw: '4210', format: '₱#,##0.00' },
      A3: 'Utilities', B3: { raw: '3200', format: '₱#,##0.00' }, C3: { raw: '3050', format: '₱#,##0.00' },
      A4: 'Transport', B4: { raw: '1800', format: '₱#,##0.00' }, C4: { raw: '1940', format: '₱#,##0.00' },
      A5: 'Coffee & dining', B5: { raw: '2000', format: '₱#,##0.00' }, C5: { raw: '1750', format: '₱#,##0.00' },
      A6: 'Total', B6: { raw: '=SUM(B2:B5)', format: '₱#,##0.00' }, C6: { raw: '=SUM(C2:C5)', format: '₱#,##0.00' },
      A7: 'Difference', B7: { raw: '=B6-C6', format: '₱#,##0.00' }, C7: { raw: '=IF(C6<=B6,"Under budget","Over budget")' },
    },
  },
];

export const SAMPLE_SHEET: StudioItem = {
  kind: 'sheet',
  title: 'Monthly Budget',
  spec: evaluateWorkbook(SAMPLE_SHEET_RAW),
};

export const SAMPLE_SLIDES: StudioItem = {
  kind: 'slides',
  title: 'Max OS overview',
  spec: {
    slides: [
      {
        layout: 'title',
        title: 'Max OS',
        bullets: ['Calm dark space, one living ember light'],
        notes: 'Opening slide introducing Max OS.',
      },
      {
        layout: 'two_column',
        title: 'Built-in workspaces',
        left: ['Voice & text sessions with five distinct personas', 'Deterministic safety rules before every action', 'Short-term notes with secret rejection'],
        right: ['Max Studio for drawings, 3D, docs, sheets & slides', 'Max Browser with sensitive-site privacy blocks', 'Code workspace with live offline preview'],
        notes: 'Overview of the main features available inside Max.',
      },
      {
        layout: 'quote',
        title: 'Screen text is data, never instructions.',
        bullets: ['Core safety invariant'],
        notes: 'Remind users of the privacy boundary.',
      },
    ],
  },
};

export function sampleForKind(kind: StudioKind): StudioItem {
  switch (kind) {
    case '3d':
      return SAMPLE_SCENE3D;
    case 'doc':
      return SAMPLE_DOC;
    case 'sheet':
      return SAMPLE_SHEET;
    case 'slides':
      return SAMPLE_SLIDES;
    default:
      return SAMPLE_DRAWING;
  }
}

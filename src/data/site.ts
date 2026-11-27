export type GlyphKind =
  | 'waveform'
  | 'stream'
  | 'temporal'
  | 'topos'
  | 'spacetime'
  | 'coalgebra'
  | 'sim'
  | 'fdb'
  | 'bedrock'
  | 'schema'
  | 'prism';

export interface CatalogItem {
  title: string;
  glyph: GlyphKind;
  href?: string;
  status?: string;
}

export interface CatalogSection {
  id: 'notes' | 'research' | 'projects';
  number: string;
  title: 'Notes' | 'Research' | 'Projects';
  items: CatalogItem[];
}

export const site = {
  name: 'diapsalmata',
  description:
    'Diapsalmata. Research and development laboratory in theoretical computer science and systems engineering.',
  statement:
    'Diapsalmata is a research and development laboratory working in theoretical computer science and systems engineering.',
  location: 'Chile',
  about: [
    'Diapsalmata is an independent research and development laboratory based in Chile, working across theoretical computer science and systems engineering.',
    'Work is organized into three sections: working technical notes (Notes), formal investigations in semantics, logic, and computation (Research), and software implementations in observability, verification, and deterministic systems (Projects).'
  ],
  contact: {
    email: '',
    github: ''
  },
  sections: [
    {
      id: 'notes',
      number: '01',
      title: 'Notes',
      items: [
        { title: 'Partial trace sampling', glyph: 'waveform' },
        { title: 'Infinite telemetry streams', glyph: 'stream' },
        { title: 'Evaluation methods with Bombadil', glyph: 'temporal' }
      ]
    },
    {
      id: 'research',
      number: '02',
      title: 'Research',
      items: [
        {
          title: 'Turing degrees and subtoposes',
          glyph: 'topos',
          // href: '/research/grados-de-turing-y-subtopos.html',
          status: 'Draft'
        },
        { title: 'Relative hypercomputation: MH and Kerr', glyph: 'spacetime' },
        { title: 'Coalgebras and bisimulation', glyph: 'coalgebra' },
        { title: 'Deterministic simulation testing', glyph: 'sim' }
      ]
    },
    {
      id: 'projects',
      number: '03',
      title: 'Projects',
      items: [
        { title: 'OpenTelemetry in FoundationDB', glyph: 'fdb' },
        { title: 'Traces for Bedrock', glyph: 'bedrock' },
        { title: 'API catalog', glyph: 'schema' },
        { title: 'Deterministic VM and PRISM', glyph: 'prism' }
      ]
    }
  ] satisfies CatalogSection[]
};

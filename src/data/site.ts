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

export interface DomainItem {
  id: 'distributed' | 'bioinformatics' | 'photonics' | 'cryptography';
  index: string;
  kicker: string;
  title: string;
  summary: string;
  methods: string[];
  invariants: string[];
  plateCode: string[];
  glyph: GlyphKind;
  mediaId: string;
}

export interface CapabilityCard {
  index: string;
  domain: string;
  title: string;
  summary: string;
  glyph: GlyphKind;
}

export interface MethodologyPillar {
  index: string;
  title: string;
  summary: string;
  artifact: string;
}

export const site = {
  name: 'diapsalmata',
  description:
    'Diapsalmata — Theoretical and applied research laboratory focused on extreme software correctness, formal verification, and empirical systems testing.',
  statement:
    'Diapsalmata is a theoretical and applied research laboratory working toward extreme software correctness, formal verification of software artifacts, and empirical systems testing.',
  location: 'Chile',
  about: [
    'Diapsalmata is an independent theoretical and applied research laboratory based in Chile. Our focus spans formal methods, theoretical computer science, and empirical verification of complex software systems.',
    'The laboratory archive is organized into three sections: working technical notes (Notes), formal investigations in semantics, logic, and computation (Research), and software implementations in observability, verification, and deterministic systems (Projects).'
  ],
  contact: {
    email: '',
    github: ''
  },
  hero: {
    eyebrow: 'Diapsalmata · Theoretical & Applied Verification Laboratory',
    titleLine1: 'Approaching extreme',
    titleLine2: 'software correctness.',
    lead: 'Formal verification of software artifacts, deterministic simulation, and empirical testing for critical systems.'
  },
  opticalIntro: {
    title: 'Software correctness has no shortcuts.',
    subtitle:
      'From formal specifications and automata models to deterministic fault injection and partial-trace observability, every layer of a critical system must withstand scrutiny.'
  },
  domains: [
    {
      id: 'distributed',
      index: '01',
      kicker: '01 · Distributed Systems',
      title: 'Extreme transactional consistency.',
      summary:
        'Investigating isolation anomalies, consensus boundaries, and recovery guarantees in distributed databases through formal invariants and seeded deterministic simulation testing.',
      methods: ['Strict serializability', 'Deterministic simulation', 'Fault injection'],
      invariants: ['Linearizability', 'Quorum intersection', 'Crash recovery'],
      plateCode: ['TXN:01', 'SIM:SEED', 'QRM:n=5', 'LOG:SYNC', 'INV:OK'],
      glyph: 'fdb',
      mediaId: 'distributed'
    },
    {
      id: 'bioinformatics',
      index: '02',
      kicker: '02 · Bioinformatics',
      title: 'Digital twins and automata learning.',
      summary:
        'Modeling complex experimental and computational pipelines as state machines verified through digital twins, active and passive automata learning, and behavioral bisimulation.',
      methods: ['Digital twins', 'Active & passive learning', 'Bisimulation'],
      invariants: ['State conformance', 'Determinism', 'Trace equivalence'],
      plateCode: ['L*:Q=14', 'DFA:MIN', 'TWIN:Δ', 'BISIM:R', 'Σ*:OBS'],
      glyph: 'coalgebra',
      mediaId: 'bioinformatics'
    },
    {
      id: 'photonics',
      index: '03',
      kicker: '03 · Photonics',
      title: 'Observability from partial traces.',
      summary:
        'Developing trace-sampling disciplines and causal reconstruction methods for optical and laboratory control environments operating under continuous, high-rate telemetry streams.',
      methods: ['Partial trace sampling', 'Infinite streams', 'Causal graphs'],
      invariants: ['Temporal ordering', 'Bounded skew', 'Loss tolerance'],
      plateCode: ['SPAN:42', 'SKEW:ns', 'OPT:PH', 'STREAM', 'DAG:λ'],
      glyph: 'waveform',
      mediaId: 'photonics'
    },
    {
      id: 'cryptography',
      index: '04',
      kicker: '04 · Cryptography & Banking',
      title: 'Assurance for protocols, SDKs, and APIs.',
      summary:
        'Structuring formal contract checks and state-machine verification around cryptographic security protocols, client SDK integrations, and financial API boundaries.',
      methods: ['Protocol modeling', 'SDK/API contracts', 'Boundary testing'],
      invariants: ['Replay resistance', 'Key lifecycle', 'Schema soundness'],
      plateCode: ['TLS:FSM', 'SDK:ABI', 'KEY:ROT', 'NONCE', 'API:TYP'],
      glyph: 'prism',
      mediaId: 'cryptography'
    }
  ] satisfies DomainItem[],
  thesis: {
    statement:
      'Software systems fail along the seams between mathematical models, implementation code, and real operating environments. Diapsalmata approaches correctness by combining formal verification, adversarial simulation, and continuous empirical observation.',
    disciplines: [
      {
        label: 'Theory',
        value: 'Theoretical Computer Science'
      },
      {
        label: 'Proof',
        value: 'Formal Verification'
      },
      {
        label: 'Evidence',
        value: 'Empirical Systems Testing'
      }
    ]
  },
  capabilities: [
    {
      index: '01',
      domain: 'Distributed',
      title: 'Transactional Consistency Verification',
      summary:
        'Testing linearizability and serializability under network partitions, clock drift, and arbitrary crash-recovery interleavings.',
      glyph: 'fdb'
    },
    {
      index: '02',
      domain: 'Simulation',
      title: 'Deterministic Fault Execution',
      summary:
        'Reproducing rare distributed bugs from compact random seeds inside isolated virtualized clocks and network schedulers.',
      glyph: 'sim'
    },
    {
      index: '03',
      domain: 'Bioinformatics',
      title: 'Automata Learning & Digital Twins',
      summary:
        'Inferring behavioral state models from execution traces and active queries to detect drift between model and process.',
      glyph: 'coalgebra'
    },
    {
      index: '04',
      domain: 'Photonics',
      title: 'Partial-Trace Observability',
      summary:
        'Preserving causal structure and temporal invariants when full-fidelity capture across distributed streams is impractical.',
      glyph: 'stream'
    },
    {
      index: '05',
      domain: 'Cryptography',
      title: 'SDK, API & Protocol Assurance',
      summary:
        'Auditing integration state machines, schema boundaries, and cryptographic message flows across security-sensitive interfaces.',
      glyph: 'schema'
    }
  ] satisfies CapabilityCard[],
  pillars: [
    {
      index: '01',
      title: 'Formal Specification',
      summary:
        'Expressing safety, liveness, and equivalence properties in logic, coalgebras, and temporal models before code reaches critical paths.',
      artifact: 'Invariants · Temporal logic · Bisimulation'
    },
    {
      index: '02',
      title: 'Empirical Falsification',
      summary:
        'Searching aggressively for counterexamples through seeded deterministic simulation, property-based testing, and structured fault injection.',
      artifact: 'Deterministic seeds · Traces · Counterexamples'
    },
    {
      index: '03',
      title: 'Continuous Observability',
      summary:
        'Keeping running artifacts tethered to their models via partial-trace sampling, causal telemetry, and automated conformance checks.',
      artifact: 'Partial traces · Stream monitors · Schema diffs'
    }
  ] satisfies MethodologyPillar[],
  closing: {
    titleLine1: 'Approaching',
    titleLine2: 'correctness.',
    body: 'Explore the working laboratory archive—technical notes, formal research drafts, and systems engineering projects maintained in Chile.'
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

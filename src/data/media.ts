export type ShaderPreset =
  | 'spacetime'
  | 'photonics'
  | 'distributed'
  | 'bio'
  | 'crypto'
  | 'tomography';

export interface MediaSlotConfig {
  id: string;
  basename: string;
  shaderPreset: ShaderPreset;
  label: string;
  caption: string;
  telemetryCode: string;
}

export interface ResolvedMediaSlot extends MediaSlotConfig {
  mp4?: string;
  webm?: string;
  poster?: string;
  hasVideo: boolean;
}

export const heroSlides: MediaSlotConfig[] = [
  {
    id: 'hero-01',
    basename: 'hero-01',
    shaderPreset: 'spacetime',
    label: '01 · Spacetime & Computability',
    caption: 'Causal horizons, geodesics, and formal limits of computation.',
    telemetryCode: 'HORIZON · κ=0.88'
  },
  {
    id: 'hero-02',
    basename: 'hero-02',
    shaderPreset: 'photonics',
    label: '02 · Photonics & Telemetry',
    caption: 'Interferometric coherence and partial-trace reconstruction.',
    telemetryCode: 'PHASE Δ · 0.04ms'
  },
  {
    id: 'hero-03',
    basename: 'hero-03',
    shaderPreset: 'distributed',
    label: '03 · Distributed Consistency',
    caption: 'Transactional isolation under deterministic fault schedules.',
    telemetryCode: 'QUORUM · f < n/3'
  }
];

export const domainMedia: Record<string, MediaSlotConfig> = {
  distributed: {
    id: 'domain-distributed',
    basename: 'domain-distributed',
    shaderPreset: 'distributed',
    label: 'Distributed Systems',
    caption: 'Linearizability, strict serializability, and seeded fault simulation.',
    telemetryCode: 'INV · STRICT-SER'
  },
  bioinformatics: {
    id: 'domain-bio',
    basename: 'domain-bio',
    shaderPreset: 'bio',
    label: 'Bioinformatics',
    caption: 'Digital twins and active/passive automata learning for process models.',
    telemetryCode: 'EQUIV · M ≈ S'
  },
  photonics: {
    id: 'domain-photonics',
    basename: 'domain-photonics',
    shaderPreset: 'photonics',
    label: 'Photonics',
    caption: 'Partial-trace observability and infinite telemetry stream analysis.',
    telemetryCode: 'TRACE · σ → G'
  },
  cryptography: {
    id: 'domain-crypto',
    basename: 'domain-crypto',
    shaderPreset: 'crypto',
    label: 'Cryptography & Banking',
    caption: 'Formal assurance for cryptographic protocols, SDKs, and banking APIs.',
    telemetryCode: 'AUTH · ∀m ∈ Σ*'
  }
};

export const manifestoVisual: MediaSlotConfig = {
  id: 'manifesto-logic',
  basename: 'manifesto-logic',
  shaderPreset: 'tomography',
  label: 'Formal Tomography',
  caption: 'Phase-space inspection of state invariants under adversarial input.',
  telemetryCode: 'PROOF · ∎'
};

import type {
  AuthResponse,
  DashboardSummary,
  TropelsPage,
  Tropel,
  SignalFeedResponse,
  Signal,
  SectorsResponse,
  SectorStoryResponse,
  User,
} from '../types';

// ─── Mock User ────────────────────────────────────────────────────────────────
export const MOCK_USER: User = {
  id: 'usr_demo',
  displayName: 'Demo Operator',
  email: 'operator@tuckersoft.com',
  teamCode: 'TEAM-001',
  role: 'OPERATOR',
};

export const MOCK_AUTH: AuthResponse = {
  token: 'mock-jwt-token',
  expiresAt: '2099-01-01T00:00:00Z',
  user: MOCK_USER,
};

// ─── Mock Dashboard ───────────────────────────────────────────────────────────
export const MOCK_DASHBOARD: DashboardSummary = {
  totalTropels: 120,
  criticalTropels: 14,
  openSignals: 83,
  sectorStabilityAvg: 68,
  signalsBySeverity: { LEVE: 210, MODERADO: 190, GRAVE: 120, CRITICO: 80 },
  generatedAt: new Date().toISOString(),
};

// ─── Mock Tropels ─────────────────────────────────────────────────────────────
const NAMES = ['Pixelín', 'Chispón', 'Grumete', 'Dormilux', 'Glitchero', 'Blobby', 'Mutarín', 'Fulguro', 'Caotix', 'Vivazo'];
const SPECIES = ['BLOBITO', 'CHISPA', 'GRUNON', 'DORMILON', 'GLITCHY'] as const;
const VITAL_STATES = ['ESTABLE', 'HAMBRIENTO', 'AGITADO', 'MUTANDO', 'CRITICO'] as const;
const SECTORS = [
  { id: 'sec_001', name: 'Bosque Norte', sectorCode: 'SEC-01' },
  { id: 'sec_002', name: 'Cueva Neón', sectorCode: 'SEC-02' },
  { id: 'sec_003', name: 'Acuario Nube', sectorCode: 'SEC-03' },
  { id: 'sec_004', name: 'Arcade Retro', sectorCode: 'SEC-04' },
];

export function makeMockTropels(count = 120): Tropel[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `trp_${String(i + 1).padStart(3, '0')}`,
    name: `${NAMES[i % NAMES.length]} ${i + 1}`,
    species: SPECIES[i % SPECIES.length],
    vitalState: VITAL_STATES[i % VITAL_STATES.length],
    energyLevel: 20 + (i * 37) % 80,
    chaosIndex: (i * 13) % 100,
    mutationStage: (i % 5) + 1,
    guardianName: ['Ada', 'Turing', 'Grace', 'Linus', 'Matz'][i % 5],
    sector: SECTORS[i % SECTORS.length],
    createdAt: new Date(Date.now() - i * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - i * 1800000).toISOString(),
  }));
}

const ALL_TROPELS = makeMockTropels(120);

export function getMockTropelsPage(page: number, size: number): TropelsPage {
  const start = page * size;
  return {
    content: ALL_TROPELS.slice(start, start + size),
    totalElements: ALL_TROPELS.length,
    totalPages: Math.ceil(ALL_TROPELS.length / size),
    currentPage: page,
    size,
  };
}

export function getMockTropel(id: string): Tropel {
  return ALL_TROPELS.find((t) => t.id === id) ?? ALL_TROPELS[0];
}

// ─── Mock Signals ─────────────────────────────────────────────────────────────
const SIGNAL_TYPES = ['HAMBRE', 'ABANDONO', 'MUTACION', 'FUGA', 'CONFLICTO', 'REPRODUCCION_MASIVA', 'SENAL_CORRUPTA'] as const;
const SEVERITIES = ['LEVE', 'MODERADO', 'GRAVE', 'CRITICO'] as const;
const STATUSES = ['RECIBIDA', 'PROCESANDO', 'ATENDIDA'] as const;
const RAW_CONTENTS = [
  'Patrón de energía por debajo del umbral crítico',
  'El Tropel no responde a estímulos normales',
  'Anomalía genética detectada en el núcleo digital',
  'Tropel ha cruzado el perímetro del sector',
  'Interacción agresiva con otra unidad detectada',
  'Reproducción masiva no autorizada en progreso',
  'Señal corrupta: datos no interpretables',
];

export function makeMockSignals(count = 80): Signal[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `sig_${String(i + 1).padStart(3, '0')}`,
    signalType: SIGNAL_TYPES[i % SIGNAL_TYPES.length],
    severity: SEVERITIES[i % SEVERITIES.length],
    status: STATUSES[i % STATUSES.length],
    rawContent: RAW_CONTENTS[i % RAW_CONTENTS.length],
    tropel: {
      id: ALL_TROPELS[i % ALL_TROPELS.length].id,
      name: ALL_TROPELS[i % ALL_TROPELS.length].name,
      species: ALL_TROPELS[i % ALL_TROPELS.length].species,
    },
    createdAt: new Date(Date.now() - i * 1200000).toISOString(),
    updatedAt: new Date(Date.now() - i * 600000).toISOString(),
  }));
}

const ALL_SIGNALS = makeMockSignals(80);

export function getMockSignalFeed(cursor: string | null, limit: number): SignalFeedResponse {
  const PAGE_SIZE = limit;
  const page = cursor ? parseInt(cursor.replace('cursor_', ''), 10) : 0;
  const start = page * PAGE_SIZE;
  const items = ALL_SIGNALS.slice(start, start + PAGE_SIZE);
  const nextPage = page + 1;
  const hasMore = start + PAGE_SIZE < ALL_SIGNALS.length;
  return {
    items,
    nextCursor: hasMore ? `cursor_${nextPage}` : null,
    hasMore,
    totalEstimate: ALL_SIGNALS.length,
  };
}

export function getMockSignal(id: string): Signal {
  return ALL_SIGNALS.find((s) => s.id === id) ?? ALL_SIGNALS[0];
}

// ─── Mock Sectors ─────────────────────────────────────────────────────────────
const CLIMATES = ['PIXEL_FOREST', 'NEON_CAVE', 'CLOUD_AQUARIUM', 'RETRO_ARCADE'] as const;
const SECTOR_NAMES = [
  'Bosque Norte', 'Cueva Neón', 'Acuario Nube', 'Arcade Retro',
  'Valle Digital', 'Montaña Pixel', 'Lago Eléctrico', 'Desierto Glitch',
  'Selva Binary', 'Tundra Láser', 'Caverna Eco', 'Pradera Cuántica',
];

const ALL_SECTORS = SECTOR_NAMES.map((name, i) => ({
  id: `sec_${String(i + 1).padStart(3, '0')}`,
  sectorCode: `SEC-${String(i + 1).padStart(2, '0')}`,
  name,
  climate: CLIMATES[i % CLIMATES.length],
  capacity: 20,
  currentLoad: 5 + (i * 3) % 16,
  stabilityLevel: 30 + (i * 7) % 65,
}));

export const MOCK_SECTORS: SectorsResponse = { items: ALL_SECTORS };

// ─── Mock Story ───────────────────────────────────────────────────────────────
const STAGE_TITLES = [
  'Primer pulso', 'La tormenta llega', 'Caos en el núcleo',
  'El gran colapso', 'Señales de vida', 'Reorganización',
  'Nueva estabilidad', 'El amanecer digital',
];
const STAGE_NARRATIVES = [
  'La actividad despierta entre píxeles verdes. Los primeros Tropeles emergen tímidamente del sustrato digital.',
  'Una ola de señales anómalas sacude el sector. Los guardianes alertan al centro de control.',
  'El índice de caos supera los límites seguros. Las criaturas responden con comportamientos erráticos.',
  'El sistema colapsa momentáneamente. La oscuridad digital envuelve el sector durante ciclos eternos.',
  'Pequeñas chispas de orden reaparecen. Los Tropeles más resilientes comienzan a reagruparse.',
  'Los guardianes implementan protocolos de emergencia. La reorganización toma forma lentamente.',
  'El sector recupera su ritmo. La estabilidad florece en los rincones más afectados.',
  'Un nuevo amanecer pixelado ilumina el sector. El ciclo se completa, listo para comenzar de nuevo.',
];
const COLOR_TOKENS = ['emerald', 'violet', 'rose', 'orange', 'sky', 'indigo', 'teal', 'amber'];
const DOMINANT_EVENTS = ['HAMBRE', 'ABANDONO', 'MUTACION', 'FUGA', 'CONFLICTO', 'REPRODUCCION_MASIVA', 'SENAL_CORRUPTA', 'HAMBRE'] as const;

export function getMockStory(sectorId: string): SectorStoryResponse {
  const sector = ALL_SECTORS.find((s) => s.id === sectorId) ?? ALL_SECTORS[0];
  return {
    sector: { id: sector.id, name: sector.name, climate: sector.climate },
    stages: Array.from({ length: 8 }, (_, i) => ({
      id: `stage_${sectorId}_${i}`,
      order: i,
      title: STAGE_TITLES[i],
      narrative: STAGE_NARRATIVES[i],
      dominantEvent: DOMINANT_EVENTS[i],
      metrics: {
        stability: 20 + (i * 9) % 75,
        energy: 30 + (i * 11) % 70,
        alerts: (i * 3) % 15,
      },
      assetKey: `${sector.climate.toLowerCase()}-stage-${i}`,
      colorToken: COLOR_TOKENS[i],
      progress: i / 7,
    })),
  };
}

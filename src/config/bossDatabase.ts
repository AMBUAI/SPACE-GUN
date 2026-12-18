import { GAME_CONFIG } from './gameConfig';

export type BossBriefingKey = 'OCTA_842' | 'BB_55' | 'FINAL_BOSS';

export interface BossBriefingLine {
  id: string;
  text: string;
  durationMs: number;
  staticDip?: boolean;
}

export interface BossIntelligenceEntry {
  id: BossBriefingKey;
  slotLabel: string;
  designation: string | null; // null for Boss 3 (strictly unnamed / unidentified)
  displayName: string;
  perimeterLabel: string;
  healthHp: number;
  encounterMeters: number;
  accent: 'purple' | 'slate' | 'green';
  appearanceSummary: string;
  attackSummary: string;
  behaviorSummary: string;
  observations: string[];
  revealBadge: string;
  revealHeadline: string;
  intelHeadline: string;
  commanderTone: 'authoritative' | 'tactical' | 'urgent';
  buildRevealLines: (pilotName: string) => BossBriefingLine[];
  buildBriefingLines: (pilotName: string) => BossBriefingLine[];
}

export const BOSS_INTELLIGENCE_DB: Record<BossBriefingKey, BossIntelligenceEntry> = {
  OCTA_842: {
    id: 'OCTA_842',
    slotLabel: 'Boss 01',
    designation: GAME_CONFIG.BOSS_NAME,
    displayName: GAME_CONFIG.BOSS_NAME,
    perimeterLabel: '3.5 km Perimeter',
    healthHp: GAME_CONFIG.BOSS_MAX_HP,
    encounterMeters: GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS,
    accent: 'purple',
    appearanceSummary:
      'Large armored mechanical octopus entity with glowing orange core, articulated tentacles, and purple plasma orbs.',
    attackSummary: `Tentacles every ${GAME_CONFIG.BOSS_TENTACLE_INTERVAL_SEC}s · Cosmic bubbles every ${GAME_CONFIG.BOSS_BUBBLE_INTERVAL_SEC}s · 2 minions per 20 HP lost`,
    behaviorSummary: 'Holds upper containment sector; launches periodic tentacle sweeps and bubble volleys.',
    observations: [
      `Tentacle sweeps triggered every ${GAME_CONFIG.BOSS_TENTACLE_INTERVAL_SEC} seconds.`,
      `Cosmic bubble volleys every ${GAME_CONFIG.BOSS_BUBBLE_INTERVAL_SEC} seconds (destructible in 1 hit).`,
      `Spawns ${GAME_CONFIG.BOSS_MINIONS_PER_THRESHOLD} small one-hit octopus minions per 20 HP lost.`,
    ],
    revealBadge: 'PERIMETER BREACH · 3,500 M',
    revealHeadline: GAME_CONFIG.BOSS_NAME,
    intelHeadline: 'Target Dossier · OCTA-842',
    commanderTone: 'authoritative',
    buildRevealLines: (pilotName) => [
      {
        id: 'octa-reveal-1',
        text: `${pilotName}, telemetry confirms perimeter breach at 3,500 meters. Visual lock acquired on target OCTA-842.`,
        durationMs: 4200,
      },
    ],
    buildBriefingLines: (pilotName) => [
      {
        id: 'octa-intel-1',
        text: `Commander briefing for ${pilotName}: OCTA-842 holds ${GAME_CONFIG.BOSS_MAX_HP} HP. Watch for sweeping tentacle strikes every ${GAME_CONFIG.BOSS_TENTACLE_INTERVAL_SEC} seconds.`,
        durationMs: 4500,
      },
      {
        id: 'octa-intel-2',
        text: `Cosmic bubbles launch every ${GAME_CONFIG.BOSS_BUBBLE_INTERVAL_SEC} seconds—one shot clears them. Eliminate the two small octopuses spawned each time it drops 20 HP.`,
        durationMs: 4900,
        staticDip: true,
      },
    ],
  },

  BB_55: {
    id: 'BB_55',
    slotLabel: 'Boss 02',
    designation: GAME_CONFIG.BB55_NAME,
    displayName: GAME_CONFIG.BB55_NAME,
    perimeterLabel: '5.5 km Perimeter',
    healthHp: GAME_CONFIG.BB55_MAX_HP,
    encounterMeters: GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS,
    accent: 'slate',
    appearanceSummary:
      'Obsidian-armored humanoid with glowing violet visor and seams gliding backward across space in a continuous moonwalk.',
    attackSummary: 'No known offensive attacks or defensive abilities',
    behaviorSummary: `Splits roughly every ${GAME_CONFIG.BB55_CLONE_INTERVAL_SEC}s into 3 figures: 1 real body and 2 one-hit clones.`,
    observations: [
      'Continuous backward moonwalk locomotion across the arena.',
      `Splits roughly every ${GAME_CONFIG.BB55_CLONE_INTERVAL_SEC} seconds, creating 2 copies alongside 1 real body.`,
      'Never attacks or defends; identify the real body to inflict damage.',
    ],
    revealBadge: 'PERIMETER BREACH · 5,500 M',
    revealHeadline: GAME_CONFIG.BB55_NAME,
    intelHeadline: 'Target Dossier · BB-55',
    commanderTone: 'tactical',
    buildRevealLines: (pilotName) => [
      {
        id: 'bb55-reveal-1',
        text: `${pilotName}, sector alert at 5,500 meters. An obsidian-armored humanoid with a glowing violet visor is gliding backward across open space—database confirms designation BB-55.`,
        durationMs: 4500,
      },
    ],
    buildBriefingLines: (pilotName) => [
      {
        id: 'bb55-intel-1',
        text: `Read telemetry carefully, ${pilotName}. BB-55 carries ${GAME_CONFIG.BB55_MAX_HP} HP and has no known offensive attacks or defensive abilities.`,
        durationMs: 4600,
      },
      {
        id: 'bb55-intel-2',
        text: `Every ${GAME_CONFIG.BB55_CLONE_INTERVAL_SEC} seconds it splits into three entities—one real body and two one-hit clones. Don't waste ammo on decoys; verify the real target first.`,
        durationMs: 5100,
        staticDip: true,
      },
    ],
  },

  FINAL_BOSS: {
    id: 'FINAL_BOSS',
    slotLabel: 'Boss 03',
    designation: null,
    displayName: 'Identity: Unknown',
    perimeterLabel: '8.0 km Perimeter',
    healthHp: GAME_CONFIG.FINAL_BOSS_MAX_HP,
    encounterMeters: GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS,
    accent: 'green',
    appearanceSummary:
      'Gigantic Vantablack serpentine entity that absorbs light, marked only by intensely glowing green eyes.',
    attackSummary: `Alternates unpredictably every ${GAME_CONFIG.FINAL_BOSS_ATTACK_MIN_INTERVAL_SEC}-${GAME_CONFIG.FINAL_BOSS_ATTACK_MAX_INTERVAL_SEC}s between twin green eye laser beams and 5-spike green barrages`,
    behaviorSummary: 'Head anchors at arena center; alternates eye beams and 5-spike volleys toward last pilot coordinates.',
    observations: [
      'Light-absorbing black serpentine entity; no designation recorded.',
      'Head anchors at the center of the containment sector.',
      `Fires every ${GAME_CONFIG.FINAL_BOSS_ATTACK_MIN_INTERVAL_SEC}-${GAME_CONFIG.FINAL_BOSS_ATTACK_MAX_INTERVAL_SEC} seconds, randomizing between twin green eye laser beams and 5-spike green volleys.`,
    ],
    revealBadge: 'UNCLASSIFIED CONTACT · 8,000 M',
    revealHeadline: 'Unidentified Entity',
    intelHeadline: 'Threat Assessment · No Record on File',
    commanderTone: 'urgent',
    buildRevealLines: (pilotName) => [
      {
        id: 'final-reveal-1',
        text: `${pilotName}, urgent priority! At 8,000 meters a massive pitch-black serpent with glowing green eyes just filled the sector—there is no name or record in our database!`,
        durationMs: 4900,
        staticDip: true,
      },
    ],
    buildBriefingLines: (pilotName) => [
      {
        id: 'final-intel-1',
        text: `Stay sharp, ${pilotName}. We have zero classification on this entity—only a massive ${GAME_CONFIG.FINAL_BOSS_MAX_HP} HP reading as it anchors at the center.`,
        durationMs: 4700,
      },
      {
        id: 'final-intel-2',
        text: `Sensors track two randomized attacks every ${GAME_CONFIG.FINAL_BOSS_ATTACK_MIN_INTERVAL_SEC} to ${GAME_CONFIG.FINAL_BOSS_ATTACK_MAX_INTERVAL_SEC} seconds: twin green eye laser beams or 5-spike green volleys aimed at your last position. Keep moving and engage!`,
        durationMs: 5400,
        staticDip: true,
      },
    ],
  },
};

export const BOSS_INTELLIGENCE_LIST: BossIntelligenceEntry[] = [
  BOSS_INTELLIGENCE_DB.OCTA_842,
  BOSS_INTELLIGENCE_DB.BB_55,
  BOSS_INTELLIGENCE_DB.FINAL_BOSS,
];

// Strict domain models for Cloud9 Modular Fearless Draft Studio
// Structured with JetBrains WebStorm TypeScript inspections enabled

export type Role = 'Top' | 'Jungle' | 'Mid' | 'ADC' | 'Support';

export type DamageType = 'AD' | 'AP' | 'Mixed';

export type Side = 'blue' | 'red';

export type SlotKind = 'ban' | 'pick';

export type SeriesFormat = 'BO3' | 'BO5';

export type ModuleId = 'draftBoard' | 'championPool' | 'analysis' | 'series';

export interface Champion {
  id: string;
  name: string;
  title: string;
  roles: Role[];
  damageType: DamageType;
  isFrontline: boolean;
  hasEngage: boolean;
  counters: string[];
  strongAgainst: string[];
  imageUrl: string;
}

export interface GameDraft {
  gameNumber: number;
  blueBans: (string | null)[];
  redBans: (string | null)[];
  bluePicks: (string | null)[];
  redPicks: (string | null)[];
}

export interface ActiveSlot {
  side: Side;
  kind: SlotKind;
  index: number;
}

export interface ModuleConfig {
  id: ModuleId;
  label: string;
  visible: boolean;
}

export interface FearlessLockInfo {
  championId: string;
  gameNumber: number;
  side: Side;
}

export interface DraftState {
  format: SeriesFormat;
  activeGameIndex: number;
  games: GameDraft[];
  activeSlot: ActiveSlot;
  modules: ModuleConfig[];
}

export interface TeamAnalysis {
  adCount: number;
  apCount: number;
  mixedCount: number;
  frontlineCount: number;
  engageCount: number;
  warnings: string[];
  strengths: string[];
}

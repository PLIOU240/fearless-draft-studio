// State management choice: React useReducer + Context (zero external state library overhead,
// exhaustive TypeScript discriminated unions, and deterministic localStorage persistence).

import React, { createContext, useContext, useEffect, useReducer } from 'react';
import {
  ActiveSlot,
  DraftState,
  FearlessLockInfo,
  GameDraft,
  ModuleConfig,
  ModuleId,
  SeriesFormat,
  Side,
  SlotKind,
} from '../types';

const LAYOUT_STORAGE_KEY = 'c9_fearless_layout_v1';
const SERIES_STORAGE_KEY = 'c9_fearless_series_v1';

export const DEFAULT_MODULES: ModuleConfig[] = [
  { id: 'draftBoard', label: 'Draft Board', visible: true },
  { id: 'championPool', label: 'Champion Pool', visible: true },
  { id: 'analysis', label: 'Comp & Counter Analysis', visible: true },
  { id: 'series', label: 'Series & Fearless Log', visible: true },
];

export const DRAFT_SEQUENCE: ActiveSlot[] = [
  // Ban Phase 1
  { side: 'blue', kind: 'ban', index: 0 },
  { side: 'red', kind: 'ban', index: 0 },
  { side: 'blue', kind: 'ban', index: 1 },
  { side: 'red', kind: 'ban', index: 1 },
  { side: 'blue', kind: 'ban', index: 2 },
  { side: 'red', kind: 'ban', index: 2 },
  // Pick Phase 1
  { side: 'blue', kind: 'pick', index: 0 },
  { side: 'red', kind: 'pick', index: 0 },
  { side: 'red', kind: 'pick', index: 1 },
  { side: 'blue', kind: 'pick', index: 1 },
  { side: 'blue', kind: 'pick', index: 2 },
  { side: 'red', kind: 'pick', index: 2 },
  // Ban Phase 2
  { side: 'red', kind: 'ban', index: 3 },
  { side: 'blue', kind: 'ban', index: 3 },
  { side: 'red', kind: 'ban', index: 4 },
  { side: 'blue', kind: 'ban', index: 4 },
  // Pick Phase 2
  { side: 'red', kind: 'pick', index: 3 },
  { side: 'blue', kind: 'pick', index: 3 },
  { side: 'blue', kind: 'pick', index: 4 },
  { side: 'red', kind: 'pick', index: 4 },
];

export function createEmptyGame(gameNumber: number): GameDraft {
  return {
    gameNumber,
    blueBans: [null, null, null, null, null],
    redBans: [null, null, null, null, null],
    bluePicks: [null, null, null, null, null],
    redPicks: [null, null, null, null, null],
  };
}

function getSlotValue(game: GameDraft, slot: ActiveSlot): string | null {
  if (slot.side === 'blue' && slot.kind === 'ban') return game.blueBans[slot.index] ?? null;
  if (slot.side === 'red' && slot.kind === 'ban') return game.redBans[slot.index] ?? null;
  if (slot.side === 'blue' && slot.kind === 'pick') return game.bluePicks[slot.index] ?? null;
  return game.redPicks[slot.index] ?? null;
}

function setSlotValue(game: GameDraft, slot: ActiveSlot, championId: string | null): GameDraft {
  const next: GameDraft = {
    gameNumber: game.gameNumber,
    blueBans: [...game.blueBans],
    redBans: [...game.redBans],
    bluePicks: [...game.bluePicks],
    redPicks: [...game.redPicks],
  };
  if (slot.side === 'blue' && slot.kind === 'ban') next.blueBans[slot.index] = championId;
  else if (slot.side === 'red' && slot.kind === 'ban') next.redBans[slot.index] = championId;
  else if (slot.side === 'blue' && slot.kind === 'pick') next.bluePicks[slot.index] = championId;
  else next.redPicks[slot.index] = championId;
  return next;
}

function findNextEmptySlot(game: GameDraft, current: ActiveSlot): ActiveSlot {
  const startIdx = DRAFT_SEQUENCE.findIndex(
    (s) => s.side === current.side && s.kind === current.kind && s.index === current.index,
  );
  const ordered =
    startIdx >= 0
      ? [...DRAFT_SEQUENCE.slice(startIdx + 1), ...DRAFT_SEQUENCE.slice(0, startIdx + 1)]
      : DRAFT_SEQUENCE;

  for (const candidate of ordered) {
    if (getSlotValue(game, candidate) === null) {
      return candidate;
    }
  }
  return current;
}

/**
 * Fearless Draft Lockout:
 * Every champion picked by EITHER team in any earlier game (gameIndex < activeGameIndex)
 * is locked out for the current game.
 */
export function getFearlessLocks(
  games: GameDraft[],
  activeGameIndex: number,
): Map<string, FearlessLockInfo> {
  const locks = new Map<string, FearlessLockInfo>();
  for (let i = 0; i < activeGameIndex; i += 1) {
    const g = games[i];
    if (!g) continue;
    for (const champId of g.bluePicks) {
      if (champId && !locks.has(champId)) {
        locks.set(champId, { championId: champId, gameNumber: g.gameNumber, side: 'blue' });
      }
    }
    for (const champId of g.redPicks) {
      if (champId && !locks.has(champId)) {
        locks.set(champId, { championId: champId, gameNumber: g.gameNumber, side: 'red' });
      }
    }
  }
  return locks;
}

export function getCurrentGameUsedMap(game: GameDraft): Map<string, { side: Side; kind: SlotKind }> {
  const used = new Map<string, { side: Side; kind: SlotKind }>();
  for (const id of game.blueBans) if (id) used.set(id, { side: 'blue', kind: 'ban' });
  for (const id of game.redBans) if (id) used.set(id, { side: 'red', kind: 'ban' });
  for (const id of game.bluePicks) if (id) used.set(id, { side: 'blue', kind: 'pick' });
  for (const id of game.redPicks) if (id) used.set(id, { side: 'red', kind: 'pick' });
  return used;
}

function loadSavedModules(): ModuleConfig[] {
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return DEFAULT_MODULES;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_MODULES;

    const validIds = new Set<ModuleId>(['draftBoard', 'championPool', 'analysis', 'series']);
    const result: ModuleConfig[] = [];
    const seen = new Set<ModuleId>();

    for (const item of parsed) {
      if (
        typeof item === 'object' &&
        item !== null &&
        'id' in item &&
        'visible' in item &&
        typeof item.id === 'string' &&
        validIds.has(item.id as ModuleId) &&
        typeof item.visible === 'boolean' &&
        !seen.has(item.id as ModuleId)
      ) {
        const modId = item.id as ModuleId;
        const def = DEFAULT_MODULES.find((m) => m.id === modId);
        if (def) {
          seen.add(modId);
          result.push({ id: modId, label: def.label, visible: item.visible });
        }
      }
    }

    for (const def of DEFAULT_MODULES) {
      if (!seen.has(def.id)) result.push(def);
    }
    return result;
  } catch {
    return DEFAULT_MODULES;
  }
}

function loadInitialState(): DraftState {
  const modules = loadSavedModules();
  const fallbackState: DraftState = {
    format: 'BO3',
    activeGameIndex: 0,
    games: [createEmptyGame(1), createEmptyGame(2), createEmptyGame(3)],
    activeSlot: DRAFT_SEQUENCE[0],
    modules,
  };

  try {
    const raw = window.localStorage.getItem(SERIES_STORAGE_KEY);
    if (!raw) return fallbackState;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return fallbackState;
    const rec = parsed as Record<string, unknown>;
    const format: SeriesFormat = rec.format === 'BO5' ? 'BO5' : 'BO3';
    const expectedCount = format === 'BO5' ? 5 : 3;
    const games = Array.isArray(rec.games) && rec.games.length === expectedCount
      ? (rec.games as GameDraft[])
      : Array.from({ length: expectedCount }, (_, idx) => createEmptyGame(idx + 1));
    const activeGameIndex =
      typeof rec.activeGameIndex === 'number' &&
      rec.activeGameIndex >= 0 &&
      rec.activeGameIndex < expectedCount
        ? rec.activeGameIndex
        : 0;

    return {
      format,
      activeGameIndex,
      games,
      activeSlot: findNextEmptySlot(games[activeGameIndex], DRAFT_SEQUENCE[0]),
      modules,
    };
  } catch {
    return fallbackState;
  }
}

export type DraftAction =
  | { type: 'SET_FORMAT'; format: SeriesFormat }
  | { type: 'SET_ACTIVE_GAME'; index: number }
  | { type: 'SET_ACTIVE_SLOT'; slot: ActiveSlot }
  | { type: 'ASSIGN_CHAMPION'; championId: string }
  | { type: 'CLEAR_SLOT'; slot: ActiveSlot }
  | { type: 'CLEAR_CURRENT_GAME' }
  | { type: 'RESET_SERIES' }
  | { type: 'TOGGLE_MODULE'; id: ModuleId }
  | { type: 'REORDER_MODULES'; sourceId: ModuleId; targetId: ModuleId }
  | { type: 'RESET_LAYOUT' };

function draftReducer(state: DraftState, action: DraftAction): DraftState {
  switch (action.type) {
    case 'SET_FORMAT': {
      const targetLen = action.format === 'BO5' ? 5 : 3;
      const nextGames = Array.from({ length: targetLen }, (_, idx) =>
        state.games[idx] ? { ...state.games[idx], gameNumber: idx + 1 } : createEmptyGame(idx + 1),
      );
      const nextIndex = Math.min(state.activeGameIndex, targetLen - 1);
      return {
        ...state,
        format: action.format,
        games: nextGames,
        activeGameIndex: nextIndex,
        activeSlot: findNextEmptySlot(nextGames[nextIndex], DRAFT_SEQUENCE[0]),
      };
    }

    case 'SET_ACTIVE_GAME': {
      if (action.index < 0 || action.index >= state.games.length) return state;
      return {
        ...state,
        activeGameIndex: action.index,
        activeSlot: findNextEmptySlot(state.games[action.index], DRAFT_SEQUENCE[0]),
      };
    }

    case 'SET_ACTIVE_SLOT':
      return { ...state, activeSlot: action.slot };

    case 'ASSIGN_CHAMPION': {
      const currentGame = state.games[state.activeGameIndex];
      if (!currentGame) return state;

      const fearlessLocks = getFearlessLocks(state.games, state.activeGameIndex);
      if (fearlessLocks.has(action.championId)) {
        return state;
      }

      const usedInGame = getCurrentGameUsedMap(currentGame);
      if (usedInGame.has(action.championId)) {
        return state;
      }

      const updatedGame = setSlotValue(currentGame, state.activeSlot, action.championId);
      const nextGames = state.games.map((g, idx) =>
        idx === state.activeGameIndex ? updatedGame : g,
      );

      return {
        ...state,
        games: nextGames,
        activeSlot: findNextEmptySlot(updatedGame, state.activeSlot),
      };
    }

    case 'CLEAR_SLOT': {
      const currentGame = state.games[state.activeGameIndex];
      if (!currentGame) return state;
      const updatedGame = setSlotValue(currentGame, action.slot, null);
      const nextGames = state.games.map((g, idx) =>
        idx === state.activeGameIndex ? updatedGame : g,
      );
      return {
        ...state,
        games: nextGames,
        activeSlot: action.slot,
      };
    }

    case 'CLEAR_CURRENT_GAME': {
      const empty = createEmptyGame(state.activeGameIndex + 1);
      const nextGames = state.games.map((g, idx) =>
        idx === state.activeGameIndex ? empty : g,
      );
      return {
        ...state,
        games: nextGames,
        activeSlot: DRAFT_SEQUENCE[0],
      };
    }

    case 'RESET_SERIES': {
      const count = state.format === 'BO5' ? 5 : 3;
      const nextGames = Array.from({ length: count }, (_, idx) => createEmptyGame(idx + 1));
      return {
        ...state,
        activeGameIndex: 0,
        games: nextGames,
        activeSlot: DRAFT_SEQUENCE[0],
      };
    }

    case 'TOGGLE_MODULE': {
      const nextModules = state.modules.map((m) =>
        m.id === action.id ? { ...m, visible: !m.visible } : m,
      );
      return { ...state, modules: nextModules };
    }

    case 'REORDER_MODULES': {
      if (action.sourceId === action.targetId) return state;
      const srcIdx = state.modules.findIndex((m) => m.id === action.sourceId);
      const tgtIdx = state.modules.findIndex((m) => m.id === action.targetId);
      if (srcIdx < 0 || tgtIdx < 0) return state;
      const nextModules = [...state.modules];
      const [moved] = nextModules.splice(srcIdx, 1);
      nextModules.splice(tgtIdx, 0, moved);
      return { ...state, modules: nextModules };
    }

    case 'RESET_LAYOUT':
      return { ...state, modules: DEFAULT_MODULES };
  }
}

interface DraftContextValue {
  state: DraftState;
  dispatch: React.Dispatch<DraftAction>;
}

const DraftContext = createContext<DraftContextValue | null>(null);

export function DraftProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [state, dispatch] = useReducer(draftReducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(state.modules));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state.modules]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SERIES_STORAGE_KEY,
        JSON.stringify({
          format: state.format,
          activeGameIndex: state.activeGameIndex,
          games: state.games,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [state.format, state.activeGameIndex, state.games]);

  return React.createElement(DraftContext.Provider, { value: { state, dispatch } }, children);
}

export function useDraftStore(): DraftContextValue {
  const ctx = useContext(DraftContext);
  if (!ctx) {
    throw new Error('useDraftStore must be used inside DraftProvider');
  }
  return ctx;
}

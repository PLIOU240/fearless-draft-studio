// Series Manager: BO3/BO5 switcher, Game selector, Fearless Lockout Vault, and Reset Series
import { useMemo } from 'react';
import { Champion, FearlessLockInfo } from '../types';
import { getFearlessLocks, useDraftStore } from '../store/draftStore';

interface SeriesPanelProps {
  championMap: Map<string, Champion>;
}

export function SeriesPanel({ championMap }: SeriesPanelProps) {
  const { state, dispatch } = useDraftStore();

  const locks = useMemo(
    () => getFearlessLocks(state.games, state.activeGameIndex),
    [state.games, state.activeGameIndex],
  );

  const groupedByGame = useMemo(() => {
    const map = new Map<number, FearlessLockInfo[]>();
    for (const info of locks.values()) {
      const list = map.get(info.gameNumber) ?? [];
      list.push(info);
      map.set(info.gameNumber, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [locks]);

  return (
    <div className="series-panel">
      <div className="series-toolbar">
        <div className="format-toggle" role="group" aria-label="Series format">
          <button
            type="button"
            className={`btn btn--sm ${state.format === 'BO3' ? 'btn--primary' : 'btn--ghost'}`}
            onClick={() => dispatch({ type: 'SET_FORMAT', format: 'BO3' })}
          >
            BO3
          </button>
          <button
            type="button"
            className={`btn btn--sm ${state.format === 'BO5' ? 'btn--primary' : 'btn--ghost'}`}
            onClick={() => dispatch({ type: 'SET_FORMAT', format: 'BO5' })}
          >
            BO5
          </button>
        </div>

        <button
          type="button"
          className="btn btn--sm btn--danger"
          onClick={() => dispatch({ type: 'RESET_SERIES' })}
        >
          Reset Series
        </button>
      </div>

      <div className="game-tabs">
        {state.games.map((g, idx) => {
          const picksCount =
            g.bluePicks.filter(Boolean).length + g.redPicks.filter(Boolean).length;
          return (
            <button
              key={g.gameNumber}
              type="button"
              className={`game-tab ${idx === state.activeGameIndex ? 'game-tab--active' : ''}`}
              onClick={() => dispatch({ type: 'SET_ACTIVE_GAME', index: idx })}
            >
              <span>Game {g.gameNumber}</span>
              <span className="game-tab__count">{picksCount}/10</span>
            </button>
          );
        })}
      </div>

      <div className="fearless-vault">
        <div className="vault-header">
          <strong>Fearless Lockout Pool (Game {state.activeGameIndex + 1})</strong>
          <span className="vault-count">{locks.size} locked</span>
        </div>

        {groupedByGame.length === 0 ? (
          <p className="muted-text">
            No champions locked yet. Pick champions in Game 1, then switch to Game 2+ to see
            automatic Fearless Draft lockouts.
          </p>
        ) : (
          <div className="vault-groups">
            {groupedByGame.map(([gameNum, items]) => (
              <div key={gameNum} className="vault-group">
                <div className="vault-group__title">Locked from Game {gameNum}</div>
                <div className="vault-chips">
                  {items.map((item) => {
                    const champ = championMap.get(item.championId);
                    return (
                      <span
                        key={item.championId}
                        className={`lock-chip lock-chip--${item.side}`}
                      >
                        {champ ? champ.name : item.championId}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

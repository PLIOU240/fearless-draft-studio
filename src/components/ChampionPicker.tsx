// Champion Pool with search, role filtering, Fearless lockout badges, and offline avatar fallback
import { useMemo, useState } from 'react';
import { Champion, Role } from '../types';
import {
  getCurrentGameUsedMap,
  getFearlessLocks,
  useDraftStore,
} from '../store/draftStore';

interface ChampionPickerProps {
  champions: Champion[];
  dataSource: 'ddragon' | 'fallback';
  version: string;
}

const ROLE_FILTERS: Array<'All' | Role> = ['All', 'Top', 'Jungle', 'Mid', 'ADC', 'Support'];

export function ChampionPicker({ champions, dataSource, version }: ChampionPickerProps) {
  const { state, dispatch } = useDraftStore();
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | Role>('All');
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  const currentGame = state.games[state.activeGameIndex];
  const fearlessLocks = useMemo(
    () => getFearlessLocks(state.games, state.activeGameIndex),
    [state.games, state.activeGameIndex],
  );
  const usedInGame = useMemo(() => getCurrentGameUsedMap(currentGame), [currentGame]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return champions.filter((champ) => {
      const matchesRole = roleFilter === 'All' || champ.roles.includes(roleFilter);
      const matchesQuery =
        q.length === 0 ||
        champ.name.toLowerCase().includes(q) ||
        champ.id.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [champions, query, roleFilter]);

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  return (
    <div className="champion-picker">
      <div className="picker-controls">
        <input
          type="search"
          className="search-input"
          placeholder="Search champions..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="data-pill">
          {dataSource === 'ddragon' ? `DDragon ${version}` : `Offline Fallback (${champions.length})`}
        </span>
      </div>

      <div className="role-tabs">
        {ROLE_FILTERS.map((role) => (
          <button
            key={role}
            type="button"
            className={`role-tab ${roleFilter === role ? 'role-tab--active' : ''}`}
            onClick={() => setRoleFilter(role)}
          >
            {role}
          </button>
        ))}
      </div>

      <div className="champion-grid">
        {filtered.map((champ) => {
          const lock = fearlessLocks.get(champ.id);
          const used = usedInGame.get(champ.id);
          const disabled = Boolean(lock || used);

          let statusLabel: string | null = null;
          let statusClass = '';
          if (lock) {
            statusLabel = `LOCKED G${lock.gameNumber}`;
            statusClass = 'champ-badge--fearless';
          } else if (used) {
            statusLabel = used.kind === 'ban' ? 'BANNED' : 'PICKED';
            statusClass = used.kind === 'ban' ? 'champ-badge--ban' : 'champ-badge--pick';
          }
        return (
            <button
              key={champ.id}
              type="button"
              disabled={disabled}
              title={
                lock
                  ? `Fearless Locked (picked in Game ${lock.gameNumber} by ${lock.side})`
                  : `${champ.name} — ${champ.roles.join('/')} (${champ.damageType})`
              }
              className={`champ-card ${lock ? 'champ-card--fearless' : ''} ${
                used ? 'champ-card--used' : ''
              }`}
              onClick={() => dispatch({ type: 'ASSIGN_CHAMPION', championId: champ.id })}
            >
              <div className="champ-avatar">
                {failedImages.has(champ.id) ? (
                  <span className="champ-initials">{champ.name.slice(0, 2).toUpperCase()}</span>
                ) : (
                  <img
                    src={champ.imageUrl}
                    alt={champ.name}
                    loading="lazy"
                    onError={() => markImageFailed(champ.id)}
                  />
                )}
                {statusLabel && <span className={`champ-badge ${statusClass}`}>{statusLabel}</span>}
              </div>
              <span className="champ-name">{champ.name}</span>
              <span className="champ-sub">
                {champ.damageType}
                {champ.isFrontline ? ' · Tank' : ''}
              </span>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="empty-state">No champions match "{query}" in {roleFilter}.</div>
        )}
      </div>
    </div>
  );
}

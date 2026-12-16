// Pure client-side Comp Analysis (AD/AP split, Frontline/Engage counts) & Fearless-aware Counter Hints
import { useMemo } from 'react';
import { Champion, TeamAnalysis } from '../types';
import {
  getCurrentGameUsedMap,
  getFearlessLocks,
  useDraftStore,
} from '../store/draftStore';

interface AnalysisPanelProps {
  championMap: Map<string, Champion>;
}

export function analyzeTeam(
  pickIds: (string | null)[],
  championMap: Map<string, Champion>,
): TeamAnalysis {
  let adCount = 0;
  let apCount = 0;
  let mixedCount = 0;
  let frontlineCount = 0;
  let engageCount = 0;

  const picks: Champion[] = [];
  for (const id of pickIds) {
    if (!id) continue;
    const champ = championMap.get(id);
    if (!champ) continue;
    picks.push(champ);
    if (champ.damageType === 'AD') adCount += 1;
    else if (champ.damageType === 'AP') apCount += 1;
    else mixedCount += 1;
    if (champ.isFrontline) frontlineCount += 1;
    if (champ.hasEngage) engageCount += 1;
  }

  const warnings: string[] = [];
  const strengths: string[] = [];

  if (picks.length >= 3) {
    if (frontlineCount === 0) warnings.push('No frontline tank/bruiser detected.');
    if (engageCount === 0) warnings.push('Low primary engage — hard to force fights.');
    if (adCount >= 4 && apCount === 0) warnings.push('Heavy AD — vulnerable to Armor stacking.');
    if (apCount >= 4 && adCount === 0) warnings.push('Heavy AP — vulnerable to MR stacking.');
  }

  if (frontlineCount >= 2) strengths.push(`Solid frontline (${frontlineCount})`);
  if (engageCount >= 2) strengths.push(`Reliable engage (${engageCount})`);
  if (adCount >= 1 && apCount >= 1 && picks.length >= 3) {
    strengths.push('Balanced AD/AP threat');
  }

  return {
    adCount,
    apCount,
    mixedCount,
    frontlineCount,
    engageCount,
    warnings,
    strengths,
  };
}

interface CounterHint {
  champion: Champion;
  targets: string[];
}

export function AnalysisPanel({ championMap }: AnalysisPanelProps) {
  const { state } = useDraftStore();
  const game = state.games[state.activeGameIndex];

  const blueStats = useMemo(
    () => analyzeTeam(game.bluePicks, championMap),
    [game.bluePicks, championMap],
  );
  const redStats = useMemo(
    () => analyzeTeam(game.redPicks, championMap),
    [game.redPicks, championMap],
  );

  const counterHints = useMemo(() => {
    const enemyPicks = state.activeSlot.side === 'blue' ? game.redPicks : game.bluePicks;
    const fearlessLocks = getFearlessLocks(state.games, state.activeGameIndex);
    const used = getCurrentGameUsedMap(game);

    const scoreMap = new Map<string, string[]>();
    for (const enemyId of enemyPicks) {
      if (!enemyId) continue;
      const enemy = championMap.get(enemyId);
      if (!enemy) continue;
      for (const counterId of enemy.counters) {
        if (fearlessLocks.has(counterId) || used.has(counterId)) continue;
        const list = scoreMap.get(counterId) ?? [];
        list.push(enemy.name);
        scoreMap.set(counterId, list);
      }
    }

    const hints: CounterHint[] = [];
    for (const [champId, targets] of scoreMap.entries()) {
      const champ = championMap.get(champId);
      if (champ) hints.push({ champion: champ, targets });
    }
    hints.sort((a, b) => b.targets.length - a.targets.length);
    return hints.slice(0, 4);
  }, [state.activeSlot.side, state.games, state.activeGameIndex, game, championMap]);

  const renderSideCard = (label: string, sideClass: string, stats: TeamAnalysis) => {
    const total = Math.max(1, stats.adCount + stats.apCount + stats.mixedCount);
    return (
      <div className={`analysis-card analysis-card--${sideClass}`}>
        <div className="analysis-card__header">
          <strong>{label}</strong>
          <span className="analysis-kpis">
            Frontline: {stats.frontlineCount} · Engage: {stats.engageCount}
          </span>
        </div>

        <div className="damage-bar" aria-label={`${label} damage split`}>
          <div
            className="damage-seg damage-seg--ad"
            style={{ width: `${(stats.adCount / total) * 100}%` }}
            title={`AD: ${stats.adCount}`}
          />
          <div
            className="damage-seg damage-seg--ap"
            style={{ width: `${(stats.apCount / total) * 100}%` }}
            title={`AP: ${stats.apCount}`}
          />
          <div
            className="damage-seg damage-seg--mixed"
            style={{ width: `${(stats.mixedCount / total) * 100}%` }}
            title={`Mixed: ${stats.mixedCount}`}
          />
        </div>

        <div className="damage-legend">
          <span>AD {stats.adCount}</span>
          <span>AP {stats.apCount}</span>
          <span>Mixed {stats.mixedCount}</span>
        </div>

        {stats.warnings.map((w) => (
          <div key={w} className="alert-line alert-line--warn">
            ⚠ {w}
          </div>
        ))}
        {stats.strengths.map((s) => (
          <div key={s} className="alert-line alert-line--ok">
            ✓ {s}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="analysis-panel">
      <div className="analysis-grid">
        {renderSideCard('Blue Comp', 'blue', blueStats)}
        {renderSideCard('Red Comp', 'red', redStats)}
      </div>

      <div className="counter-box">
        <div className="counter-box__title">
          Available Counter Hints for {state.activeSlot.side.toUpperCase()} Side (Fearless-filtered)
        </div>
        {counterHints.length === 0 ? (
          <p className="muted-text">
            Draft opponent picks to surface unlocked counter recommendations.
          </p>
        ) : (
          <div className="counter-list">
            {counterHints.map(({ champion, targets }) => (
              <div key={champion.id} className="counter-item">
                <strong>{champion.name}</strong>
                <span className="muted-text">
                  ({champion.roles.join('/')}) → strong vs {targets.join(', ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

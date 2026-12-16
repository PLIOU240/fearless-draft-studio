// Modular Draft Board: 5 bans + 5 picks per side with click-to-assign & quick clear
import { ActiveSlot, Champion, Side, SlotKind } from '../types';
import { useDraftStore } from '../store/draftStore';

interface DraftBoardProps {
  championMap: Map<string, Champion>;
}

export function DraftBoard({ championMap }: DraftBoardProps) {
  const { state, dispatch } = useDraftStore();
  const game = state.games[state.activeGameIndex];

  const isSlotActive = (side: Side, kind: SlotKind, index: number): boolean =>
    state.activeSlot.side === side &&
    state.activeSlot.kind === kind &&
    state.activeSlot.index === index;

  const selectSlot = (slot: ActiveSlot) => {
    dispatch({ type: 'SET_ACTIVE_SLOT', slot });
  };

  const renderSlot = (
    side: Side,
    kind: SlotKind,
    index: number,
    champId: string | null,
  ) => {
    const champ = champId ? championMap.get(champId) : undefined;
    const active = isSlotActive(side, kind, index);
    const labelPrefix = kind === 'ban' ? 'B' : 'P';

    return (
      <div
        key={`${side}-${kind}-${index}`}
        role="button"
        tabIndex={0}
        onClick={() => selectSlot({ side, kind, index })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectSlot({ side, kind, index });
          }
        }}
        className={`draft-slot draft-slot--${side} draft-slot--${kind} ${
          active ? 'draft-slot--active' : ''
        } ${champ ? 'draft-slot--filled' : ''}`}
      >
        <span className="slot-tag">
          {labelPrefix}
          {index + 1}
        </span>
        <div className="slot-body">
          <span className="slot-name">{champ ? champ.name : 'Empty'}</span>
          {champ && kind === 'pick' && (
            <span className="slot-meta">
              {champ.roles[0]} · {champ.damageType}
            </span>
          )}
        </div>
        {champId && (
          <button
            type="button"
            className="slot-clear"
            aria-label={`Clear ${side} ${kind} ${index + 1}`}
            onClick={(e) => {
              e.stopPropagation();
              dispatch({ type: 'CLEAR_SLOT', slot: { side, kind, index } });
            }}
          >
            ×
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="draft-board">
      <div className="draft-board__status">
        <span className={`turn-pill turn-pill--${state.activeSlot.side}`}>
          Game {game.gameNumber} · Active:{' '}
          {state.activeSlot.side.toUpperCase()} {state.activeSlot.kind.toUpperCase()} #
          {state.activeSlot.index + 1}
        </span>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => dispatch({ type: 'CLEAR_CURRENT_GAME' })}
        >
          Clear Game {game.gameNumber}
        </button>
      </div>

      <div className="draft-board__sides">
        <div className="draft-side draft-side--blue">
          <h4 className="side-heading side-heading--blue">Blue Side</h4>
          <div className="slot-group-label">Bans</div>
          <div className="ban-row">
            {game.blueBans.map((id, idx) => renderSlot('blue', 'ban', idx, id))}
          </div>
          <div className="slot-group-label">Picks</div>
          <div className="pick-col">
            {game.bluePicks.map((id, idx) => renderSlot('blue', 'pick', idx, id))}
          </div>
        </div>

        <div className="draft-side draft-side--red">
          <h4 className="side-heading side-heading--red">Red Side</h4>
          <div className="slot-group-label">Bans</div>
          <div className="ban-row">
            {game.redBans.map((id, idx) => renderSlot('red', 'ban', idx, id))}
          </div>
          <div className="slot-group-label">Picks</div>
          <div className="pick-col">
            {game.redPicks.map((id, idx) => renderSlot('red', 'pick', idx, id))}
          </div>
        </div>
      </div>
    </div>
  );
}

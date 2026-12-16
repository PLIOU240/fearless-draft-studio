// Modular Workspace Layout: Drag-and-drop reordering, toggle switches, and localStorage persistence
import React, { useState } from 'react';
import { ModuleId } from '../types';
import { useDraftStore } from '../store/draftStore';

interface ModuleLayoutProps {
  renderModule: (id: ModuleId) => React.ReactNode;
}

export function ModuleLayout({ renderModule }: ModuleLayoutProps) {
  const { state, dispatch } = useDraftStore();
  const [draggingId, setDraggingId] = useState<ModuleId | null>(null);
  const [dragOverId, setDragOverId] = useState<ModuleId | null>(null);

  const visibleModules = state.modules.filter((m) => m.visible);

  const moveRelative = (id: ModuleId, delta: -1 | 1) => {
    const idx = state.modules.findIndex((m) => m.id === id);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= state.modules.length) return;
    dispatch({
      type: 'REORDER_MODULES',
      sourceId: id,
      targetId: state.modules[targetIdx].id,
    });
  };

  return (
    <div className="modular-workspace">
      <div className="module-toolbar">
        <span className="toolbar-label">Modules (drag cards to reorder):</span>
        <div className="module-toggles">
          {state.modules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              className={`toggle-chip ${mod.visible ? 'toggle-chip--on' : ''}`}
              onClick={() => dispatch({ type: 'TOGGLE_MODULE', id: mod.id })}
            >
              {mod.visible ? '✓ ' : '+ '}
              {mod.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={() => dispatch({ type: 'RESET_LAYOUT' })}
        >
          Reset Layout
        </button>
      </div>

      {visibleModules.length === 0 ? (
        <div className="empty-state">All modules are hidden. Toggle one above to restore.</div>
      ) : (
        <div className="module-grid">
          {visibleModules.map((mod) => (
            <section
              key={mod.id}
              draggable
              onDragStart={(e: React.DragEvent<HTMLElement>) => {
                setDraggingId(mod.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', mod.id);
              }}
              onDragOver={(e: React.DragEvent<HTMLElement>) => {
                e.preventDefault();
                if (dragOverId !== mod.id) setDragOverId(mod.id);
              }}
              onDrop={(e: React.DragEvent<HTMLElement>) => {
                e.preventDefault();
                const src = (e.dataTransfer.getData('text/plain') || draggingId) as ModuleId | null;
                if (src && src !== mod.id) {
                  dispatch({ type: 'REORDER_MODULES', sourceId: src, targetId: mod.id });
                }
                setDraggingId(null);
                setDragOverId(null);
              }}
              onDragEnd={() => {
                setDraggingId(null);
                setDragOverId(null);
              }}
              className={`module-card module-card--${mod.id} ${
                draggingId === mod.id ? 'module-card--dragging' : ''
              } ${dragOverId === mod.id && draggingId !== mod.id ? 'module-card--over' : ''}`}
            >
              <header className="module-card__header">
                <div className="module-card__title">
                  <span className="drag-handle" aria-hidden="true">
                    ⋮⋮
                  </span>
                  <h3>{mod.label}</h3>
                </div>
                <div className="module-card__actions">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Move earlier"
                    onClick={() => moveRelative(mod.id, -1)}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Move later"
                    onClick={() => moveRelative(mod.id, 1)}
                  >
                    →
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Hide module"
                    onClick={() => dispatch({ type: 'TOGGLE_MODULE', id: mod.id })}
                  >
                    ×
                  </button>
                </div>
              </header>
              <div className="module-card__body">{renderModule(mod.id)}</div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

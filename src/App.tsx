// Cloud9 x JetBrains Hackathon — Modular Fearless Draft Studio
// Built with JetBrains WebStorm + Junie workflow; zero backend, full offline fallback + PNG/JSON export
import { useEffect, useMemo, useState } from 'react';
import { Champion, ModuleId } from './types';
import { DDRAGON_VERSION, FALLBACK_CHAMPIONS, fetchChampions } from './data/champions';
import { DraftProvider, getFearlessLocks, useDraftStore } from './store/draftStore';
import { DraftBoard } from './components/DraftBoard';
import { ChampionPicker } from './components/ChampionPicker';
import { SeriesPanel } from './components/SeriesPanel';
import { AnalysisPanel, analyzeTeam } from './components/AnalysisPanel';
import { ModuleLayout } from './components/ModuleLayout';

function StudioShell() {
  const { state } = useDraftStore();
  const [champions, setChampions] = useState<Champion[]>(FALLBACK_CHAMPIONS);
  const [dataSource, setDataSource] = useState<'ddragon' | 'fallback'>('fallback');
  const [version, setVersion] = useState<string>(DDRAGON_VERSION);

  useEffect(() => {
    let active = true;
    fetchChampions().then((res) => {
      if (!active) return;
      setChampions(res.champions);
      setDataSource(res.source);
      setVersion(res.version);
    });
    return () => {
      active = false;
    };
  }, []);

  const championMap = useMemo(
    () => new Map<string, Champion>(champions.map((c) => [c.id, c])),
    [champions],
  );

  const handleExportJson = () => {
    const currentGame = state.games[state.activeGameIndex];
    const fearlessLocks = Array.from(
      getFearlessLocks(state.games, state.activeGameIndex).values(),
    );
    const payload = {
      exportedAt: new Date().toISOString(),
      ddragonVersion: version,
      dataSource,
      seriesFormat: state.format,
      activeGameNumber: currentGame.gameNumber,
      fearlessLockedForActiveGame: fearlessLocks,
      activeGameAnalysis: {
        blue: analyzeTeam(currentGame.bluePicks, championMap),
        red: analyzeTeam(currentGame.redPicks, championMap),
      },
      games: state.games,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fearless-draft-${state.format.toLowerCase()}-g${currentGame.gameNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = () => {
    const game = state.games[state.activeGameIndex];
    const locks = getFearlessLocks(state.games, state.activeGameIndex);
    const blueStats = analyzeTeam(game.bluePicks, championMap);
    const redStats = analyzeTeam(game.redPicks, championMap);

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0b101b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#00a8e8';
    ctx.fillRect(0, 0, canvas.width, 6);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`Modular Fearless Draft Studio — ${state.format} Game ${game.gameNumber}`, 40, 56);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(
      `Patch ${version} · Fearless Locked Champions: ${locks.size} · Cloud9 x JetBrains Hackathon`,
      40,
      86,
    );

    const nameOf = (id: string | null) => (id ? championMap.get(id)?.name ?? id : '—');

    const drawSide = (x: number, title: string, accent: string, bans: (string | null)[], picks: (string | null)[], statsText: string) => {
      ctx.fillStyle = '#131b2e';
      ctx.fillRect(x, 115, 540, 510);
      ctx.fillStyle = accent;
      ctx.fillRect(x, 115, 540, 5);

      ctx.fillStyle = accent;
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(title, x + 24, 156);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('BANS', x + 24, 192);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(bans.map(nameOf).join('  |  '), x + 24, 218);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('PICKS', x + 24, 265);

      picks.forEach((id, idx) => {
        const y = 290 + idx * 54;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x + 24, y, 492, 42);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 17px system-ui, sans-serif';
        ctx.fillText(`P${idx + 1}  ${nameOf(id)}`, x + 40, y + 27);
      });

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(statsText, x + 24, 595);
    };

    drawSide(
      40,
      'BLUE SIDE',
      '#00a8e8',
      game.blueBans,
      game.bluePicks,
      `AD ${blueStats.adCount} · AP ${blueStats.apCount} · Mix ${blueStats.mixedCount} | Frontline ${blueStats.frontlineCount} · Engage ${blueStats.engageCount}`,
    );
    drawSide(
      620,
      'RED SIDE',
      '#ef4444',
      game.redBans,
      game.redPicks,
      `AD ${redStats.adCount} · AP ${redStats.apCount} · Mix ${redStats.mixedCount} | Frontline ${redStats.frontlineCount} · Engage ${redStats.engageCount}`,
    );

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `fearless-draft-game-${game.gameNumber}.png`;
    a.click();
  };

  const renderModule = (id: ModuleId) => {
    switch (id) {
      case 'draftBoard':
        return <DraftBoard championMap={championMap} />;
      case 'championPool':
        return (
          <ChampionPicker champions={champions} dataSource={dataSource} version={version} />
        );
      case 'analysis':
        return <AnalysisPanel championMap={championMap} />;
      case 'series':
        return <SeriesPanel championMap={championMap} />;
    }
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand">
          <span className="brand__badge">C9 × JB</span>
          <div>
            <h1>Modular Fearless Draft Studio</h1>
            <p className="brand__sub">
              BO3/BO5 Fearless Lockout · Modular Workspace · Patch {version}
            </p>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="btn btn--ghost" onClick={handleExportJson}>
            Export JSON
          </button>
          <button type="button" className="btn btn--primary" onClick={handleExportPng}>
            Export PNG
          </button>
        </div>
      </header>

      <main className="main-content">
        <ModuleLayout renderModule={renderModule} />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <DraftProvider>
      <StudioShell />
    </DraftProvider>
  );
}

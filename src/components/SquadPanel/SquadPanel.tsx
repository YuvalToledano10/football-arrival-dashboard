import { useState } from 'react';
import type { Player, PerformanceProfileState } from '../../types/football';
import styles from './SquadPanel.module.css';

type Props = {
  bench: Player[];
  profiles: Record<string, PerformanceProfileState>;
  pendingIncomingId: string | null;
  onSelectBenchPlayer: (playerId: string) => void;
};

function speedLabel(profiles: Record<string, PerformanceProfileState>, playerId: string): string {
  const profile = profiles[playerId];
  if (profile?.status !== 'success') return '—';
  return `${(profile.data.maxSpeedMps * 3.6).toFixed(1)} קמ״ש`;
}

export function SquadPanel({ bench, profiles, pendingIncomingId, onSelectBenchPlayer }: Props) {
  const [open, setOpen] = useState(false);

  const clickBench = (playerId: string) => {
    onSelectBenchPlayer(playerId);
    setOpen(false);
  };

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={`${styles.toggle} ${pendingIncomingId ? styles.pending : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">🪑</span>
        <span>ספסל ({bench.length})</span>
      </button>
      {pendingIncomingId && <p className={styles.hint}>לחצו על שחקן במגרש להחלפה</p>}
      {open && (
        <ol className={styles.list}>
          {bench.length === 0 && <li className={styles.empty}>אין שחקני ספסל זמינים.</li>}
          {bench.map((player) => (
            <li key={player.id}>
              <button
                type="button"
                className={`${styles.row} ${pendingIncomingId === player.id ? styles.selected : ''}`}
                onClick={() => clickBench(player.id)}
              >
                <span className={styles.number}>{player.shirtNumber}</span>
                <span className={styles.name}>{player.name}</span>
                <span className={styles.speed}>{speedLabel(profiles, player.id)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

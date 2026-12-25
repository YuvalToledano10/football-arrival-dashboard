import type { Player, PlayerComparisonResult, TargetState, Team } from '../../types/football';
import styles from './MultiPlayerComparisonPanel.module.css';

export function MultiPlayerComparisonPanel({ selectedPlayers, rankedResults, teams, primaryPlayerId, target, focusedPlayerId, onFocus, onClear }: {
  selectedPlayers: Player[];
  rankedResults: PlayerComparisonResult[];
  teams: Team[];
  primaryPlayerId: string | null;
  target: TargetState | null;
  focusedPlayerId: string | null;
  onFocus: (playerId: string | null) => void;
  onClear: () => void;
}) {
  const playerById = new Map(selectedPlayers.map((player) => [player.id, player]));
  const leader = rankedResults.find((result) => result.rank === 1);
  const connectedToBall = target?.mode === 'ball';
  return (
    <aside className={styles.panel} aria-live="polite">
      <div className={styles.top}><div><span>{connectedToBall ? 'מרוץ לכדור' : 'דירוג הגעה'}</span><h2>{connectedToBall ? 'מי מגיע ראשון לכדור?' : 'השוואת הגעה לנקודה'}</h2></div><b>{selectedPlayers.length}/6</b></div>
      <div className={styles.target}><span>{connectedToBall ? 'כדור המשחק' : 'נקודה משותפת'}</span><b>{connectedToBall ? 'מחובר · מתעדכן בגרירה' : target ? `${target.position.x.toFixed(1)}, ${target.position.y.toFixed(1)}` : 'לא נבחר'}</b></div>
      {!selectedPlayers.length && <div className={styles.empty}>בחרו שחקן מרכזי ושחקנים להשוואה</div>}
      <ol className={styles.list}>
        {rankedResults.map((result) => {
          const player = playerById.get(result.playerId)!;
          const team = teams.find((item) => item.id === player.teamId);
          const isLeader = result.playerId === leader?.playerId;
          const focused = focusedPlayerId === player.id;
          return (
            <li key={player.id} data-testid={`comparison-row-${player.id}`} className={`${isLeader ? styles.leader : ''} ${focused ? styles.focused : ''}`} tabIndex={0} onMouseEnter={() => onFocus(player.id)} onMouseLeave={() => onFocus(null)} onFocus={() => onFocus(player.id)} onBlur={() => onFocus(null)}>
              <div className={styles.rowTop}>
                <span className={styles.rank} aria-label={isLeader ? 'מגיע ראשון' : undefined}>{isLeader ? '🏆' : ''}</span>
                <div><strong>{player.name}</strong><small>{team?.name}</small></div>
                {player.id === primaryPlayerId && <em>שחקן מרכזי</em>}
              </div>
              <div className={styles.metrics}>
                <span><small>זמן הגעה</small><b>{result.arrivalTimeSeconds === null ? 'אין נתוני מהירות' : `${result.arrivalTimeSeconds.toFixed(2)} שנ׳`}</b></span>
                <span><small>{connectedToBall ? 'מרחק מהכדור' : 'מרחק'}</small><b>{target ? `${result.distanceMeters.toFixed(1)} מ׳` : '—'}</b></span>
                <span><small>הפרש מהמוביל</small><b>{result.timeBehindLeaderSeconds === null ? '—' : result.timeBehindLeaderSeconds <= .001 ? 'מגיע ראשון' : `+${result.timeBehindLeaderSeconds.toFixed(2)} שנ׳`}</b></span>
              </div>
              {result.isApproximateTie && <div className={styles.tie}>זמן הגעה כמעט זהה</div>}
            </li>
          );
        })}
      </ol>
      <button className={styles.clear} type="button" onClick={onClear}>נקה השוואה</button>
    </aside>
  );
}

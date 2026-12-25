import { useState } from 'react';
import type { Player, Team } from '../../types/football';
import styles from './ComparisonLegend.module.css';

export function ComparisonLegend({ players, teams, focusedPlayerId, onFocus }: {
  players: Player[];
  teams: Team[];
  focusedPlayerId: string | null;
  onFocus: (playerId: string | null) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  if (players.length < 2) return null;
  return (
    <div className={styles.legend}>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>מקרא השוואה <span>{expanded ? '−' : '+'}</span></button>
      {expanded && <div>{players.map((player) => {
        const team = teams.find((item) => item.id === player.teamId);
        return <button key={player.id} type="button" className={focusedPlayerId === player.id ? styles.focused : ''} onMouseEnter={() => onFocus(player.id)} onMouseLeave={() => onFocus(null)} onFocus={() => onFocus(player.id)} onBlur={() => onFocus(null)}>
          <span>{player.name}</span><small>{team?.shortName}</small>
        </button>;
      })}</div>}
    </div>
  );
}

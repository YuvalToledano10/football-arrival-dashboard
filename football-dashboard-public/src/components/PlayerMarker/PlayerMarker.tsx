import type { KeyboardEvent, SVGProps } from 'react';
import type { Player, Team } from '../../types/football';
import styles from './PlayerMarker.module.css';

type Props = {
  player: Player;
  team: Team;
  selected: boolean;
  fastest: boolean;
  focused: boolean;
  dimmed: boolean;
  dragging: boolean;
  scale: number;
  showName: boolean;
  showNumber: boolean;
  onSelect: (player: Player) => void;
  onToggleBall?: (playerId: string) => void;
  onComparisonFocus: (playerId: string | null) => void;
  pointerHandlers: Pick<SVGProps<SVGGElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel'>;
};

export function PlayerMarker({ player, team, selected, fastest, focused, dimmed, dragging, scale, showName, showNumber, onSelect, onToggleBall, onComparisonFocus, pointerHandlers }: Props) {
  const selectWithKeyboard = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      onSelect(player);
    }
  };

  return (
    <g
      className={`${styles.marker} ${styles[team.color]} ${selected ? styles.selected : ''} ${fastest ? styles.fastest : ''} ${focused ? styles.focused : ''} ${dimmed ? styles.dimmed : ''} ${dragging ? styles.dragging : ''}`}
      style={{ transform: `translate(${player.position.x}px, ${player.position.y}px)` }}
      {...pointerHandlers}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => { event.stopPropagation(); onToggleBall?.(player.id); }}
      onKeyDown={selectWithKeyboard}
      onMouseEnter={() => selected && onComparisonFocus(player.id)}
      onMouseLeave={() => selected && onComparisonFocus(null)}
      onFocus={() => selected && onComparisonFocus(player.id)}
      onBlur={() => selected && onComparisonFocus(null)}
      role="button"
      tabIndex={0}
      aria-label={`בחר או הזז את שחקן מספר ${player.shirtNumber}, ${player.name}, ${team.name}`}
      data-testid={`player-${player.id}`}
    >
      <title>{player.name}</title>
      <g transform={`scale(${scale})`}>
        <circle className={styles.selectionRing} r="3.7" />
        <circle className={styles.body} r="2.45" />
        {showNumber && <text className={styles.number} textAnchor="middle" dominantBaseline="central">{player.shirtNumber}</text>}
        {fastest && <g className={styles.fastestBadge} transform="translate(0 -5.2)" data-testid={`fastest-player-${player.id}`} aria-label={`${player.name} מגיע ראשון`}><rect x="-3.7" y="-1.25" width="7.4" height="2.5" rx="1.2" /><text textAnchor="middle" dominantBaseline="central">ראשון</text></g>}
      </g>
      {showName && <text className={styles.nameLabel} textAnchor="middle" y={2.45 * scale + 1.6}>{player.name}</text>}
    </g>
  );
}

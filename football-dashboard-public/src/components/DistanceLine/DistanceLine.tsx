import type { Player, Position } from '../../types/football';
import styles from './DistanceLine.module.css';

export function DistanceLine({ player, target, styleIndex, fastest, focused, dimmed, onFocus }: {
  player: Player;
  target: Position;
  styleIndex: number;
  fastest: boolean;
  focused: boolean;
  dimmed: boolean;
  onFocus: (playerId: string | null) => void;
}) {
  const angle = (styleIndex / 6) * Math.PI * 2;
  const visualTarget = { x: target.x + Math.cos(angle) * .65, y: target.y + Math.sin(angle) * .65 };
  return (
    <g className={`${styles.group} ${styles[`style${styleIndex % 6}`]} ${fastest ? styles.fastest : ''} ${focused ? styles.focused : ''} ${dimmed ? styles.dimmed : ''}`} onMouseEnter={() => onFocus(player.id)} onMouseLeave={() => onFocus(null)}>
      <line className={styles.shadow} x1={player.position.x} y1={player.position.y} x2={visualTarget.x} y2={visualTarget.y} />
      <line data-testid={`route-${player.id}`} className={styles.line} x1={player.position.x} y1={player.position.y} x2={visualTarget.x} y2={visualTarget.y} />
    </g>
  );
}

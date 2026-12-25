import type { Position } from '../../types/football';
import styles from './TargetMarker.module.css';

type Props = { position: Position; locked: boolean };

export function TargetMarker({ position, locked }: Props) {
  return (
    <g className={`${styles.target} ${locked ? styles.locked : ''}`} transform={`translate(${position.x} ${position.y})`} aria-hidden="true">
      <circle className={styles.pulse} r="4" />
      <circle className={styles.ring} r="2.4" />
      <path className={styles.cross} d="M -3.5 0 H 3.5 M 0 -3.5 V 3.5" />
      <circle className={styles.dot} r=".55" />
    </g>
  );
}

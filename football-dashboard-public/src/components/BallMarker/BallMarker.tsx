import type { KeyboardEvent, MouseEvent, SVGProps } from 'react';
import type { PitchDimensions, Position } from '../../types/football';
import styles from './BallMarker.module.css';

type Props = {
  position: Position;
  dimensions: PitchDimensions;
  dragging: boolean;
  playersConnected: boolean;
  canConnect: boolean;
  scale: number;
  onMove: (position: Position) => void;
  onToggleConnection: () => void;
  pointerHandlers: Pick<SVGProps<SVGGElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel'>;
};

const clamp = (value: number, maximum: number) => Math.min(maximum, Math.max(0, value));

export function BallMarker({ position, dimensions, dragging, playersConnected, canConnect, scale, onMove, onToggleConnection, pointerHandlers }: Props) {
  const moveWithKeyboard = (event: KeyboardEvent<SVGGElement>) => {
    const step = event.shiftKey ? 5 : 1;
    const movement = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    }[event.key];

    if (!movement) return;
    event.preventDefault();
    event.stopPropagation();
    onMove({
      x: clamp(position.x + movement.x, dimensions.lengthMeters),
      y: clamp(position.y + movement.y, dimensions.widthMeters),
    });
  };

  const toggleConnectionWithRightClick = (event: MouseEvent<SVGGElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (canConnect) onToggleConnection();
  };

  const hoverMessage = !canConnect
    ? 'בחרו שחקן תחילה'
    : playersConnected
      ? 'קליק ימני לניתוק'
      : 'קליק ימני לחיבור לכדור';
  const hoverHintTop = playersConnected ? 4.4 : -8.2;

  return (
    <g
      className={`${styles.marker} ${dragging ? styles.dragging : ''} ${playersConnected ? styles.connected : ''}`}
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      {...pointerHandlers}
      onClick={(event) => event.stopPropagation()}
      onContextMenu={toggleConnectionWithRightClick}
      onKeyDown={moveWithKeyboard}
      role="button"
      tabIndex={0}
      aria-label={playersConnected ? 'כדור המשחק מחובר לשחקנים שנבחרו. לחיצה ימנית מנתקת' : canConnect ? 'כדור המשחק. לחיצה ימנית מחברת את השחקנים לכדור' : 'כדור המשחק. בחרו שחקן כדי להתחבר לכדור'}
      data-testid="match-ball"
    >
      <title>כדור המשחק</title>
      <g transform={`scale(${scale})`}>
        <circle className={styles.halo} r="3.15" />
        {playersConnected && <circle className={styles.connectionRing} r="4.05" aria-hidden="true" />}
        <ellipse className={styles.shadow} cy="1.85" rx="1.65" ry=".55" />
        <circle className={styles.body} r="1.85" />
        <path className={styles.panel} d="M0 -.76 .72 -.24 .44 .63 -.44 .63 -.72 -.24Z" />
        <path className={styles.seams} d="M0-.76 0-1.7M.72-.24 1.55-.56M.44.63.94 1.46M-.44.63-.94 1.46M-.72-.24-1.55-.56" />
        <circle className={styles.highlight} cx="-.58" cy="-.68" r=".3" />
      </g>
      <g className={styles.hoverHint} aria-hidden="true">
        <rect x="-10.5" y={hoverHintTop} width="21" height="3.8" rx="1" />
        <text x="0" y={hoverHintTop + 2.5} textAnchor="middle">{hoverMessage}</text>
      </g>
    </g>
  );
}

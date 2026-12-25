import type {
  PerformanceProfileState,
  Player,
  PlayerArrivalMeasurement,
  TargetState,
  Team,
} from '../../types/football';
import { compareArrivalMeasurements } from '../../utils/comparisonCalculation';
import styles from './PlayerComparisonPanel.module.css';

type Props = {
  primaryPlayer: Player | null;
  secondaryPlayer: Player | null;
  primaryTeam: Team | null;
  secondaryTeam: Team | null;
  primaryProfile: PerformanceProfileState;
  secondaryProfile: PerformanceProfileState;
  primaryMeasurement: PlayerArrivalMeasurement | null;
  secondaryMeasurement: PlayerArrivalMeasurement | null;
  target: TargetState | null;
  onClear: () => void;
};

function PlayerResultCard({ slot, player, team, profile, measurement }: {
  slot: 'primary' | 'secondary';
  player: Player | null;
  team: Team | null;
  profile: PerformanceProfileState;
  measurement: PlayerArrivalMeasurement | null;
}) {
  const title = slot === 'primary' ? 'שחקן ראשון' : 'שחקן שני';
  if (!player) {
    return <div className={`${styles.playerCard} ${styles[slot]} ${styles.placeholder}`}><span>{title}</span><p>בחרו שחקן מהמגרש</p></div>;
  }

  return (
    <div className={`${styles.playerCard} ${styles[slot]}`} data-testid={`comparison-${slot}`}>
      <div className={styles.playerHeader}>
        <span>{title}</span>
        <b>{player.shirtNumber}</b>
      </div>
      <h3>{player.name}</h3>
      <small>{team?.name}</small>
      <dl>
        <div><dt>מרחק</dt><dd>{measurement ? `${measurement.distanceMeters.toFixed(1)} מ׳` : '—'}</dd></div>
        <div><dt>זמן הגעה משוער</dt><dd>{measurement?.arrivalSeconds !== null && measurement?.arrivalSeconds !== undefined ? `${measurement.arrivalSeconds.toFixed(2)} שנ׳` : '—'}</dd></div>
      </dl>
      {profile.status === 'loading' && <p className={styles.loading}>טוען נתוני ביצוע...</p>}
      {profile.status === 'error' && <p className={styles.error}>אין מספיק נתונים לחישוב</p>}
    </div>
  );
}

export function PlayerComparisonPanel(props: Props) {
  const comparison = compareArrivalMeasurements(props.primaryMeasurement, props.secondaryMeasurement);
  const winner = comparison.winner === 'primary' ? props.primaryPlayer : comparison.winner === 'secondary' ? props.secondaryPlayer : null;

  return (
    <aside className={styles.panel} aria-live="polite">
      <div className={styles.top}>
        <div><span>מצב השוואה</span><h2>השוואת שחקנים</h2></div>
        <div className={styles.slotKey}><i /> 1 <i /> 2</div>
      </div>

      <div className={styles.target}>
        <span>נקודת יעד משותפת</span>
        <b>{props.target ? `${props.target.position.x.toFixed(1)}, ${props.target.position.y.toFixed(1)}` : 'לא נבחרה'}</b>
        {props.target && <small>{props.target.mode === 'locked' ? 'נעולה' : 'חיה'}</small>}
      </div>

      <div className={styles.cards}>
        <PlayerResultCard slot="primary" player={props.primaryPlayer} team={props.primaryTeam} profile={props.primaryProfile} measurement={props.primaryMeasurement} />
        <PlayerResultCard slot="secondary" player={props.secondaryPlayer} team={props.secondaryTeam} profile={props.secondaryProfile} measurement={props.secondaryMeasurement} />
      </div>

      <div className={styles.outcome} data-testid="comparison-outcome">
        {comparison.status === 'winner' && winner && (
          <><span>מגיע ראשון</span><strong>{winner.name}</strong><small>הפרש בזמני ההגעה: {comparison.differenceSeconds.toFixed(2)} שנ׳</small></>
        )}
        {comparison.status === 'tie' && (
          <><span>זמן הגעה מהיר יותר</span><strong>הגעה כמעט זהה</strong><small>הפרש: {comparison.differenceSeconds.toFixed(2)} שנ׳</small></>
        )}
        {comparison.status === 'insufficient' && (
          <><span>תוצאה</span><strong>אין מספיק נתונים לחישוב</strong><small>בחרו שני שחקנים ונקודת יעד</small></>
        )}
      </div>

      <p className={styles.note}>ההשוואה היא הערכה המבוססת על נתוני מבחנים פיזיים ותנועה בקו ישר.</p>
      <button className={styles.clear} type="button" onClick={props.onClear}>נקה השוואה</button>
    </aside>
  );
}

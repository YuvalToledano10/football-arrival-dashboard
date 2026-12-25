import type { Player, PlayerPerformanceProfile, TargetState, Team } from '../../types/football';
import styles from './PlayerInfoPanel.module.css';

type ProfileState =
  | { status: 'idle' | 'loading'; data: null; message?: string }
  | { status: 'success'; data: PlayerPerformanceProfile }
  | { status: 'error'; data: null; message: string };

type Props = {
  player: Player | null;
  team: Team | null;
  profileState: ProfileState;
  target: TargetState | null;
  distance: number | null;
  arrivalSeconds: number | null;
  onClear: () => void;
};

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return <div className={`${styles.metric} ${accent ? styles.accent : ''}`}><dt>{label}</dt><dd>{value}</dd></div>;
}

export function PlayerInfoPanel({ player, team, profileState, target, distance, arrivalSeconds, onClear }: Props) {
  if (!player || !team) {
    return (
      <aside className={`${styles.panel} ${styles.empty}`}>
        <div className={styles.emptyIcon}>⌖</div>
        <p>בחרו שחקן והתחברו לכדור בקליק ימני</p>
        <span>הזמן והמרחק לכדור יוצגו כאן בזמן אמת</span>
      </aside>
    );
  }

  const profile = profileState.data;
  const connectedToBall = target?.mode === 'ball';
  return (
    <aside className={styles.panel} aria-live="polite">
      <div className={styles.panelTop}>
        <div>
          <span className={styles.eyebrow}>שחקן נבחר</span>
          <h2>{player.name}</h2>
        </div>
        <span className={`${styles.shirt} ${team.color === 'blue' ? styles.blue : styles.red}`}>{player.shirtNumber}</span>
      </div>

      <dl className={styles.metrics}>
        <Metric label="מספר שחקן" value={String(player.shirtNumber)} />
        <Metric label="קבוצה" value={team.name} />
        <Metric label="מיקום נוכחי" value={`${player.position.x.toFixed(1)}, ${player.position.y.toFixed(1)} מ׳`} />
      </dl>

      <div className={styles.divider} />
      <span className={styles.sectionLabel}>נתוני ביצוע</span>
      {profileState.status === 'loading' && <div className={styles.loading}><i /> טוען נתוני בדיקה...</div>}
      {profileState.status === 'error' && <div className={styles.error}>{profileState.message}</div>}
      {profile && (
        <dl className={styles.metrics}>
          <Metric label="מהירות מרבית" value={`${(profile.maxSpeedMps * 3.6).toFixed(1)} קמ״ש`} />
          {profile.accelerationMps2 !== undefined && <Metric label="תאוצה" value={`${profile.accelerationMps2.toFixed(1)} מ׳/שנ׳²`} />}
          {profile.reactionTimeSeconds !== undefined && <Metric label="זמן תגובה" value={`${profile.reactionTimeSeconds.toFixed(2)} שנ׳`} />}
        </dl>
      )}

      <div className={styles.targetCard}>
        <div className={styles.targetHeading}>
          <span>{connectedToBall ? 'כדור המשחק' : 'נקודת יעד'}</span>
          <b className={target?.mode === 'locked' || connectedToBall ? styles.locked : styles.live}>{target ? (connectedToBall ? 'מחובר' : target.mode === 'locked' ? 'נעולה' : 'חיה') : 'לא נבחרה'}</b>
        </div>
        <dl className={styles.resultGrid}>
          <Metric label={connectedToBall ? 'מרחק מהכדור' : 'מרחק מהיעד'} value={distance === null ? '—' : `${distance.toFixed(1)} מ׳`} accent />
          <Metric label="זמן הגעה משוער" value={arrivalSeconds === null ? '—' : `${arrivalSeconds.toFixed(2)} שנ׳`} accent />
        </dl>
        {target && <div className={styles.coordinates}>{connectedToBall ? 'מתעדכן בזמן אמת עם תנועת הכדור' : `X ${target.position.x.toFixed(1)} · Y ${target.position.y.toFixed(1)}`}</div>}
      </div>

      <p className={styles.disclaimer}>החישוב הוא הערכה המבוססת על נתוני מבחנים פיזיים, ומניח התחלה ממנוחה ותנועה בקו ישר.</p>
      <button className={styles.clearButton} type="button" onClick={onClear}>נקה בחירה</button>
    </aside>
  );
}

export type { ProfileState };

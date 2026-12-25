import type { Player, Team } from '../../types/football';
import { estimatePassBetweenPoints } from '../../utils/passGeometry';
import styles from './PassLinkPanel.module.css';

type Props = {
  passer: Player | null;
  receiver: Player | null;
  passerTeam: Team | null;
  receiverTeam: Team | null;
  onClear: () => void;
};

export function PassLinkPanel({ passer, receiver, passerTeam, receiverTeam, onClear }: Props) {
  if (!passer) {
    return (
      <aside className={`${styles.panel} ${styles.empty}`}>
        <div className={styles.emptyIcon}>➜</div>
        <p>Shift+לחיצה על שחקן מוסר, ואז על שחקן מקבל</p>
        <span>נתוני המסירה ביניהם יוצגו כאן</span>
      </aside>
    );
  }

  const stats = receiver ? estimatePassBetweenPoints(passer.position, receiver.position) : null;

  return (
    <aside className={styles.panel} aria-live="polite">
      <span className={styles.eyebrow}>קישור מסירה</span>
      <h2 className={styles.title}>{receiver ? 'מסירה מתועדת' : 'ממתין למקבל...'}</h2>

      <div className={styles.slots}>
        <div className={styles.slot}>
          <span className={styles.slotLabel}>מוסר</span>
          <strong>{passer.name}</strong>
          <small>{passerTeam?.name}</small>
        </div>
        <div className={styles.arrow} aria-hidden="true">←</div>
        <div className={styles.slot}>
          <span className={styles.slotLabel}>מקבל</span>
          {receiver ? (
            <>
              <strong>{receiver.name}</strong>
              <small>{receiverTeam?.name}</small>
            </>
          ) : (
            <p className={styles.waiting}>בחרו שחקן שני</p>
          )}
        </div>
      </div>

      {stats && (
        <dl className={styles.metrics}>
          <div><dt>מרחק</dt><dd>{stats.distanceMeters.toFixed(1)} מ׳</dd></div>
          <div><dt>זמן הגעה</dt><dd>{stats.passTimeSeconds.toFixed(2)} שנ׳</dd></div>
          <div><dt>מהירות ממוצעת</dt><dd>{stats.averageSpeedKmh.toFixed(1)} קמ״ש</dd></div>
        </dl>
      )}

      <button className={styles.clear} type="button" onClick={onClear}>נקה קישור</button>
    </aside>
  );
}

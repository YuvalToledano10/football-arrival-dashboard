import { useState } from 'react';
import type { TacticalMove } from '../../hooks/useTacticalMovesNotebook';
import styles from './TacticalMovesNotebook.module.css';

type Props = {
  moves: TacticalMove[];
  canSaveCurrent: boolean;
  onSaveCurrent: (name: string) => void;
  onLoadMove: (move: TacticalMove) => void;
  onDeleteMove: (id: string) => void;
  onPlayMove: (move: TacticalMove) => void;
  isPlaying: boolean;
};

export function TacticalMovesNotebook({ moves, canSaveCurrent, onSaveCurrent, onLoadMove, onDeleteMove, onPlayMove, isPlaying }: Props) {
  const [nameInput, setNameInput] = useState('');

  const handleSave = () => {
    onSaveCurrent(nameInput);
    setNameInput('');
  };

  return (
    <div className={styles.panel}>
      <span className={styles.eyebrow}>מחברת מהלכים</span>
      <h2 className={styles.title}>מהלכים שמורים</h2>

      <div className={styles.saveRow}>
        <input
          type="text"
          placeholder="שם המהלך הנוכחי"
          value={nameInput}
          onChange={(event) => setNameInput(event.target.value)}
          disabled={!canSaveCurrent}
        />
        <button type="button" onClick={handleSave} disabled={!canSaveCurrent}>
          שמור מהלך נוכחי
        </button>
      </div>
      {!canSaveCurrent && <p className={styles.hint}>הוסיפו לפחות שלב אחד ברצף הנוכחי כדי לשמור אותו כמהלך.</p>}

      {moves.length === 0 ? (
        <p className={styles.empty}>אין עדיין מהלכים שמורים במחברת.</p>
      ) : (
        <ol className={styles.list}>
          {moves.map((move) => (
            <li key={move.id}>
              <div className={styles.moveInfo}>
                <strong>{move.name}</strong>
                <small>{move.steps.length} שלבים</small>
              </div>
              <div className={styles.moveActions}>
                <button type="button" onClick={() => onPlayMove(move)} disabled={isPlaying} className={styles.play}>▶ הפעל</button>
                <button type="button" onClick={() => onLoadMove(move)} disabled={isPlaying}>טען לעריכה</button>
                <button type="button" onClick={() => onDeleteMove(move.id)} disabled={isPlaying} className={styles.remove} aria-label={`מחק מהלך ${move.name}`}>✕</button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

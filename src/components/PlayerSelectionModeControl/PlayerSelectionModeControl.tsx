import type { PlayerComparisonSelection } from '../../types/football';
import styles from './PlayerSelectionModeControl.module.css';

type Props = {
  value: PlayerComparisonSelection['mode'];
  onChange: (mode: PlayerComparisonSelection['mode']) => void;
};

export function PlayerSelectionModeControl({ value, onChange }: Props) {
  return (
    <fieldset className={styles.control}>
      <legend>השוואת שחקנים</legend>
      <div>
        <button type="button" aria-pressed={value === 'single'} onClick={() => onChange('single')}>מצב שחקן יחיד</button>
        <button type="button" aria-pressed={value === 'multi'} onClick={() => onChange('multi')}>מצב השוואה מרובה</button>
      </div>
    </fieldset>
  );
}

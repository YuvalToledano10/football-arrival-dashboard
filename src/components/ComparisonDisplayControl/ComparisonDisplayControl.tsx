import type { ComparisonDisplayMode } from '../../types/football';
import styles from './ComparisonDisplayControl.module.css';

const options: { value: ComparisonDisplayMode; label: string }[] = [
  { value: 'all', label: 'הצג את כל הקווים' },
  { value: 'fastest', label: 'הדגש את המהיר ביותר' },
  { value: 'focused', label: 'הצג שחקן מסומן בלבד' },
];

export function ComparisonDisplayControl({ value, onChange }: { value: ComparisonDisplayMode; onChange: (value: ComparisonDisplayMode) => void }) {
  return (
    <label className={styles.control}>
      <span>תצוגת קווי השוואה</span>
      <select aria-label="תצוגת קווי השוואה" value={value} onChange={(event) => onChange(event.target.value as ComparisonDisplayMode)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

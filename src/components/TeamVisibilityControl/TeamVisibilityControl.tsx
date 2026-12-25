import type { TeamVisibilityMode } from '../../types/football';
import styles from './TeamVisibilityControl.module.css';

const options: { value: TeamVisibilityMode; label: string }[] = [
  { value: 'both', label: 'שתי הקבוצות' },
  { value: 'home-only', label: 'הקבוצה שלי בלבד' },
  { value: 'away-only', label: 'הקבוצה היריבה בלבד' },
];

type Props = { value: TeamVisibilityMode; onChange: (value: TeamVisibilityMode) => void };

export function TeamVisibilityControl({ value, onChange }: Props) {
  return (
    <fieldset className={styles.control}>
      <legend>הצגת קבוצות</legend>
      <div>
        {options.map((option) => (
          <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

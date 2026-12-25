import { formations } from '../../data/formations';
import type { FormationId } from '../../types/football';
import styles from './FormationSelector.module.css';

type Props = {
  id: string;
  label: string;
  value: FormationId;
  onChange: (formation: FormationId) => void;
};

export function FormationSelector({ id, label, value, onChange }: Props) {
  return (
    <label className={styles.field} htmlFor={id}>
      <span>{label}</span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as FormationId)}
      >
        {formations.map((formation) => (
          <option key={formation.id} value={formation.id}>{formation.name}</option>
        ))}
      </select>
    </label>
  );
}

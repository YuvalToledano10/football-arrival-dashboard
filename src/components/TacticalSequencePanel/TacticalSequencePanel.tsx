import { useState } from 'react';
import type { TacticalStep } from '../../types/football';
import styles from './TacticalSequencePanel.module.css';

type Props = {
  steps: TacticalStep[];
  currentStepIndex: number | null;
  onAddStep: (label: string) => void;
  onSelectStep: (index: number) => void;
  onRemoveStep: (id: string) => void;
  onClearAll: () => void;
};

export function TacticalSequencePanel({ steps, currentStepIndex, onAddStep, onSelectStep, onRemoveStep, onClearAll }: Props) {
  const [labelInput, setLabelInput] = useState('');

  const handleAdd = () => {
    onAddStep(labelInput);
    setLabelInput('');
  };

  return (
    <div className={styles.panel}>
      <span className={styles.eyebrow}>מהלך טקטי</span>
      <h2 className={styles.title}>רצף שלבים</h2>

      <div className={styles.addRow}>
        <input
          type="text"
          placeholder={`שלב ${steps.length + 1}`}
          value={labelInput}
          onChange={(event) => setLabelInput(event.target.value)}
        />
        <button type="button" onClick={handleAdd}>+ הוסף שלב נוכחי</button>
      </div>

      {steps.length === 0 ? (
        <p className={styles.empty}>אין עדיין שלבים שמורים. סדרו את השחקנים על המגרש ולחצו "הוסף שלב נוכחי".</p>
      ) : (
        <ol className={styles.list}>
          {steps.map((step, index) => (
            <li key={step.id} className={currentStepIndex === index ? styles.active : ''}>
              <button type="button" className={styles.stepButton} onClick={() => onSelectStep(index)}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <span>{step.label}</span>
              </button>
              <button type="button" className={styles.remove} onClick={() => onRemoveStep(step.id)} aria-label={`מחק שלב ${step.label}`}>✕</button>
            </li>
          ))}
        </ol>
      )}

      {steps.length > 0 && <button type="button" className={styles.clearAll} onClick={onClearAll}>נקה את כל השלבים</button>}
    </div>
  );
}

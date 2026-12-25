import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { pitchPresets } from '../../data/pitchPresets';
import type { PitchDimensions, PitchPreset } from '../../types/football';
import { findMatchingPitchPreset, PITCH_DIMENSION_LIMITS, validatePitchDimensions } from '../../utils/pitchDimensions';
import styles from './PitchSettings.module.css';

type Props = {
  dimensions: PitchDimensions;
  onChange: (dimensions: PitchDimensions) => void;
};

export function PitchSettings({ dimensions, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [lengthInput, setLengthInput] = useState(String(dimensions.lengthMeters));
  const [widthInput, setWidthInput] = useState(String(dimensions.widthMeters));
  const [error, setError] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const matchingPreset = findMatchingPitchPreset(dimensions, pitchPresets);

  useEffect(() => {
    if (!editing) {
      setLengthInput(String(dimensions.lengthMeters));
      setWidthInput(String(dimensions.widthMeters));
    }
  }, [dimensions, editing]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!popoverRef.current?.contains(event.target as Node)) setPresetsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const cancel = () => {
    setLengthInput(String(dimensions.lengthMeters));
    setWidthInput(String(dimensions.widthMeters));
    setError(null);
    setEditing(false);
  };

  const save = () => {
    const next = { lengthMeters: Number(lengthInput), widthMeters: Number(widthInput) };
    if (!validatePitchDimensions(next)) {
      setError('יש להזין מידות תקינות במטרים');
      return;
    }
    onChange(next);
    setError(null);
    setEditing(false);
  };

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter') save();
    if (event.key === 'Escape') cancel();
  };

  const choosePreset = (preset: PitchPreset) => {
    onChange({ lengthMeters: preset.lengthMeters, widthMeters: preset.widthMeters });
    setPresetsOpen(false);
    setEditing(false);
    setError(null);
  };

  return (
    <div className={styles.settings} ref={popoverRef}>
      <span className={styles.label}>מידות המגרש</span>
      <div className={styles.controls}>
        {editing ? (
          <div className={styles.editor} onKeyDown={handleEditorKeyDown}>
            <label>אורך
              <input aria-label="אורך" type="number" value={lengthInput} min={PITCH_DIMENSION_LIMITS.minLengthMeters} max={PITCH_DIMENSION_LIMITS.maxLengthMeters} onChange={(event) => setLengthInput(event.target.value)} autoFocus />
            </label>
            <span>×</span>
            <label>רוחב
              <input aria-label="רוחב" type="number" value={widthInput} min={PITCH_DIMENSION_LIMITS.minWidthMeters} max={PITCH_DIMENSION_LIMITS.maxWidthMeters} onChange={(event) => setWidthInput(event.target.value)} />
            </label>
            <span className={styles.unit}>מטר</span>
            <button type="button" className={styles.save} onClick={save}>שמור</button>
            <button type="button" className={styles.cancel} onClick={cancel}>ביטול</button>
          </div>
        ) : (
          <button
            type="button"
            className={styles.dimensionButton}
            onClick={() => { setEditing(true); setPresetsOpen(false); }}
            aria-label={`מידות המגרש: ${dimensions.lengthMeters} על ${dimensions.widthMeters} מטר, לחצו לעריכה`}
          >
            <b>{dimensions.lengthMeters} × {dimensions.widthMeters}</b> מטר <span aria-hidden="true">✎</span>
          </button>
        )}
        <button type="button" className={styles.presetButton} aria-expanded={presetsOpen} onClick={() => { setPresetsOpen((open) => !open); setEditing(false); }}>
          בחר מגרש
        </button>
      </div>
      {!editing && <small className={matchingPreset ? styles.presetName : styles.custom}>{matchingPreset?.name ?? 'מידות מותאמות אישית'}</small>}
      {error && <div className={styles.error} role="alert">{error}</div>}
      {presetsOpen && (
        <div className={styles.popover} role="menu" aria-label="מידות מגרש מוגדרות מראש">
          {pitchPresets.map((preset) => {
            const selected = matchingPreset?.id === preset.id;
            return (
              <button key={preset.id} type="button" role="menuitem" className={selected ? styles.selected : ''} onClick={() => choosePreset(preset)}>
                <span>{preset.name}</span>
                <b>{preset.lengthMeters} × {preset.widthMeters} מטר</b>
                {selected && <i aria-hidden="true">✓</i>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

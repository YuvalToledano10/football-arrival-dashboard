import type { PitchPreset } from '../types/football';

export const pitchPresets: PitchPreset[] = [
  { id: 'standard', name: 'מגרש מקצועני תקני', lengthMeters: 105, widthMeters: 68, category: 'מקצועני' },
  { id: 'wide', name: 'מגרש מקצועני רחב', lengthMeters: 105, widthMeters: 72, category: 'מקצועני' },
  { id: 'compact', name: 'מגרש קומפקטי', lengthMeters: 100, widthMeters: 64, category: 'מקצועני' },
  { id: 'large', name: 'מגרש גדול', lengthMeters: 110, widthMeters: 75, category: 'מקצועני' },
  { id: 'training', name: 'מגרש אימונים', lengthMeters: 90, widthMeters: 60, category: 'אימונים' },
];

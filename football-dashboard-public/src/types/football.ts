export const DEFAULT_PITCH_DIMENSIONS = {
  lengthMeters: 105,
  widthMeters: 68,
} as const;

export const PITCH_LENGTH_METERS = DEFAULT_PITCH_DIMENSIONS.lengthMeters;
export const PITCH_WIDTH_METERS = DEFAULT_PITCH_DIMENSIONS.widthMeters;

export type Position = {
  x: number;
  y: number;
};

export type NormalizedPosition = {
  x: number;
  y: number;
};

export type PitchDimensions = {
  lengthMeters: number;
  widthMeters: number;
};

export type FormationId =
  | '4-3-3'
  | '4-2-3-1'
  | '4-4-2'
  | '3-5-2'
  | '5-3-2'
  | '4-1-4-1';

export type FormationPosition = NormalizedPosition & {
  role: 'goalkeeper' | 'outfield';
};

export type FormationTemplate = {
  id: FormationId;
  name: string;
  positions: FormationPosition[];
};

export type TacticalSettings = {
  homeFormation: FormationId;
  awayFormation: FormationId;
};

export type TeamVisibilityMode = 'both' | 'home-only' | 'away-only';

export type PlayerComparisonSelection = {
  mode: 'single' | 'multi';
  primaryPlayerId: string | null;
  comparedPlayerIds: string[];
};

export type ComparisonDisplayMode = 'all' | 'fastest' | 'focused';

export type PitchPreset = {
  id: string;
  name: string;
  lengthMeters: number;
  widthMeters: number;
  category?: string;
};

export type Team = {
  id: string;
  name: string;
  shortName: string;
  color: 'blue' | 'red';
};

export type Player = {
  id: string;
  name: string;
  shirtNumber: number;
  teamId: string;
  position: Position;
  performanceProfileId: string;
};

export type PlayerPerformanceProfile = {
  playerId: string;
  maxSpeedMps: number;
  accelerationMps2?: number;
  reactionTimeSeconds?: number;
  lastUpdated?: string;
};

export type PerformanceProfileState =
  | { status: 'idle' | 'loading'; data: null; message?: string }
  | { status: 'success'; data: PlayerPerformanceProfile }
  | { status: 'error'; data: null; message: string };

export type PlayerArrivalMeasurement = {
  distanceMeters: number;
  arrivalSeconds: number | null;
};

export type PlayerComparisonResult = {
  playerId: string;
  distanceMeters: number;
  arrivalTimeSeconds: number | null;
  rank: number | null;
  timeBehindLeaderSeconds: number | null;
  hasValidPerformanceData: boolean;
  isApproximateTie: boolean;
};

export type TargetState = {
  position: Position;
  mode: 'live' | 'locked' | 'ball';
};

export type NormalizedTargetState = {
  position: NormalizedPosition;
  mode: 'live' | 'locked';
};

export type TacticalStep = {
  id: string;
  label: string;
  tacticalSettings: TacticalSettings;
  manualPositions: Record<string, NormalizedPosition>;
  ballPosition: NormalizedPosition;
  ballHolderId?: string | null;
};

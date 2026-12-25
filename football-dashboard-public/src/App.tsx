import { useEffect, useMemo, useState } from 'react';
import { ComparisonDisplayControl } from './components/ComparisonDisplayControl/ComparisonDisplayControl';
import { ComparisonLegend } from './components/ComparisonLegend/ComparisonLegend';
import { FootballPitch } from './components/FootballPitch/FootballPitch';
import { FormationSelector } from './components/FormationSelector/FormationSelector';
import { MultiPlayerComparisonPanel } from './components/MultiPlayerComparisonPanel/MultiPlayerComparisonPanel';
import { PitchSettings } from './components/PitchSettings/PitchSettings';
import { PlayerInfoPanel } from './components/PlayerInfoPanel/PlayerInfoPanel';
import { PlayerSelectionModeControl } from './components/PlayerSelectionModeControl/PlayerSelectionModeControl';
import { TeamVisibilityControl } from './components/TeamVisibilityControl/TeamVisibilityControl';
import { formationById } from './data/formations';
import { benchPlayers, players as rosterPlayers, teams } from './data/mockPlayers';
import { usePlayerComparison } from './hooks/usePlayerComparison';
import { idlePerformanceState, usePlayerPerformanceProfiles } from './hooks/usePlayerPerformanceProfiles';
import { useTacticalMovesNotebook, type TacticalMove } from './hooks/useTacticalMovesNotebook';
import { useTacticalSequence } from './hooks/useTacticalSequence';
import { DEFAULT_PITCH_DIMENSIONS, type ComparisonDisplayMode, type FormationId, type NormalizedPosition, type NormalizedTargetState, type PitchDimensions, type Player, type PlayerPerformanceProfile, type Position, type TacticalSettings, type TacticalStep, type TeamVisibilityMode } from './types/football';
import { calculateArrivalTime } from './utils/arrivalTimeCalculation';
import { sampleTimeline } from './utils/moveTimeline';
import { calculateComparisonRanking } from './utils/comparisonRanking';
import { calculateDistance } from './utils/distanceCalculation';
import { normalizedToPitchCoordinates, pitchCoordinatesToNormalized, positionTeamPlayers } from './utils/formationPositioning';
import { applyManualPlayerPositions, clearTeamManualPositions, isTeamVisible, type ManualPlayerPositions } from './utils/playerPositioning';
import styles from './App.module.css';

const initialTacticalSettings: TacticalSettings = { homeFormation: '4-3-3', awayFormation: '4-2-3-1' };
const FALLBACK_MOVEMENT_PROFILE: PlayerPerformanceProfile = { playerId: '', maxSpeedMps: 7.5, accelerationMps2: 8, reactionTimeSeconds: 0.22 };
const initialHomeRosterIds = rosterPlayers.filter((player) => player.teamId === 'home').map((player) => player.id);
const homeFullRoster = [...rosterPlayers.filter((player) => player.teamId === 'home'), ...benchPlayers];

type MovementArrow = { playerId: string; teamId: string; from: Position; to: Position };
type StepAnimation = {
  startTime: number;
  durations: number[];
  trackById: Record<string, Position[]>;
  ballTrack: Position[];
  segmentArrows: MovementArrow[][];
  final: { tacticalSettings: TacticalSettings; manualPositions: ManualPlayerPositions; ballPosition: NormalizedPosition; ballHolderId: string | null };
  targetIndex: number | null;
  onComplete?: () => void;
};
const BALL_HOLDER_OFFSET: Position = { x: 1.1, y: 0 };
const MIN_SEGMENT_SECONDS = 0.9;
const MAX_SEGMENT_SECONDS = 8;
const MOVEMENT_THRESHOLD_METERS = 0.5;

function computePlayersForStep(tacticalSettings: TacticalSettings, manualPositions: ManualPlayerPositions, pitchDimensions: PitchDimensions, activeHomeRosterIds: string[]) {
  const homeById = new Map(homeFullRoster.map((player) => [player.id, player]));
  const homeStarters = activeHomeRosterIds.map((id) => homeById.get(id)).filter((player): player is Player => Boolean(player));
  const home = positionTeamPlayers(homeStarters, formationById.get(tacticalSettings.homeFormation)!, 'home', pitchDimensions);
  const away = positionTeamPlayers(rosterPlayers.filter((player) => player.teamId === 'away'), formationById.get(tacticalSettings.awayFormation)!, 'away', pitchDimensions);
  return applyManualPlayerPositions([...home, ...away], manualPositions, pitchDimensions);
}

export default function App() {
  const comparison = usePlayerComparison();
  const [normalizedTarget, setNormalizedTarget] = useState<NormalizedTargetState | null>(null);
  const [normalizedBallPosition, setNormalizedBallPosition] = useState<NormalizedPosition>({ x: .5, y: .5 });
  const [ballConnected, setBallConnected] = useState(false);
  const [pitchDimensions, setPitchDimensions] = useState<PitchDimensions>({ ...DEFAULT_PITCH_DIMENSIONS });
  const [tacticalSettings, setTacticalSettings] = useState<TacticalSettings>(initialTacticalSettings);
  const [visibilityMode, setVisibilityMode] = useState<TeamVisibilityMode>('both');
  const [manualPositions, setManualPositions] = useState<ManualPlayerPositions>({});
  const [focusedPlayerId, setFocusedPlayerId] = useState<string | null>(null);
  const [displayMode, setDisplayMode] = useState<ComparisonDisplayMode>('fastest');
  const [movementArrows, setMovementArrows] = useState<MovementArrow[]>([]);
  const [animatedPositions, setAnimatedPositions] = useState<Record<string, Position> | null>(null);
  const [animation, setAnimation] = useState<StepAnimation | null>(null);
  const [animatedBall, setAnimatedBall] = useState<Position | null>(null);
  const [ballHolderId, setBallHolderId] = useState<string | null>(null);
  const [playbackQueue, setPlaybackQueue] = useState<TacticalStep[] | null>(null);
  const [activeHomeRosterIds, setActiveHomeRosterIds] = useState<string[]>(initialHomeRosterIds);
  const [pendingIncomingId, setPendingIncomingId] = useState<string | null>(null);
  const tacticalSequence = useTacticalSequence();
  const notebook = useTacticalMovesNotebook();

  const basePlayers = useMemo(
    () => computePlayersForStep(tacticalSettings, manualPositions, pitchDimensions, activeHomeRosterIds),
    [manualPositions, pitchDimensions, tacticalSettings, activeHomeRosterIds],
  );
  const allProfiles = usePlayerPerformanceProfiles(basePlayers);
  const benchNow = useMemo(() => homeFullRoster.filter((player) => !activeHomeRosterIds.includes(player.id)), [activeHomeRosterIds]);
  const benchProfiles = usePlayerPerformanceProfiles(benchNow);

  const players = useMemo(() => {
    if (!animatedPositions) return basePlayers;
    return basePlayers.map((player) => animatedPositions[player.id] ? { ...player, position: animatedPositions[player.id] } : player);
  }, [basePlayers, animatedPositions]);

  const runTimeline = (steps: TacticalStep[], finalIndex: number | null, onComplete?: () => void) => {
    const lastStep = steps[steps.length - 1];
    if (!lastStep) { onComplete?.(); return; }

    const startFrame = new Map(players.map((player) => [player.id, player.position]));
    const stepPlayers = steps.map((step) => computePlayersForStep(step.tacticalSettings, step.manualPositions, pitchDimensions, activeHomeRosterIds));
    const frames: Map<string, Position>[] = [startFrame, ...stepPlayers.map((list) => new Map(list.map((player) => [player.id, player.position])))];
    const teamById = new Map(stepPlayers[stepPlayers.length - 1].map((player) => [player.id, player.teamId]));
    const ballFree: Position[] = [normalizedToPitchCoordinates(normalizedBallPosition, pitchDimensions), ...steps.map((step) => normalizedToPitchCoordinates(step.ballPosition, pitchDimensions))];
    const ballHolders: (string | null)[] = [ballHolderId, ...steps.map((step) => step.ballHolderId ?? null)];

    const trackById: Record<string, Position[]> = {};
    teamById.forEach((_teamId, id) => {
      const track: Position[] = [];
      frames.forEach((frame, index) => track.push(frame.get(id) ?? track[index - 1] ?? stepPlayers[0].find((player) => player.id === id)!.position));
      trackById[id] = track;
    });
    const ballTrack: Position[] = ballFree.map((free, index) => {
      const holder = ballHolders[index];
      const spot = holder ? trackById[holder]?.[index] : undefined;
      return spot ? { x: spot.x + BALL_HOLDER_OFFSET.x, y: spot.y + BALL_HOLDER_OFFSET.y } : free;
    });

    const durations: number[] = [];
    const segmentArrows: MovementArrow[][] = [];
    for (let segment = 0; segment < steps.length; segment += 1) {
      let longest = 0;
      const arrows: MovementArrow[] = [];
      Object.entries(trackById).forEach(([id, track]) => {
        const distance = calculateDistance(track[segment], track[segment + 1]);
        if (distance <= MOVEMENT_THRESHOLD_METERS) return;
        const profile = allProfiles[id]?.data ?? { ...FALLBACK_MOVEMENT_PROFILE, playerId: id };
        const arrival = calculateArrivalTime(distance, profile);
        longest = Math.max(longest, arrival.valid ? arrival.seconds : distance / FALLBACK_MOVEMENT_PROFILE.maxSpeedMps);
        arrows.push({ playerId: id, teamId: teamById.get(id) ?? '', from: track[segment], to: track[segment + 1] });
      });
      if (calculateDistance(ballTrack[segment], ballTrack[segment + 1]) > MOVEMENT_THRESHOLD_METERS) longest = Math.max(longest, MIN_SEGMENT_SECONDS);
      durations.push(longest > 0 ? Math.min(MAX_SEGMENT_SECONDS, Math.max(MIN_SEGMENT_SECONDS, longest)) : 0);
      segmentArrows.push(arrows);
    }

    const final = { tacticalSettings: lastStep.tacticalSettings, manualPositions: lastStep.manualPositions, ballPosition: lastStep.ballPosition, ballHolderId: lastStep.ballHolderId ?? null };
    if (durations.every((duration) => duration === 0)) {
      setMovementArrows([]);
      setTacticalSettings(final.tacticalSettings);
      setManualPositions(final.manualPositions);
      setNormalizedBallPosition(final.ballPosition);
      setBallHolderId(final.ballHolderId);
      if (finalIndex !== null) tacticalSequence.setCurrentStepIndex(finalIndex);
      onComplete?.();
      return;
    }

    setMovementArrows(segmentArrows[durations.findIndex((duration) => duration > 0)] ?? []);
    setAnimation({ startTime: performance.now(), durations, trackById, ballTrack, segmentArrows, final, targetIndex: finalIndex, onComplete });
  };

  const runStepTransition = (step: TacticalStep, targetIndex: number | null, onComplete?: () => void) => runTimeline([step], targetIndex, onComplete);

  useEffect(() => {
    if (!animation) return;
    let frame: number;
    let shownSegment = -1;
    const total = animation.durations.reduce((sum, duration) => sum + duration, 0);
    const tick = () => {
      const elapsed = (performance.now() - animation.startTime) / 1000;
      if (elapsed >= total) {
        setTacticalSettings(animation.final.tacticalSettings);
        setManualPositions(animation.final.manualPositions);
        setNormalizedBallPosition(animation.final.ballPosition);
        setBallHolderId(animation.final.ballHolderId);
        setAnimatedPositions(null);
        setAnimatedBall(null);
        if (animation.targetIndex !== null) tacticalSequence.setCurrentStepIndex(animation.targetIndex);
        animation.onComplete?.();
        setAnimation(null);
        return;
      }
      const positions: Record<string, Position> = {};
      Object.entries(animation.trackById).forEach(([id, track]) => { positions[id] = sampleTimeline(track, animation.durations, elapsed); });
      setAnimatedPositions(positions);
      setAnimatedBall(sampleTimeline(animation.ballTrack, animation.durations, elapsed));
      let segment = 0;
      let segmentStart = 0;
      while (segment < animation.durations.length - 1 && elapsed >= segmentStart + animation.durations[segment]) { segmentStart += animation.durations[segment]; segment += 1; }
      if (segment !== shownSegment) { shownSegment = segment; setMovementArrows(animation.segmentArrows[segment] ?? []); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animation]);

  useEffect(() => {
    if (!playbackQueue || playbackQueue.length === 0 || animation) return;
    runTimeline(playbackQueue, null, () => setPlaybackQueue(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playbackQueue, animation]);

  useEffect(() => {
    document.body.dataset.animating = animation ? 'true' : 'false';
    return () => { delete document.body.dataset.animating; };
  }, [animation]);

  const visiblePlayers = useMemo(() => players.filter((player) => isTeamVisible(player.teamId, visibilityMode)), [players, visibilityMode]);
  const playerById = useMemo(() => new Map(players.map((player) => [player.id, player])), [players]);
  const selectedPlayers = useMemo(() => comparison.selectedPlayerIds.map((id) => playerById.get(id)).filter((player): player is Player => Boolean(player)), [comparison.selectedPlayerIds, playerById]);
  const profiles = usePlayerPerformanceProfiles(selectedPlayers);
  const holderPlayer = ballHolderId ? players.find((player) => player.id === ballHolderId) : undefined;
  const ballPosition = animatedBall ?? (holderPlayer ? { x: holderPlayer.position.x + BALL_HOLDER_OFFSET.x, y: holderPlayer.position.y + BALL_HOLDER_OFFSET.y } : normalizedToPitchCoordinates(normalizedBallPosition, pitchDimensions));
  const manualTarget = normalizedTarget ? { position: normalizedToPitchCoordinates(normalizedTarget.position, pitchDimensions), mode: normalizedTarget.mode } : null;
  const target = ballConnected && selectedPlayers.length ? { position: ballPosition, mode: 'ball' as const } : manualTarget;
  const rankedResults = useMemo(() => calculateComparisonRanking(selectedPlayers, target?.position ?? null, profiles), [profiles, selectedPlayers, target?.position]);
  const resultById = useMemo(() => new Map(rankedResults.map((result) => [result.playerId, result])), [rankedResults]);
  const fastestPlayerIds = useMemo(() => selectedPlayers.length > 1 ? rankedResults.filter((result) => result.rank === 1).map((result) => result.playerId) : [], [rankedResults, selectedPlayers.length]);
  const primaryPlayer = selectedPlayers[0] ?? null;
  const primaryResult = primaryPlayer ? resultById.get(primaryPlayer.id) ?? null : null;
  const primaryTeam = primaryPlayer ? teams.find((team) => team.id === primaryPlayer.teamId) ?? null : null;
  const teamCounts = useMemo(() => teams.map((team) => ({ team, count: rosterPlayers.filter((player) => player.teamId === team.id).length })), []);
  const isPlayingMove = playbackQueue !== null;

  const clearSelection = () => { comparison.clear(); setNormalizedTarget(null); setBallConnected(false); setFocusedPlayerId(null); };
  const selectPlayer = (player: Player) => {
    if (comparison.selectedPlayerIds.length === 1 && comparison.selectedPlayerIds[0] === player.id) {
      setNormalizedTarget(null);
      setBallConnected(false);
    }
    comparison.togglePlayer(player.id);
  };
  const changeVisibility = (mode: TeamVisibilityMode) => {
    setVisibilityMode(mode);
    const visibleIds = new Set(players.filter((player) => isTeamVisible(player.teamId, mode)).map((player) => player.id));
    if (!comparison.selectedPlayerIds.some((id) => visibleIds.has(id))) {
      setNormalizedTarget(null);
      setBallConnected(false);
    }
    comparison.retainVisiblePlayers(visibleIds);
    setFocusedPlayerId(null);
  };
  const updateTarget = (position: Position | null, mode: 'live' | 'locked') => {
    if (ballConnected) return;
    setNormalizedTarget(position ? { position: pitchCoordinatesToNormalized(position, pitchDimensions), mode } : null);
  };
  const movePlayer = (playerId: string, position: Position) => setManualPositions((current) => ({ ...current, [playerId]: pitchCoordinatesToNormalized(position, pitchDimensions) }));
  const moveBall = (position: Position) => {
    setBallHolderId(null);
    setNormalizedBallPosition(pitchCoordinatesToNormalized(position, pitchDimensions));
  };
  const toggleBallHolder = (playerId: string) => {
    if (isPlayingMove || animation) return;
    if (ballHolderId === playerId) {
      setNormalizedBallPosition(pitchCoordinatesToNormalized(ballPosition, pitchDimensions));
      setBallHolderId(null);
    } else {
      setBallHolderId(playerId);
    }
  };
  const resetAllPositions = () => {
    setManualPositions({});
    setBallHolderId(null);
    setNormalizedBallPosition({ x: .5, y: .5 });
  };
  const toggleBallConnection = () => {
    if (!selectedPlayers.length) return;
    setNormalizedTarget(null);
    setBallConnected((connected) => !connected);
  };
  const resetTeamPositions = (teamId: 'home' | 'away') => setManualPositions((current) => clearTeamManualPositions(current, rosterPlayers, teamId));
  const changeFormation = (team: 'home' | 'away', formation: FormationId) => {
    resetTeamPositions(team);
    setTacticalSettings((settings) => team === 'home' ? { ...settings, homeFormation: formation } : { ...settings, awayFormation: formation });
  };
  const substitutePlayer = (outgoingId: string, incomingId: string) => {
    if (comparison.selectedPlayerIds.includes(outgoingId)) comparison.togglePlayer(outgoingId);
    setActiveHomeRosterIds((current) => current.map((id) => id === outgoingId ? incomingId : id));
    setManualPositions((current) => {
      const rest = { ...current };
      delete rest[outgoingId];
      return rest;
    });
  };
  const selectBenchPlayer = (playerId: string) => setPendingIncomingId((current) => current === playerId ? null : playerId);
  const substituteAt = (outgoingId: string) => {
    if (!pendingIncomingId) return;
    substitutePlayer(outgoingId, pendingIncomingId);
    setPendingIncomingId(null);
  };

  const addTacticalStep = (label: string) => {
    tacticalSequence.addStep({ tacticalSettings, manualPositions, ballPosition: ballHolderId ? pitchCoordinatesToNormalized(ballPosition, pitchDimensions) : normalizedBallPosition, ballHolderId }, label);
  };
  const selectTacticalStep = (index: number) => {
    const step = tacticalSequence.steps[index];
    if (!step || isPlayingMove) return;
    runStepTransition(step, index);
  };
  const saveCurrentAsMove = (name: string) => notebook.saveMove(name, tacticalSequence.steps);
  const loadMove = (move: TacticalMove) => tacticalSequence.replaceSteps(move.steps);
  const playMove = (move: TacticalMove) => {
    if (!move.steps.length || isPlayingMove) return;
    setPlaybackQueue(move.steps);
  };

  return (
    <main className={styles.app}>
      <header className={styles.header}><div><span className={styles.kicker}>COACHING INTELLIGENCE</span><h1>מפת הגעה למגרש</h1><p>מדידת מרחק ודירוג זמני הגעה לכל נקודה על המגרש</p></div><div className={styles.status}><i /><span>סימולציית אימון</span><small>{visiblePlayers.length}/{players.length} שחקנים מוצגים</small></div></header>
      <section className={styles.workspace}>
        {comparison.selection.mode === 'multi' ? <MultiPlayerComparisonPanel selectedPlayers={selectedPlayers} rankedResults={rankedResults} teams={teams} primaryPlayerId={comparison.selection.primaryPlayerId} target={target} focusedPlayerId={focusedPlayerId} onFocus={setFocusedPlayerId} onClear={clearSelection} /> : <PlayerInfoPanel player={primaryPlayer} team={primaryTeam} profileState={primaryPlayer ? profiles[primaryPlayer.id] ?? idlePerformanceState : idlePerformanceState} target={target} distance={primaryResult && target ? primaryResult.distanceMeters : null} arrivalSeconds={primaryResult?.arrivalTimeSeconds ?? null} onClear={clearSelection} />}
        <div className={styles.pitchColumn}>
          <div className={styles.instruction}><span className={styles.step}>{comparison.selection.mode === 'multi' ? String(selectedPlayers.length).padStart(2, '0') : '01'}</span><p>{ballConnected ? 'גררו את הכדור — המרחקים וזמני ההגעה מתעדכנים מיד' : comparison.selection.mode === 'multi' ? selectedPlayers.length ? `נבחרו ${selectedPlayers.length} שחקנים · קליק ימני על הכדור להשוואה` : 'בחרו שחקנים ולאחר מכן התחברו לכדור בקליק ימני' : primaryPlayer ? 'קליק ימני על הכדור לחיבור, או לחצו על נקודה במגרש' : 'בחרו או גררו שחקן על המגרש'}</p><div className={styles.teamCounts}>{teamCounts.map(({ team, count }) => <span key={team.id}>{team.shortName} {count}</span>)}</div></div>
          {comparison.selection.mode === 'multi' && <ComparisonLegend players={selectedPlayers} teams={teams} focusedPlayerId={focusedPlayerId} onFocus={setFocusedPlayerId} />}
          <FootballPitch players={visiblePlayers} teams={teams} dimensions={pitchDimensions} selectedPlayers={selectedPlayers} comparisonResults={rankedResults} fastestPlayerIds={fastestPlayerIds} focusedPlayerId={focusedPlayerId} displayMode={comparison.selection.mode === 'multi' ? displayMode : 'all'} target={target} playersConnectedToBall={ballConnected} ballPosition={ballPosition} movementArrows={movementArrows} benchPlayers={benchNow} benchProfiles={benchProfiles} pendingIncomingId={pendingIncomingId} onSelectBenchPlayer={selectBenchPlayer} onSubstituteAt={substituteAt} onClearSelection={clearSelection} onSelectPlayer={selectPlayer} onMovePlayer={movePlayer} onMoveBall={moveBall} onToggleBallHolder={toggleBallHolder} onToggleBallConnection={toggleBallConnection} onLiveTarget={(position) => updateTarget(position, 'live')} onLockTarget={(position) => updateTarget(position, 'locked')} onComparisonFocus={setFocusedPlayerId} tacticalSteps={tacticalSequence.steps} tacticalCurrentStepIndex={tacticalSequence.currentStepIndex} onAddTacticalStep={addTacticalStep} onSelectTacticalStep={selectTacticalStep} onRemoveTacticalStep={tacticalSequence.removeStep} onClearAllTacticalSteps={tacticalSequence.clearAllSteps} tacticalMoves={notebook.moves} canSaveCurrentMove={tacticalSequence.steps.length > 0} onSaveCurrentMove={saveCurrentAsMove} onLoadMove={loadMove} onDeleteMove={notebook.deleteMove} onPlayMove={playMove} isPlayingMove={isPlayingMove} settingsPanel={<div className={styles.configuration} aria-label="הגדרות טקטיות ומידות המגרש">
            <FormationSelector id="home-formation" label="מערך הקבוצה שלי" value={tacticalSettings.homeFormation} onChange={(formation) => changeFormation('home', formation)} /><FormationSelector id="away-formation" label="מערך הקבוצה היריבה" value={tacticalSettings.awayFormation} onChange={(formation) => changeFormation('away', formation)} /><PitchSettings dimensions={pitchDimensions} onChange={setPitchDimensions} />
            <TeamVisibilityControl value={visibilityMode} onChange={changeVisibility} /><PlayerSelectionModeControl value={comparison.selection.mode} onChange={comparison.setMode} />
            {comparison.selection.mode === 'multi' && <ComparisonDisplayControl value={displayMode} onChange={setDisplayMode} />}
            <div className={styles.resetControls}><span>איפוס מיקומים</span><div><button type="button" onClick={() => resetTeamPositions('home')}>הקבוצה שלי</button><button type="button" onClick={() => resetTeamPositions('away')}>הקבוצה היריבה</button><button type="button" onClick={resetAllPositions}>אפס הכול</button></div></div>
            {comparison.message && <div className={styles.comparisonMessage} role="alert">{comparison.message}</div>}
          </div>} />
        </div>
      </section>
    </main>
  );
}

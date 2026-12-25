import { useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { BallMarker } from '../BallMarker/BallMarker';
import { DistanceLine } from '../DistanceLine/DistanceLine';
import { PlayerMarker } from '../PlayerMarker/PlayerMarker';
import { TargetMarker } from '../TargetMarker/TargetMarker';
import { PassStatsOverlay } from '../PassStatsOverlay';
import { PassLinkPanel } from '../PassLinkPanel/PassLinkPanel';
import { SquadPanel } from '../SquadPanel/SquadPanel';
import { TacticalSequencePanel } from '../TacticalSequencePanel/TacticalSequencePanel';
import { TacticalMovesNotebook } from '../TacticalMovesNotebook/TacticalMovesNotebook';
import { usePlayerDrag } from '../../hooks/usePlayerDrag';
import { useBallDrag } from '../../hooks/useBallDrag';
import { screenCoordinatesToPitchCoordinates } from '../../utils/coordinateConversion';
import { calculateDistance } from '../../utils/distanceCalculation';
import type { TacticalMove } from '../../hooks/useTacticalMovesNotebook';
import type { ComparisonDisplayMode, PerformanceProfileState, PitchDimensions, Player, PlayerComparisonResult, Position, TacticalStep, TargetState, Team } from '../../types/football';
import styles from './FootballPitch.module.css';

type MovementArrow = { playerId: string; teamId: string; from: Position; to: Position };
type ActiveTool = 'none' | 'distance' | 'pass' | 'chain' | 'area' | 'curve';
type CurveDraft = { from: Position; to: Position; bow: number };
type Annotation =
  | { id: string; kind: 'measure'; from: Position; to: Position; distanceOnly: boolean }
  | { id: string; kind: 'chain'; points: Position[]; filled: boolean }
  | { id: string; kind: 'curve'; from: Position; to: Position; bow: number };

type Props = {
  players: Player[];
  teams: Team[];
  dimensions: PitchDimensions;
  selectedPlayers: Player[];
  comparisonResults: PlayerComparisonResult[];
  fastestPlayerIds: string[];
  focusedPlayerId: string | null;
  displayMode: ComparisonDisplayMode;
  target: TargetState | null;
  playersConnectedToBall: boolean;
  ballPosition: Position;
  movementArrows: MovementArrow[];
  benchPlayers: Player[];
  benchProfiles: Record<string, PerformanceProfileState>;
  pendingIncomingId: string | null;
  onSelectBenchPlayer: (playerId: string) => void;
  onSubstituteAt: (outgoingId: string) => void;
  onClearSelection: () => void;
  onSelectPlayer: (player: Player) => void;
  onMovePlayer: (playerId: string, position: Position) => void;
  onToggleBallHolder?: (playerId: string) => void;
  onMoveBall: (position: Position) => void;
  onToggleBallConnection: () => void;
  onLiveTarget: (position: Position | null) => void;
  onLockTarget: (position: Position) => void;
  onComparisonFocus: (playerId: string | null) => void;
  tacticalSteps: TacticalStep[];
  tacticalCurrentStepIndex: number | null;
  onAddTacticalStep: (label: string) => void;
  onSelectTacticalStep: (index: number) => void;
  onRemoveTacticalStep: (id: string) => void;
  onClearAllTacticalSteps: () => void;
  tacticalMoves: TacticalMove[];
  canSaveCurrentMove: boolean;
  onSaveCurrentMove: (name: string) => void;
  onLoadMove: (move: TacticalMove) => void;
  onDeleteMove: (id: string) => void;
  onPlayMove: (move: TacticalMove) => void;
  isPlayingMove: boolean;
  settingsPanel: ReactNode;
};

const MIN_SIZE_MULTIPLIER = 0.6;
const MAX_SIZE_MULTIPLIER = 1.8;
const BASE_PLAYER_SCALE = 0.65;
const BASE_BALL_SCALE = 0.65;
const ZONE_COLUMNS = 6;
const ZONE_ROWS = 3;

function curveGeometryOf(from: Position, to: Position, bow: number) {
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  return {
    control: { x: mid.x + 2 * bow * px, y: mid.y + 2 * bow * py },
    peak: { x: mid.x + bow * px, y: mid.y + bow * py },
  };
}

export function FootballPitch(props: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [tacticsOpen, setTacticsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeTool, setActiveTool] = useState<ActiveTool>('none');
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [measureDraft, setMeasureDraft] = useState<{ from: Position; to: Position } | null>(null);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [passLink, setPassLink] = useState<{ passerId: string | null; receiverId: string | null }>({ passerId: null, receiverId: null });
  const [chainPlayerIds, setChainPlayerIds] = useState<string[]>([]);
  const [curveDraft, setCurveDraft] = useState<CurveDraft | null>(null);
  const [isDrawingCurve, setIsDrawingCurve] = useState(false);
  const [isBowingCurve, setIsBowingCurve] = useState(false);
  const [sizeMultiplier, setSizeMultiplier] = useState(1);
  const [showNames, setShowNames] = useState(true);
  const [showNumbers, setShowNumbers] = useState(true);
  const [showZones, setShowZones] = useState(false);
  const teamById = useMemo(() => new Map(props.teams.map((team) => [team.id, team])), [props.teams]);
  const visiblePlayerIds = useMemo(() => props.players.map((player) => player.id), [props.players]);
  const resultById = useMemo(() => new Map(props.comparisonResults.map((result) => [result.playerId, result])), [props.comparisonResults]);
  const playerScale = BASE_PLAYER_SCALE * sizeMultiplier;
  const ballScale = BASE_BALL_SCALE * sizeMultiplier;

  const pushAnnotation = (annotation: Annotation extends infer A ? (A extends { id: string } ? Omit<A, 'id'> : never) : never) => {
    const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setAnnotations((current) => [...current, { ...annotation, id } as Annotation]);
  };
  const undoAnnotation = () => setAnnotations((current) => current.slice(0, -1));

  const commitPendingChain = () => {
    if (chainPlayerIds.length < 2) return;
    const points = chainPlayerIds
      .map((id) => props.players.find((player) => player.id === id))
      .filter((player): player is Player => Boolean(player))
      .map((player) => player.position);
    if (points.length < 2) return;
    pushAnnotation({ kind: 'chain', points, filled: activeTool === 'area' && points.length >= 3 });
  };
  const commitPendingCurve = () => {
    if (!curveDraft) return;
    if (calculateDistance(curveDraft.from, curveDraft.to) <= 0.5) return;
    pushAnnotation({ kind: 'curve', from: curveDraft.from, to: curveDraft.to, bow: curveDraft.bow });
  };

  const toggleTool = (tool: ActiveTool) => {
    commitPendingChain();
    commitPendingCurve();
    setActiveTool((current) => (current === tool ? 'none' : tool));
    setMeasureDraft(null);
    setPassLink({ passerId: null, receiverId: null });
    setChainPlayerIds([]);
    setCurveDraft(null);
    setIsDrawingCurve(false);
    setIsBowingCurve(false);
  };
  const clearEverything = () => {
    props.onClearSelection();
    setMeasureDraft(null);
    setPassLink({ passerId: null, receiverId: null });
    setChainPlayerIds([]);
    setCurveDraft(null);
    setIsDrawingCurve(false);
    setIsBowingCurve(false);
    setAnnotations([]);
  };
  const adjustSize = (delta: number) => {
    setSizeMultiplier((current) => Math.min(MAX_SIZE_MULTIPLIER, Math.max(MIN_SIZE_MULTIPLIER, Math.round((current + delta) * 10) / 10)));
  };

  const handlePassPlayerSelect = (player: Player) => {
    setPassLink((current) => {
      if (!current.passerId) return { passerId: player.id, receiverId: null };
      if (player.id === current.passerId) return { passerId: null, receiverId: null };
      return { ...current, receiverId: player.id };
    });
  };
  const clearPassLink = () => setPassLink({ passerId: null, receiverId: null });

  const handleChainPlayerSelect = (player: Player) => {
    setChainPlayerIds((current) => (current[current.length - 1] === player.id ? current : [...current, player.id]));
  };

  const handlePlayerClick = props.pendingIncomingId
    ? (player: Player) => { if (player.teamId === 'home') props.onSubstituteAt(player.id); }
    : activeTool === 'pass'
      ? handlePassPlayerSelect
      : activeTool === 'chain' || activeTool === 'area'
        ? handleChainPlayerSelect
        : props.onSelectPlayer;

  const { getPointerHandlers, draggingPlayerId, isDragging: isPlayerDragging } = usePlayerDrag({ svgRef, dimensions: props.dimensions, visiblePlayerIds, onSelect: handlePlayerClick, onMove: props.onMovePlayer });
  const { pointerHandlers: ballPointerHandlers, dragging: isBallDragging } = useBallDrag({ svgRef, dimensions: props.dimensions, onMove: props.onMoveBall });
  const isDragging = isPlayerDragging || isBallDragging;
  const { lengthMeters: length, widthMeters: width } = props.dimensions;
  const centerX = length / 2;
  const centerY = width / 2;
  const inset = Math.min(1.6, width * .024);
  const penaltyTop = centerY - 20.16;
  const goalAreaTop = centerY - 9.16;
  const selectedPlayerIds = new Set(props.selectedPlayers.map((player) => player.id));
  const fastestPlayerIds = new Set(props.fastestPlayerIds);
  const emphasizedPlayerIds = props.focusedPlayerId
    ? new Set([props.focusedPlayerId])
    : props.displayMode === 'fastest'
      ? fastestPlayerIds
      : props.displayMode === 'focused' && props.selectedPlayers[0]
        ? new Set([props.selectedPlayers[0].id])
        : new Set<string>();

  const passLinkPasser = passLink.passerId ? props.players.find((player) => player.id === passLink.passerId) ?? null : null;
  const passLinkReceiver = passLink.receiverId ? props.players.find((player) => player.id === passLink.receiverId) ?? null : null;
  const chainPlayers = chainPlayerIds.map((id) => props.players.find((player) => player.id === id)).filter((player): player is Player => Boolean(player));
  const chainPoints = chainPlayers.map((player) => `${player.position.x},${player.position.y}`).join(' ');
  const zoneColumnWidth = length / ZONE_COLUMNS;
  const zoneRowHeight = width / ZONE_ROWS;

  const eventToPitchPosition = (event: MouseEvent<SVGSVGElement | SVGCircleElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    return rect ? screenCoordinatesToPitchCoordinates({ x: event.clientX, y: event.clientY }, rect, props.dimensions) : null;
  };
  const handleMeasureStart = (event: MouseEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    if (activeTool === 'distance' || activeTool === 'pass') {
      const position = eventToPitchPosition(event);
      if (position) {
        setIsMeasuring(true);
        setMeasureDraft({ from: position, to: position });
      }
      return;
    }
    if (activeTool === 'curve') {
      commitPendingCurve();
      const position = eventToPitchPosition(event);
      if (position) {
        setIsDrawingCurve(true);
        setCurveDraft({ from: position, to: position, bow: 0 });
      }
    }
  };
  const handleMeasureEnd = () => {
    if (isMeasuring && measureDraft && calculateDistance(measureDraft.from, measureDraft.to) > 0.5) {
      pushAnnotation({ kind: 'measure', from: measureDraft.from, to: measureDraft.to, distanceOnly: activeTool === 'distance' });
    }
    setIsMeasuring(false);
    setIsDrawingCurve(false);
    setIsBowingCurve(false);
  };
  const startBowingCurve = (event: MouseEvent<SVGCircleElement>) => {
    event.stopPropagation();
    setIsBowingCurve(true);
  };
  const handleMove = (event: MouseEvent<SVGSVGElement>) => {
    if (isMeasuring) {
      const position = eventToPitchPosition(event);
      if (position) setMeasureDraft((current) => current && { ...current, to: position });
      return;
    }
    if (isDrawingCurve) {
      const position = eventToPitchPosition(event);
      if (position) setCurveDraft((current) => current && { ...current, to: position });
      return;
    }
    if (isBowingCurve && curveDraft) {
      const position = eventToPitchPosition(event);
      if (position) {
        const mid = { x: (curveDraft.from.x + curveDraft.to.x) / 2, y: (curveDraft.from.y + curveDraft.to.y) / 2 };
        const dx = curveDraft.to.x - curveDraft.from.x;
        const dy = curveDraft.to.y - curveDraft.from.y;
        const len = Math.hypot(dx, dy) || 1;
        const px = -dy / len;
        const py = dx / len;
        const bow = (position.x - mid.x) * px + (position.y - mid.y) * py;
        setCurveDraft((current) => current && { ...current, bow });
      }
      return;
    }
    if (!props.selectedPlayers.length || props.target?.mode === 'locked' || props.playersConnectedToBall || isDragging) return;
    props.onLiveTarget(eventToPitchPosition(event));
  };
  const handleClick = (event: MouseEvent<SVGSVGElement>) => {
    if (activeTool !== 'none' || !props.selectedPlayers.length || props.playersConnectedToBall) return;
    const position = eventToPitchPosition(event);
    if (position) props.onLockTarget(position);
  };
  const primaryResult = props.selectedPlayers.length === 1 ? resultById.get(props.selectedPlayers[0].id) : null;
  const labelX = props.target ? Math.min(length - 10, Math.max(10, props.target.position.x)) : 0;
  const labelY = props.target ? Math.max(8, props.target.position.y - 5.5) : 0;

  const liveCurveGeometry = curveDraft ? curveGeometryOf(curveDraft.from, curveDraft.to, curveDraft.bow) : null;

  return (
    <div className={styles.shell}>
      <div className={styles.pitchHeader}><span><i className={`${styles.legendDot} ${styles.home}`} /> {props.teams[0].name}</span><span className={styles.ballLegend}><i>⚽</i> כדור המשחק · גרירה · קליק ימני לחיבור</span><span><i className={`${styles.legendDot} ${styles.away}`} /> {props.teams[1].name}</span></div>
      <div style={{ position: 'relative' }}>
        <svg ref={svgRef} className={`${styles.pitch} ${props.selectedPlayers.length || activeTool !== 'none' ? styles.active : ''}`} viewBox={`0 0 ${length} ${width}`} onMouseMove={handleMove} onMouseDown={handleMeasureStart} onMouseUp={handleMeasureEnd} onMouseLeave={() => props.target?.mode !== 'locked' && props.onLiveTarget(null)} onClick={handleClick} role="application" aria-label="מגרש כדורגל אינטראקטיבי" data-testid="football-pitch">
          <defs>
            <linearGradient id="grass" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1c6b4b" /><stop offset="1" stopColor="#13553c" /></linearGradient>
            <pattern id="stripes" width={length / 7} height={width} patternUnits="userSpaceOnUse"><rect width={length / 14} height={width} fill="rgba(255,255,255,.026)" /></pattern>
            <filter id="lineGlow"><feGaussianBlur stdDeviation=".5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <marker id="passArrowHead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 Z" fill="#ffe586" />
            </marker>
            <marker id="curveArrowHead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 Z" fill="#c792ea" />
            </marker>
            <marker id="moveArrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 Z" fill="#2276f3" />
            </marker>
            <marker id="moveArrowRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 Z" fill="#ec445d" />
            </marker>
          </defs>
          <rect width={length} height={width} rx="1.2" fill="url(#grass)" /><rect width={length} height={width} rx="1.2" fill="url(#stripes)" />
          <g className={styles.markings}>
            <rect x={inset} y={inset} width={length - inset * 2} height={width - inset * 2} rx=".3" /><path d={`M${centerX} ${inset}V${width - inset}`} /><circle cx={centerX} cy={centerY} r="9.15" /><circle className={styles.solid} cx={centerX} cy={centerY} r=".55" />
            <path d={`M${inset} ${penaltyTop}H${inset + 16.5}V${penaltyTop + 40.32}H${inset} M${length - inset} ${penaltyTop}H${length - inset - 16.5}V${penaltyTop + 40.32}H${length - inset}`} /><path d={`M${inset} ${goalAreaTop}H${inset + 5.5}V${goalAreaTop + 18.32}H${inset} M${length - inset} ${goalAreaTop}H${length - inset - 5.5}V${goalAreaTop + 18.32}H${length - inset}`} />
            <circle className={styles.solid} cx={inset + 11} cy={centerY} r=".45" /><circle className={styles.solid} cx={length - inset - 11} cy={centerY} r=".45" /><path d={`M${inset} ${centerY - 3.66}H.15V${centerY + 3.66}H${inset} M${length - inset} ${centerY - 3.66}H${length - .15}V${centerY + 3.66}H${length - inset}`} />
          </g>

          {showZones && (
            <g className={styles.zoneGrid} aria-hidden="true">
              {Array.from({ length: ZONE_COLUMNS * ZONE_ROWS }, (_, index) => {
                const col = Math.floor(index / ZONE_ROWS);
                const row = index % ZONE_ROWS;
                const x = col * zoneColumnWidth;
                const y = row * zoneRowHeight;
                const cx = x + zoneColumnWidth / 2;
                const cy = y + zoneRowHeight / 2;
                return (
                  <g key={`zone-${index}`}>
                    <rect x={x} y={y} width={zoneColumnWidth} height={zoneRowHeight} className={col % 2 === 0 ? styles.zoneShadeA : styles.zoneShadeB} />
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central">{index + 1}</text>
                  </g>
                );
              })}
              {Array.from({ length: ZONE_COLUMNS - 1 }, (_, i) => i + 1).map((i) => (
                <line key={`zone-v-${i}`} x1={zoneColumnWidth * i} y1={0} x2={zoneColumnWidth * i} y2={width} />
              ))}
              {Array.from({ length: ZONE_ROWS - 1 }, (_, i) => i + 1).map((i) => (
                <line key={`zone-h-${i}`} x1={0} y1={zoneRowHeight * i} x2={length} y2={zoneRowHeight * i} />
              ))}
            </g>
          )}

          {props.target && props.selectedPlayers.map((player, index) => <DistanceLine key={player.id} player={player} target={props.target!.position} styleIndex={index} fastest={fastestPlayerIds.has(player.id)} focused={props.focusedPlayerId === player.id} dimmed={Boolean(emphasizedPlayerIds.size && !emphasizedPlayerIds.has(player.id))} onFocus={props.onComparisonFocus} />)}

          {props.movementArrows.map((arrow) => {
            const team = teamById.get(arrow.teamId);
            const color = team?.color === 'blue' ? '#2276f3' : '#ec445d';
            const marker = team?.color === 'blue' ? 'url(#moveArrowBlue)' : 'url(#moveArrowRed)';
            return (
              <line
                key={arrow.playerId}
                x1={arrow.from.x} y1={arrow.from.y}
                x2={arrow.to.x} y2={arrow.to.y}
                stroke={color} strokeWidth={0.5} strokeOpacity={0.85}
                markerEnd={marker}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

          {annotations.map((annotation) => {
            if (annotation.kind === 'measure') {
              return (
                <line
                  key={annotation.id}
                  x1={annotation.from.x} y1={annotation.from.y}
                  x2={annotation.to.x} y2={annotation.to.y}
                  stroke="#ffe586" strokeWidth={0.5}
                  markerEnd="url(#passArrowHead)"
                  vectorEffect="non-scaling-stroke"
                />
              );
            }
            if (annotation.kind === 'curve') {
              const geometry = curveGeometryOf(annotation.from, annotation.to, annotation.bow);
              return (
                <path
                  key={annotation.id}
                  d={`M ${annotation.from.x} ${annotation.from.y} Q ${geometry.control.x} ${geometry.control.y} ${annotation.to.x} ${annotation.to.y}`}
                  fill="none"
                  stroke="#c792ea"
                  strokeWidth={0.55}
                  markerEnd="url(#curveArrowHead)"
                  vectorEffect="non-scaling-stroke"
                />
              );
            }
            const points = annotation.points.map((point) => `${point.x},${point.y}`).join(' ');
            return annotation.filled ? (
              <polygon key={annotation.id} points={points} fill="#4fc3f7" fillOpacity={0.22} stroke="#4fc3f7" strokeWidth={0.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            ) : (
              <polyline key={annotation.id} points={points} fill="none" stroke="#4fc3f7" strokeWidth={0.6} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            );
          })}

          {activeTool === 'chain' && chainPoints && (
            <polyline
              points={chainPoints}
              fill="none"
              stroke="#4fc3f7"
              strokeWidth={0.6}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {activeTool === 'area' && chainPlayers.length === 2 && (
            <polyline
              points={chainPoints}
              fill="none"
              stroke="#4fc3f7"
              strokeWidth={0.6}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {activeTool === 'area' && chainPlayers.length >= 3 && (
            <polygon
              points={chainPoints}
              fill="#4fc3f7"
              fillOpacity={0.22}
              stroke="#4fc3f7"
              strokeWidth={0.6}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {(activeTool === 'chain' || activeTool === 'area') && chainPlayers.map((player) => (
            <circle key={`chain-dot-${player.id}`} cx={player.position.x} cy={player.position.y} r="1.1" fill="#4fc3f7" stroke="#0b1513" strokeWidth=".3" vectorEffect="non-scaling-stroke" />
          ))}

          {curveDraft && liveCurveGeometry && (
            <g>
              <path
                d={`M ${curveDraft.from.x} ${curveDraft.from.y} Q ${liveCurveGeometry.control.x} ${liveCurveGeometry.control.y} ${curveDraft.to.x} ${curveDraft.to.y}`}
                fill="none"
                stroke="#c792ea"
                strokeWidth={0.55}
                markerEnd="url(#curveArrowHead)"
                vectorEffect="non-scaling-stroke"
              />
              {!isDrawingCurve && (
                <circle
                  cx={liveCurveGeometry.peak.x}
                  cy={liveCurveGeometry.peak.y}
                  r="1.3"
                  className={styles.curveHandle}
                  onMouseDown={startBowingCurve}
                />
              )}
            </g>
          )}

          {props.players.map((player) => {
            const team = teamById.get(player.teamId);
            const selected = selectedPlayerIds.has(player.id);
            return team ? <PlayerMarker key={player.id} player={player} team={team} selected={selected} fastest={fastestPlayerIds.has(player.id)} focused={props.focusedPlayerId === player.id} dimmed={Boolean(selected && emphasizedPlayerIds.size && !emphasizedPlayerIds.has(player.id))} dragging={draggingPlayerId === player.id} scale={playerScale} showName={showNames} showNumber={showNumbers} onSelect={handlePlayerClick} onToggleBall={props.onToggleBallHolder} onComparisonFocus={props.onComparisonFocus} pointerHandlers={getPointerHandlers(player)} /> : null;
          })}

          {props.target && props.target.mode !== 'ball' && <TargetMarker position={props.target.position} locked={props.target.mode === 'locked'} />}
          {props.target && primaryResult && <g className={styles.floatingLabel} transform={`translate(${labelX} ${labelY})`} aria-hidden="true"><rect x="-10.5" y="-3.4" width="21" height="6.8" rx="1.5" /><text textAnchor="middle" y="-.45">{primaryResult.distanceMeters.toFixed(1)} מ׳</text><text className={styles.timeText} textAnchor="middle" y="2.05">{primaryResult.arrivalTimeSeconds === null ? 'אין נתונים' : `${primaryResult.arrivalTimeSeconds.toFixed(2)} שנ׳`}</text></g>}
          <BallMarker position={props.ballPosition} dimensions={props.dimensions} dragging={isBallDragging} playersConnected={props.playersConnectedToBall} canConnect={Boolean(props.selectedPlayers.length)} scale={ballScale} onMove={props.onMoveBall} onToggleConnection={props.onToggleBallConnection} pointerHandlers={ballPointerHandlers} />
          {measureDraft && (
            <line
              x1={measureDraft.from.x} y1={measureDraft.from.y}
              x2={measureDraft.to.x} y2={measureDraft.to.y}
              stroke="#ffe586" strokeWidth={0.5}
              markerEnd="url(#passArrowHead)"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {passLinkPasser && passLinkReceiver && (
            <line
              x1={passLinkPasser.position.x} y1={passLinkPasser.position.y}
              x2={passLinkReceiver.position.x} y2={passLinkReceiver.position.y}
              stroke="#ffe586" strokeWidth={0.6}
              markerEnd="url(#passArrowHead)"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        <div className={styles.toolbarOverlay}>
          <div className={styles.sizeControl}>
            <button type="button" className={styles.sizeButton} onClick={() => adjustSize(-0.1)} title="הקטן שחקנים וכדור">−</button>
            <span className={styles.sizeValue}>{Math.round(sizeMultiplier * 100)}%</span>
            <button type="button" className={styles.sizeButton} onClick={() => adjustSize(0.1)} title="הגדל שחקנים וכדור">+</button>
          </div>
          <button type="button" className={`${styles.toolButton} ${showNames ? styles.toolActive : ''}`} onClick={() => setShowNames((value) => !value)} aria-pressed={showNames} title="הצג/הסתר שמות">
            Aa
          </button>
          <button type="button" className={`${styles.toolButton} ${showNumbers ? styles.toolActive : ''}`} onClick={() => setShowNumbers((value) => !value)} aria-pressed={showNumbers} title="הצג/הסתר מספרים">
            #
          </button>
          <button type="button" className={`${styles.toolButton} ${activeTool === 'distance' ? styles.toolActive : ''}`} onClick={() => toggleTool('distance')} aria-pressed={activeTool === 'distance'} title="מדידת מרחק">
            📏
          </button>
          <button type="button" className={`${styles.toolButton} ${activeTool === 'pass' ? styles.toolActive : ''}`} onClick={() => toggleTool('pass')} aria-pressed={activeTool === 'pass'} title="מדידת מסירה">
            ⚽
          </button>
          <button type="button" className={`${styles.toolButton} ${settingsOpen ? styles.toolActive : ''}`} onClick={() => setSettingsOpen((value) => !value)} aria-expanded={settingsOpen} title="הגדרות מגרש, מערכים והצגה">
            🏟️
          </button>
          <button type="button" className={styles.toolButton} onClick={() => setToolbarOpen((value) => !value)} aria-expanded={toolbarOpen} title="עוד כלי מדידה וציור">
            🛠️
          </button>
          <button type="button" className={`${styles.toolButton} ${tacticsOpen ? styles.toolActive : ''}`} onClick={() => setTacticsOpen((value) => !value)} aria-expanded={tacticsOpen} title="שלבים טקטיים ומחברת מהלכים">
            📋
          </button>
        </div>

        {toolbarOpen && (
          <div className={styles.toolbarFlyout}>
            <button type="button" className={`${styles.toolButton} ${showZones ? styles.toolActive : ''}`} onClick={() => setShowZones((value) => !value)} aria-pressed={showZones} title="הצג/הסתר רשת 18 אזורים טקטית">
              18
            </button>
            <button type="button" className={`${styles.toolButton} ${activeTool === 'chain' ? styles.toolActive : ''}`} onClick={() => toggleTool('chain')} aria-pressed={activeTool === 'chain'} title="קו טקטי - חיבור שחקנים">
              🔗
            </button>
            <button type="button" className={`${styles.toolButton} ${activeTool === 'area' ? styles.toolActive : ''}`} onClick={() => toggleTool('area')} aria-pressed={activeTool === 'area'} title="שטח טקטי - מילוי אזור">
              🔺
            </button>
            <button type="button" className={`${styles.toolButton} ${activeTool === 'curve' ? styles.toolActive : ''}`} onClick={() => toggleTool('curve')} aria-pressed={activeTool === 'curve'} title="חץ מעוקל - הגבהה/ריצה מעוקלת">
              ↝
            </button>
            <button type="button" className={styles.toolButton} onClick={undoAnnotation} disabled={annotations.length === 0} title="בטל את הציור האחרון">
              ↶
            </button>
            <button type="button" className={`${styles.toolButton} ${styles.trashButton}`} onClick={clearEverything} title="נקה הכול">
              🗑️
            </button>
          </div>
        )}

        {settingsOpen && (
          <div className={styles.settingsFlyout}>{props.settingsPanel}</div>
        )}

        {tacticsOpen && (
          <div className={styles.tacticsPanel}>
            <TacticalSequencePanel
              steps={props.tacticalSteps}
              currentStepIndex={props.tacticalCurrentStepIndex}
              onAddStep={props.onAddTacticalStep}
              onSelectStep={props.onSelectTacticalStep}
              onRemoveStep={props.onRemoveTacticalStep}
              onClearAll={props.onClearAllTacticalSteps}
            />
            <TacticalMovesNotebook
              moves={props.tacticalMoves}
              canSaveCurrent={props.canSaveCurrentMove}
              onSaveCurrent={props.onSaveCurrentMove}
              onLoadMove={props.onLoadMove}
              onDeleteMove={props.onDeleteMove}
              onPlayMove={props.onPlayMove}
              isPlaying={props.isPlayingMove}
            />
          </div>
        )}

        {(activeTool === 'chain' || activeTool === 'area') && (
          <div className={styles.chainHint}>
            {chainPlayerIds.length === 0
              ? activeTool === 'area' ? 'לחצו על 3+ שחקנים למילוי שטח' : 'לחצו על שחקנים ברצף לחיבורם'
              : `${chainPlayerIds.length} שחקנים מחוברים`}
          </div>
        )}

        {activeTool === 'curve' && (
          <div className={styles.chainHint}>
            {!curveDraft ? 'מתחו חץ בין שתי נקודות' : 'גררו את הנקודה הסגולה באמצע כדי לעקם'}
          </div>
        )}

        <div className={styles.benchOverlay}>
          <SquadPanel
            bench={props.benchPlayers}
            profiles={props.benchProfiles}
            pendingIncomingId={props.pendingIncomingId}
            onSelectBenchPlayer={props.onSelectBenchPlayer}
          />
        </div>

        {measureDraft && (
          <div
            style={{
              position: 'absolute',
              left: `${((measureDraft.from.x + measureDraft.to.x) / 2 / length) * 100}%`,
              top: `${((measureDraft.from.y + measureDraft.to.y) / 2 / width) * 100}%`,
              transform: 'translate(-50%, -120%)',
              pointerEvents: 'none',
            }}
          >
            <PassStatsOverlay from={measureDraft.from} to={measureDraft.to} onClear={() => setMeasureDraft(null)} distanceOnly={activeTool === 'distance'} />
          </div>
        )}

        {passLinkPasser && (
          <div className={styles.passLinkOverlay}>
            <PassLinkPanel
              passer={passLinkPasser}
              receiver={passLinkReceiver}
              passerTeam={teamById.get(passLinkPasser.teamId) ?? null}
              receiverTeam={passLinkReceiver ? teamById.get(passLinkReceiver.teamId) ?? null : null}
              onClear={clearPassLink}
            />
          </div>
        )}
      </div>
      {!props.selectedPlayers.length && activeTool === 'none' && <div className={styles.pitchHint}>בחרו שחקן כדי להתחיל, או לחצו על 📏/⚽/🛠️/📋 למדידה חופשית</div>}
    </div>
  );
}

import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { PitchDimensions, Player, Position } from '../types/football';
import { screenCoordinatesToPitchCoordinates } from '../utils/coordinateConversion';

export const PLAYER_DRAG_THRESHOLD_PX = 4;

type ActivePointer = {
  pointerId: number;
  player: Player;
  startX: number;
  startY: number;
  dragging: boolean;
  element: SVGGElement;
};

type Options = {
  svgRef: RefObject<SVGSVGElement | null>;
  dimensions: PitchDimensions;
  visiblePlayerIds: string[];
  onSelect: (player: Player) => void;
  onShiftSelect?: (player: Player) => void;
  onMove: (playerId: string, position: Position) => void;
};

export function usePlayerDrag({ svgRef, dimensions, visiblePlayerIds, onSelect, onShiftSelect, onMove }: Options) {
  const activeRef = useRef<ActivePointer | null>(null);
  const [draggingPlayerId, setDraggingPlayerId] = useState<string | null>(null);

  const releaseActivePointer = () => {
    const active = activeRef.current;
    if (active?.element.hasPointerCapture?.(active.pointerId)) {
      active.element.releasePointerCapture(active.pointerId);
    }
    activeRef.current = null;
    setDraggingPlayerId(null);
  };

  useEffect(() => {
    const active = activeRef.current;
    if (active && !visiblePlayerIds.includes(active.player.id)) releaseActivePointer();
  }, [visiblePlayerIds]);

  const pointerPosition = (event: PointerEvent<SVGGElement>): Position | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return screenCoordinatesToPitchCoordinates({ x: event.clientX, y: event.clientY }, rect, dimensions);
  };

  const getPointerHandlers = (player: Player) => ({
    onPointerDown: (event: PointerEvent<SVGGElement>) => {
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      activeRef.current = {
        pointerId: event.pointerId,
        player,
        startX: event.clientX,
        startY: event.clientY,
        dragging: false,
        element: event.currentTarget,
      };
    },
    onPointerMove: (event: PointerEvent<SVGGElement>) => {
      const active = activeRef.current;
      if (!active || active.pointerId !== event.pointerId || active.player.id !== player.id) return;
      event.preventDefault();
      event.stopPropagation();
      const movement = Math.hypot(event.clientX - active.startX, event.clientY - active.startY);
      if (!active.dragging && movement >= PLAYER_DRAG_THRESHOLD_PX) {
        active.dragging = true;
        setDraggingPlayerId(player.id);
      }
      if (active.dragging) {
        const position = pointerPosition(event);
        if (position) onMove(player.id, position);
      }
    },
    onPointerUp: (event: PointerEvent<SVGGElement>) => {
      const active = activeRef.current;
      if (!active || active.pointerId !== event.pointerId || active.player.id !== player.id) return;
      event.stopPropagation();
      if (active.dragging) {
        event.preventDefault();
      } else if (event.shiftKey && onShiftSelect) {
        onShiftSelect(player);
      } else {
        onSelect(player);
      }
      releaseActivePointer();
    },
    onPointerCancel: (event: PointerEvent<SVGGElement>) => {
      if (activeRef.current?.pointerId !== event.pointerId) return;
      event.stopPropagation();
      releaseActivePointer();
    },
  });

  return {
    getPointerHandlers,
    draggingPlayerId,
    isDragging: draggingPlayerId !== null,
  };
}

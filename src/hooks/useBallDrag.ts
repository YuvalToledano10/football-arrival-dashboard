import { useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { PitchDimensions, Position } from '../types/football';
import { screenCoordinatesToPitchCoordinates } from '../utils/coordinateConversion';

type ActivePointer = {
  pointerId: number;
  element: SVGGElement;
};

type Options = {
  svgRef: RefObject<SVGSVGElement | null>;
  dimensions: PitchDimensions;
  onMove: (position: Position) => void;
};

export function useBallDrag({ svgRef, dimensions, onMove }: Options) {
  const activeRef = useRef<ActivePointer | null>(null);
  const [dragging, setDragging] = useState(false);

  const release = () => {
    const active = activeRef.current;
    if (active?.element.hasPointerCapture?.(active.pointerId)) active.element.releasePointerCapture(active.pointerId);
    activeRef.current = null;
    setDragging(false);
  };

  const moveToPointer = (event: PointerEvent<SVGGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    onMove(screenCoordinatesToPitchCoordinates({ x: event.clientX, y: event.clientY }, rect, dimensions));
  };

  const pointerHandlers = {
    onPointerDown: (event: PointerEvent<SVGGElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      activeRef.current = { pointerId: event.pointerId, element: event.currentTarget };
      setDragging(true);
    },
    onPointerMove: (event: PointerEvent<SVGGElement>) => {
      if (activeRef.current?.pointerId !== event.pointerId) return;
      event.preventDefault();
      event.stopPropagation();
      moveToPointer(event);
    },
    onPointerUp: (event: PointerEvent<SVGGElement>) => {
      if (activeRef.current?.pointerId !== event.pointerId) return;
      event.preventDefault();
      event.stopPropagation();
      moveToPointer(event);
      release();
    },
    onPointerCancel: (event: PointerEvent<SVGGElement>) => {
      if (activeRef.current?.pointerId !== event.pointerId) return;
      event.stopPropagation();
      release();
    },
  };

  return { pointerHandlers, dragging };
}

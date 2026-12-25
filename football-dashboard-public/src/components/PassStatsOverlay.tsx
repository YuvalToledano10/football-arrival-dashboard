import { estimatePassBetweenPoints } from '../utils/passGeometry';

interface PassStatsOverlayProps {
  from: { x: number; y: number };
  to: { x: number; y: number };
  onClear?: () => void;
  distanceOnly?: boolean;
}

export function PassStatsOverlay({ from, to, onClear, distanceOnly }: PassStatsOverlayProps) {
  const { distanceMeters, passTimeSeconds, averageSpeedKmh } = estimatePassBetweenPoints(from, to);

  return (
    <div className="relative flex items-center gap-3 rounded-lg bg-slate-900/90 px-3 py-2 text-xs text-slate-100 shadow-lg backdrop-blur">
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="נקה מדידה"
          className="absolute -top-2 -left-2 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-[10px] text-slate-300 hover:bg-slate-700 hover:text-white"
        >
          ✕
        </button>
      )}
      <div className="flex flex-col items-center">
        <span className="font-semibold text-slate-50">{distanceMeters.toFixed(1)}m</span>
        <span className="text-[10px] text-slate-400">מרחק</span>
      </div>
      {!distanceOnly && (
        <>
          <div className="h-6 w-px bg-slate-700" />
          <div className="flex flex-col items-center">
            <span className="font-semibold text-amber-300">{passTimeSeconds.toFixed(2)}s</span>
            <span className="text-[10px] text-slate-400">זמן הגעה</span>
          </div>
          <div className="h-6 w-px bg-slate-700" />
          <div className="flex flex-col items-center">
            <span className="font-semibold text-emerald-300">{averageSpeedKmh.toFixed(1)} קמ"ש</span>
            <span className="text-[10px] text-slate-400">מהירות ממוצעת</span>
          </div>
        </>
      )}
    </div>
  );
}

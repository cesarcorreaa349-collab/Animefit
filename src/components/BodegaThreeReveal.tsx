import { useEffect, useRef } from 'react';
import {
  BodegaRelicShape,
  BodegaRevealScene3D,
  BodegaThreePhase,
} from '../three/bodegaRevealScene3D';

interface BodegaThreeRevealProps {
  phase: BodegaThreePhase;
  accentColor: string;
  secondaryColor?: string;
  relicShape?: BodegaRelicShape;
  className?: string;
}

export function BodegaThreeReveal({
  phase,
  accentColor,
  secondaryColor = '#38BDF8',
  relicShape = 'crystal',
  className = '',
}: BodegaThreeRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<BodegaRevealScene3D | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const manager = new BodegaRevealScene3D(canvas, {
      phase,
      accentColor,
      secondaryColor,
      relicShape,
    });
    sceneRef.current = manager;
    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
    // Mount WebGLRenderer once per reveal session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.updateConfig({
      phase,
      accentColor,
      secondaryColor,
      relicShape,
    });
  }, [phase, accentColor, secondaryColor, relicShape]);

  return (
    <div
      className={`relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden border bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.12),#05070B_75%)] ${className}`}
      style={{
        borderColor: `${accentColor}66`,
        boxShadow: `inset 0 0 42px ${accentColor}22`,
      }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        aria-label="Escena 3D de revelación de cofre y reliquia"
      />
    </div>
  );
}

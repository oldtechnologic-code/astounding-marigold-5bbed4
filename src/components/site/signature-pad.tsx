"use client";

import { useRef, useState, useEffect } from "react";
import { Eraser } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";

interface SignaturePadProps {
  onChange: (data: string | null) => void;
  placeholder: string;
}

/**
 * Pad de signature électronique (canvas → dataURL PNG).
 * Souris / doigt / stylet. Encre sombre sur fond blanc (rendu lisible
 * dans le dossier client comme à l'impression). Renvoie un dataURL à onChange.
 */
export function SignaturePad({ onChange, placeholder }: SignaturePadProps) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "hsl(0 0% 8.4%)"; // encre neutre sur fond blanc
    // Fond blanc opaque : le PNG exporté reste lisible sur tout support.
    ctx.fillStyle = "hsl(0 0% 100%)"; // --neutral-100
    ctx.fillRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
  }, []);

  const getPos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDrawing = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDrawing(true);
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    if (!hasSigned) setHasSigned(true);
  };

  const draw = (e: React.PointerEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    if (!hasSigned) setHasSigned(true);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (canvasRef.current) {
      onChange(canvasRef.current.toDataURL("image/png"));
      setHasSigned(true);
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = "hsl(0 0% 100%)"; // --neutral-100
    ctx.fillRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
    setHasSigned(false);
    onChange(null);
  };

  return (
    <div>
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border bg-white transition-colors duration-200",
          hasSigned ? "border-ok-border" : "border-dashed border-input"
        )}
      >
        {/* Ligne de signature */}
        <div className="pointer-events-none absolute inset-x-6 bottom-9 border-b border-dashed border-foreground/15" aria-hidden="true" />
        <canvas
          ref={canvasRef}
          className="h-40 w-full touch-none cursor-crosshair"
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerLeave={stopDrawing}
          role="img"
          aria-label={placeholder}
        />
        {!hasSigned && (
          <p className="emoji-sans pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-[13px] leading-6 text-foreground-faint">
            {placeholder}
          </p>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-foreground-faint">
          {hasSigned ? (
            <span className="font-medium text-ok">{t.signature.padSigned}</span>
          ) : (
            t.signature.padEmpty
          )}
        </p>
        {/* Action secondaire de l'outil (effacer) : contour, comme tout
            le registre secondaire du site. Version compacte : 44 px — le
            plancher tactile du site — et non 52 px, pour rester posée sur
            la ligne de texte du pavé. */}
        <button
          type="button"
          onClick={clear}
          className="btn-secondary btn-secondary--compact"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" /> {t.signature.padClear}
        </button>
      </div>
    </div>
  );
}

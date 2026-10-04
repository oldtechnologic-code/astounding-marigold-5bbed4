"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";

// Le pad utilise les tokens de surface et de texte du thème. Les couleurs
// calculées depuis le canvas servent aussi au bitmap exporté de la signature.

interface SignaturePadProps {
  onChange: (data: string | null) => void;
  initialSignature?: string | null;
}

export function SignaturePad({ onChange, initialSignature }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(!!initialSignature);

  // Prépare le canvas : taille hi-DPI, encre et surface issues du thème.
  // La surface est peinte sur le canvas lui-même (et pas seulement via CSS),
  // donc elle est conservée dans le PNG exporté.
  const setupCanvas = useCallback((preserveDrawing = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    // Copie les pixels avant de modifier les dimensions intrinsèques : affecter
    // canvas.width/height efface toujours le bitmap.
    const previous = preserveDrawing && canvas.width > 0 && canvas.height > 0
      ? document.createElement("canvas")
      : null;
    if (previous) {
      previous.width = canvas.width;
      previous.height = canvas.height;
      previous.getContext("2d")?.drawImage(canvas, 0, 0);
    }

    // clientWidth/clientHeight mesurent la boîte de mise en page, sans inclure
    // l'animation transform: scale du dialogue qui fausserait le bitmap Hi-DPI.
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return null;

    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(w * ratio);
    const pixelHeight = Math.round(h * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const theme = getComputedStyle(canvas);
    ctx.strokeStyle = theme.color;
    ctx.fillStyle = theme.backgroundColor;
    ctx.fillRect(0, 0, w, h);
    if (previous) ctx.drawImage(previous, 0, 0, w, h);
    return ctx;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setupCanvas();
    const observer = new ResizeObserver(() => setupCanvas(true));
    observer.observe(canvas);

    // Si signature initiale, l'afficher (par-dessus la surface du thème).
    if (initialSignature) {
      const img = new Image();
      img.onload = () => {
        const current = canvasRef.current;
        const ctx = current?.getContext("2d");
        if (!current || !ctx) return;
        ctx.drawImage(img, 0, 0, current.offsetWidth, current.offsetHeight);
      };
      img.src = initialSignature;
    }

    return () => observer.disconnect();
  }, [initialSignature, setupCanvas]);

  const getPos = useCallback((e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const startDrawing = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDrawing(true);
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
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
      // Le PNG exporté contient le fond blanc + l'encre foncée
      onChange(canvasRef.current.toDataURL("image/png"));
      setHasSigned(true);
    }
  };

  const clear = () => {
    // Repart d'un canvas utilisant les couleurs du thème.
    const ctx = setupCanvas();
    if (!ctx) return;
    setHasSigned(false);
    onChange(null);
  };

  return (
    <div className="box-border w-full min-w-0">
      <div className="relative box-border w-full min-w-0 overflow-hidden rounded-lg border-2 border-border bg-paper-raised">
        <canvas
          ref={canvasRef}
          className="block h-32 w-full min-w-0 touch-none cursor-crosshair bg-paper-raised text-ink"
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerLeave={stopDrawing}
        />
        {!hasSigned && (
          <p className="pointer-events-none absolute inset-0 flex min-w-0 items-center justify-center px-3 text-center text-sm whitespace-normal text-muted-foreground">
            ✍️ Signez ici avec la souris ou le doigt
          </p>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <p className="text-[11px] text-muted-foreground">
          {hasSigned ? "✓ Signature enregistrée" : "Aucune signature"}
        </p>
        <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={clear}>
          <Eraser className="h-3.5 w-3.5" /> Effacer
        </Button>
      </div>
    </div>
  );
}

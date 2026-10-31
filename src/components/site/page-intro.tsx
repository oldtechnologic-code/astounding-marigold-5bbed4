import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * PageIntro — en-tête commun des pages secondaires (identité 2026).
 *
 * Un sur-titre en petites capitales, un titre serif, une ligne
 * d'introduction, puis — pour les pages qui ont un visuel — une photo
 * au format 3:2 à côté du texte sur grand écran, dessous sur téléphone.
 *
 * Rien d'autre : pas de fond photographique plein écran, pas de halo.
 * Les pages qui l'utilisent chargent `src/app/pages-2026.css`.
 */
export function PageIntro({
  eyebrow,
  title,
  lead,
  media,
  actions,
  className,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  media?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("pg__head", media && "pg__head--media", className)}>
      <div className="min-w-0">
        <p className="pg-eyebrow">{eyebrow}</p>
        <h1 className="pg-title">{title}</h1>
        {lead ? <p className="pg-lead">{lead}</p> : null}
        {actions ? <div className="pg-actions">{actions}</div> : null}
      </div>
      {media ? <div className="pg-media">{media}</div> : null}
    </header>
  );
}

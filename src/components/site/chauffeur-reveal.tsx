"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Reveal de la section chauffeur : un seul IntersectionObserver (seuil .25),
 * déclenché une seule fois → `data-inview="true"`. Toute l'animation est
 * portée par la CSS (chauffeur.css) ; ce composant ne fait que poser
 * l'attribut. Sans IntersectionObserver ou en mouvement réduit, l'attribut
 * est posé immédiatement : le contenu est visible quoi qu'il arrive.
 */
export function ChauffeurReveal({
  children,
  className,
  as: Tag = "div",
  id,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "header" | "footer";
  id?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const Component = Tag as React.ElementType;
  return (
    <Component
      ref={ref}
      id={id}
      data-inview={inView ? "true" : "false"}
      className={className}
    >
      {children}
    </Component>
  );
}

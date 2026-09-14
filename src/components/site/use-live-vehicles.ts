"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicVehicle } from "@/lib/types";

/**
 * Rafraîchit les attributs publics de la flotte depuis l'API de lecture.
 *
 * Le serveur reste la source de vérité : ce hook ne déduit ni ne simule un
 * statut, il remplace uniquement les valeurs reçues par la base. Le
 * rafraîchissement s'arrête quand l'onglet est masqué et reprend quand il
 * redevient visible.
 */
export function useLiveVehicles(initialVehicles: PublicVehicle[]): PublicVehicle[] {
  const [vehicles, setVehicles] = useState(initialVehicles);
  const initialRef = useRef(initialVehicles);

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch("/api/public/vehicles", {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) return;
        const fresh = (await response.json()) as Array<Partial<PublicVehicle> & { id: string }>;
        if (cancelled || !Array.isArray(fresh)) return;

        const byId = new Map(fresh.map((vehicle) => [vehicle.id, vehicle]));
        setVehicles((current) =>
          current.map((vehicle) => {
            const update = byId.get(vehicle.id);
            // La route publique ne renvoie volontairement pas la plaque.
            // On conserve donc uniquement cette donnée déjà rendue côté serveur.
            return update ? { ...vehicle, ...update, plate: vehicle.plate } : vehicle;
          })
        );
      } catch {
        // L'état déjà rendu reste utile si un rafraîchissement réseau échoue.
      }
    };

    refresh();
    const timer = window.setInterval(refresh, 30_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  // Si Next remonte un nouvel instantané SSR (navigation), on l'adopte sans
  // reconstruire de logique métier côté client.
  useEffect(() => {
    if (initialRef.current !== initialVehicles) {
      initialRef.current = initialVehicles;
      setVehicles(initialVehicles);
    }
  }, [initialVehicles]);

  return vehicles;
}

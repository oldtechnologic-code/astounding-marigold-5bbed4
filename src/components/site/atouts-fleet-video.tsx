"use client";

import { useEffect, useRef, useState } from "react";

// ============================================================
// ATOUTS — vidéo décorative de la carte « Des voitures soignées,
// des prix clairs », MOBILE UNIQUEMENT (< 768 px).
//
// Le rendu serveur ne contient RIEN (null) : la photo de la carte
// reste la couche de base, le placeholder et l'image de secours.
// Après hydratation, la <video> n'est montée que si :
//   · la fenêtre est mobile (matchMedia, écoute de `change`) ;
//   · prefers-reduced-motion n'est pas demandé ;
//   · ni Save-Data ni connexion 2g (navigator.connection).
// Le chargement démarre quand la carte approche (rootMargin 300 px).
// LECTURE — un IntersectionObserver (seuil 50 %) : quand la
// zone entre dans l'écran, currentTime repart à 0 et play() démarre UNE
// passe (pas de `loop`) ; quand elle en sort, pause(). À la fin du clip,
// la vidéo reste figée sur sa dernière image (plan logo).
// prefers-reduced-motion : pas de lecture — le POSTER (image statique)
// est affiché à la place. En cas d'échec (play() rejeté, erreur, réseau
// lent), la photo de base reste affichée, rien ne casse.
// ============================================================

/** Fichier vidéo servi (≤ 1 Mo, sans audio) — public/videos/
    (copie intégrale d'atouts-card.mp4 ; la vidéo n'est jamais
    ré-encodée). */
export const ATOUTS_FLEET_VIDEO_SRC = "/videos/hero.mp4";
/** POSTER — image statique affichée en prefers-reduced-motion (et
    déclarée sur la balise). `hero-poster.jpg` ne peut pas être extrait
    du clip ici (aucun ffmpeg / décodeur vidéo dans l'environnement) :
    c'est la photo de la carte, l'image statique existante du module. */
export const ATOUTS_FLEET_VIDEO_POSTER = "/images/atouts-flotte-4-voitures-640.webp";
/** Requête « mobile » : en dessous de 768 px. */
export const ATOUTS_FLEET_VIDEO_QUERY = "(max-width: 767px)";
/** Marge d'anticipation du chargement. */
const LOAD_ROOT_MARGIN = "300px 0px";
/** Part de la zone visible pour (re)démarrer la lecture. */
const PLAY_THRESHOLD = 0.5;

type NetworkInformationLike = { saveData?: boolean; effectiveType?: string };

function isConstrainedConnection(): boolean {
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (!conn) return false;
  return conn.saveData === true || conn.effectiveType === "2g" || conn.effectiveType === "slow-2g";
}

/** « play » = lecture pilotée, « poster » = reduced-motion (image
    statique), null = hors mobile / connexion contrainte. */
function useMobileVideoMode(): "play" | "poster" | null {
  const [mode, setMode] = useState<"play" | "poster" | null>(null);
  useEffect(() => {
    const mobile = window.matchMedia(ATOUTS_FLEET_VIDEO_QUERY);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (!mobile.matches || isConstrainedConnection()) setMode(null);
      else setMode(reduced.matches ? "poster" : "play");
    };
    update();
    mobile.addEventListener("change", update);
    reduced.addEventListener("change", update);
    return () => {
      mobile.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
    };
  }, []);
  return mode;
}

export function AtoutsFleetVideo() {
  const mode = useMobileVideoMode();
  if (mode === "play") return <AtoutsFleetVideoPlayer />;
  if (mode === "poster") return <AtoutsFleetVideoPoster />;
  return null;
}

/** prefers-reduced-motion : le poster est affiché, jamais de lecture. */
function AtoutsFleetVideoPoster() {
  return (
    <video
      className="atouts-card__video"
      data-visible="true"
      poster={ATOUTS_FLEET_VIDEO_POSTER}
      muted
      playsInline
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    />
  );
}

function AtoutsFleetVideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | undefined>(undefined);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  // 1. Chargement : la source n'est posée que lorsque la carte approche.
  useEffect(() => {
    const video = videoRef.current;
    const media = video?.parentElement;
    if (!video || !media) return;
    video.muted = true; // React ne reflète pas toujours `muted` en attribut (bug connu).
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSrc(ATOUTS_FLEET_VIDEO_SRC);
          io.disconnect();
        }
      },
      { rootMargin: LOAD_ROOT_MARGIN },
    );
    io.observe(media);
    return () => io.disconnect();
  }, []);

  // 2. Lecture — un IntersectionObserver (seuil 50 %) : entrée →
  //    currentTime 0 + play() ; sortie → pause(). UNE passe, jamais de
  //    `loop` : à la fin du clip, la vidéo reste figée sur sa dernière
  //    image (plan logo) tant que la zone reste à l'écran.
  useEffect(() => {
    const video = videoRef.current;
    const media = video?.parentElement;
    if (!video || !media || !src || failed) return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.intersectionRatio >= PLAY_THRESHOLD) {
          video.muted = true;
          try {
            video.currentTime = 0;
          } catch {
            /* métadonnées pas encore chargées : on part de 0 de toute façon */
          }
          const p = video.play();
          if (p) p.catch(() => setFailed(true));
        } else if (!entry.isIntersecting) {
          // Zone sortie de l'écran : pause (reprise à 0 s au retour).
          video.pause();
          setVisible(false);
        }
      },
      { threshold: [0, PLAY_THRESHOLD] },
    );
    io.observe(media);
    return () => io.disconnect();
  }, [src, failed]);

  if (failed) return null;

  return (
    <video
      ref={videoRef}
      className="atouts-card__video"
      data-visible={visible ? "true" : "false"}
      src={src}
      poster={ATOUTS_FLEET_VIDEO_POSTER}
      // UNE passe par entrée dans l'écran, jamais de `loop` : à la fin du
      // clip, le navigateur reste figé sur la dernière image (plan logo).
      muted
      playsInline
      // Rien avant l'approche (pas de `src`) ; lecture pilotée par
      // IntersectionObserver (seuil 50 %) — pas d'autoPlay.
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
      onPlaying={() => setVisible(true)}
      onEnded={() => setVisible(true)}
      onError={() => setFailed(true)}
    />
  );
}

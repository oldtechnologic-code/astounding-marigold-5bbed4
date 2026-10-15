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
// Le chargement démarre quand la carte approche (rootMargin 300 px) ;
// autoPlay (muet) lance UNE passe — pas de `loop` — et la vidéo reste
// figée sur sa dernière image (plan logo), sans opacity/filter sur la
// balise : c'est `visibility` qui la montre, à l'événement `playing`.
// Elle repart de 0 s quand la carte sort de l'écran puis revient. En cas
// d'échec (play() rejeté, erreur, réseau lent), la photo reste affichée,
// rien ne casse.
// ============================================================

/** Fichier vidéo servi (≤ 1 Mo, sans audio) — public/videos/
    (copie intégrale d'atouts-card.mp4 ; la vidéo elle-même n'est jamais
    ré-encodée). Un seul fichier : sans ffmpeg dans la chaîne de build,
    aucun hero.webm alternatif ne peut être généré — le H.264 joue sur
    tous les cibles modernes, dont Safari/iOS. */
export const ATOUTS_FLEET_VIDEO_SRC = "/videos/hero.mp4";
/** Requête « mobile » : en dessous de 768 px. */
export const ATOUTS_FLEET_VIDEO_QUERY = "(max-width: 767px)";
/** Marge d'anticipation du chargement. */
const LOAD_ROOT_MARGIN = "300px 0px";
/** Part de la carte visible pour lancer la lecture. */
const PLAY_THRESHOLD = 0.6;

type NetworkInformationLike = { saveData?: boolean; effectiveType?: string };

function isConstrainedConnection(): boolean {
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (!conn) return false;
  return conn.saveData === true || conn.effectiveType === "2g" || conn.effectiveType === "slow-2g";
}

function useMobileVideoAllowed(): boolean {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const mobile = window.matchMedia(ATOUTS_FLEET_VIDEO_QUERY);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAllowed(mobile.matches && !reduced.matches && !isConstrainedConnection());
    update();
    mobile.addEventListener("change", update);
    reduced.addEventListener("change", update);
    return () => {
      mobile.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
    };
  }, []);
  return allowed;
}

export function AtoutsFleetVideo() {
  const allowed = useMobileVideoAllowed();
  return allowed ? <AtoutsFleetVideoPlayer /> : null;
}

function AtoutsFleetVideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | undefined>(undefined);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  // 1. Chargement : la source n'est posée que lorsque la carte approche.
  useEffect(() => {
    const video = videoRef.current;
    const card = video?.parentElement;
    if (!video || !card) return;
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
    io.observe(card);
    return () => io.disconnect();
  }, []);

  // 2. Lecture : une fois à ≥ 60 % visible ; reprise de 0 s au retour.
  useEffect(() => {
    const video = videoRef.current;
    const card = video?.parentElement;
    if (!video || !card || !src || failed) return;
    let played = false;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.intersectionRatio >= PLAY_THRESHOLD && !played) {
          played = true;
          video.muted = true;
          /* autoPlay a pu lancer la lecture dès que la source a été posée
             (carte à ≤ 300 px) : dans ce cas on ne rembobine PAS — la vidéo
            continue là où elle en est. Sinon (lecture non démarrée), on
            part de 0 s et on lance explicitement. */
          if (video.paused) {
            try {
              video.currentTime = 0;
            } catch {
              /* métadonnées pas encore chargées : on part de 0 de toute façon */
            }
            const p = video.play();
            if (p) p.catch(() => setFailed(true));
          }
        } else if (!entry.isIntersecting && played) {
          // Carte sortie de l'écran : retour à 0 s, la photo reprend la main.
          played = false;
          video.pause();
          try {
            video.currentTime = 0;
          } catch {
            /* ignoré */
          }
          setVisible(false);
        }
      },
      { threshold: [0, PLAY_THRESHOLD] },
    );
    io.observe(card);
    return () => io.disconnect();
  }, [src, failed]);

  if (failed) return null;

  return (
    <video
      ref={videoRef}
      className="atouts-card__video"
      data-visible={visible ? "true" : "false"}
      src={src}
      // UNE seule passe : pas de `loop` — à la fin du clip, le navigateur
      // reste figé sur la dernière image (plan logo) ; on ne repart de 0 s
      // que si la carte sort de l'écran puis revient.
      autoPlay
      muted
      playsInline
      // Rien avant l'approche (pas de `src`) ; source posée à ≤ 300 px de la
      // carte, autoPlay démarre dès que la lecture est possible.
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

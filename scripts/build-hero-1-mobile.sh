#!/usr/bin/env bash
# Visuel 01 du héros — variante MOBILE (< 640 px), voir hero-slider.tsx.
#
# Source : photo 16:9 du coupé rouge vu de face (3840×2160 ; une version
# 2576×1449 marche aussi, les coordonnées sont relatives).
#   Usage : bash scripts/build-hero-1-mobile.sh public/images/hero-1-amg-source.jpg
#
# Pourquoi 2:3 et pas 3:4 : sur téléphone le héros mesure ≈ 0,66 (390×591,
# 360×546, 430×652). Un 3:4 en object-fit: cover y perdrait ~6 % de chaque
# côté, soit le bord des phares. On garde donc toute la largeur de la voiture
# (+ marge) et on prolonge le haut (mur, déjà quasi noir) et le bas (sol) par
# un étirement flouté de la première / dernière ligne : aucune retouche de la
# voiture, et le filigrane en bas à droite reste hors cadre.
set -euo pipefail
SRC="${1:?chemin de la photo source}"
OUT_DIR="${2:-public/images}"

IFS=, read -r W H < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$SRC")
# Proportions mesurées sur la source 3840×2160 : bande 1020→2820 (voiture
# 1104→2735), extension 350 px en haut et 190 px en bas (total 2:3).
CW=$(( W * 1800 / 3840 / 2 * 2 ))
CX=$(( (W - CW) / 2 ))
TOP=$(( H * 350 / 2160 ))
BOT=$(( CW * 3 / 2 - H - TOP ))

FC="[0:v]format=rgb24,crop=${CW}:${H}:${CX}:0,split=3[m][t][b];\
[t]crop=${CW}:2:0:0,scale=${CW}:${TOP},gblur=sigma=24[top];\
[b]crop=${CW}:2:0:$(( H - 2 )),scale=${CW}:${BOT},gblur=sigma=24[bot];\
[top][m][bot]vstack=3"

for size in 1080:1620 750:1125; do
  w="${size%%:*}"
  ffmpeg -v error -y -i "$SRC" -filter_complex "${FC},scale=${size}:flags=lanczos" \
    -c:v libwebp -quality 80 "${OUT_DIR}/hero-1-mobile-${w}.webp"
done
ls -l "${OUT_DIR}"/hero-1-mobile-*.webp

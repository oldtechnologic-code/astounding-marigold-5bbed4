#!/usr/bin/env python3
"""
Extrait le logo « Ahmed Red Cars » (a_Logo_version_profess.jpeg) vers un PNG
transparent :

  1. peint la bande de reflet/ombre sous la voiture (elle ferait une auréole
     grise sur les fonds sombres du site),
  2. estime le fond LOCALEMENT (bruit de compression + léger dégradé du JPEG),
  3. retire le fond par connectivité (flood-fill depuis les bords) — les
     contres de lettres deviennent transparents aussi,
  4. adoucit les contours (rampe d'alpha sur ~2 px + dé-prémultiplication des
     couleurs) pour aucun halo blanc sur fond sombre,
  5. recadre au contenu et exporte en PNG RGBA,
  6. réapplique le lockup typographique léger via
     `scripts/redesign-logo-typography.py`.
"""
import numpy as np
from scipy import ndimage

SRC = "public/a_Logo_version_profess.jpeg"
OUT = "public/ahmed-red-cars-logo-officiel.png"

# ---------------------------------------------------------------- 1. chargement
import subprocess, sys
data = subprocess.run(["convert", SRC, "-colorspace", "sRGB", "RGB:-"],
                      capture_output=True, check=True).stdout
img = np.frombuffer(data, dtype=np.uint8).reshape(2048, 2048, 3).astype(np.float32)
H = W = 2048
BG = np.array([247.0, 247.0, 248.0])

# --------------------------------------------- 2. reflet / ombre sous la voiture
# Bande y ∈ [1186, 1251] : tout ce qui s'y trouve est le reflet au sol
# (les lettres du mot-symbole commencent à y = 1252, le bas de caisse s'arrête
# vers y = 1185). On la repeint en fond pur.
REFLECT_Y0, REFLECT_Y1 = 1186, 1251
img[REFLECT_Y0:REFLECT_Y1 + 1, :, :] = BG

# --------------------------------------------------- 3. fond local + distance
d_global = np.clip((BG - img).max(axis=2), 0, None)
bg_ish = d_global <= 20.0

# fond local = couleur du pixel « fond » le plus proche, puis lissé
inds = ndimage.distance_transform_edt(~bg_ish, return_distances=False,
                                      return_indices=True)
local_bg = img[inds[0], inds[1], :]
k = 41
pad = k // 2
padded = np.pad(local_bg, ((pad, pad), (pad, pad), (0, 0)), mode="edge")
csum = np.cumsum(np.cumsum(padded, axis=0), axis=1)
def box(cx, cy):
    """moyenne de boîte centrée (cx, cy) via somme intégrale"""
    x0, x1 = cx + pad - k // 2, cx + pad + k // 2 + 1
    y0, y1 = cy + pad - k // 2, cy + pad + k // 2 + 1
    s = csum[y1, x1] - csum[y0, x1] - csum[y1, x0] + csum[y0, x0]
    return s / (k * k)
# (vectorisé par convolve rapide : moyenne glissante séparée)
from scipy.ndimage import uniform_filter
local_bg = np.stack([uniform_filter(local_bg[:, :, c], size=k, mode="nearest")
                     for c in range(3)], axis=2)

d_local = np.clip((local_bg - img).max(axis=2), 0, None)

# ------------------------------------------------- 4. masques de contenu / fond
SEED = d_local >= 32.0                      # contenu certain
near = ndimage.binary_dilation(SEED, structure=np.ones((3, 3), bool), iterations=2)

traversable = d_local <= 20.0
lab, n = ndimage.label(traversable)
border_labels = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
border_labels = border_labels[border_labels != 0]
outer_bg = np.isin(lab, border_labels)
enclosed_bg = (lab > 0) & ~outer_bg         # contres de lettres, jours de carrosserie
bg = outer_bg | enclosed_bg

# ------------------------------------------------------------ 5. alpha
alpha = np.zeros((H, W), np.float32)
alpha[SEED] = 1.0
# zone d'adoucissement : fond à ≤ 2 px du contenu certain
soft = bg & near & (d_local >= 4.0)
ramp = np.clip((d_local - 6.0) / 26.0, 0.0, 1.0)
alpha[soft] = ramp[soft]
# anti-alias interne : pixels proches du contenu, non reliés au bord
inner = (~bg) & near & (d_local >= 6.0)
alpha[inner] = np.maximum(alpha[inner], ramp[inner])
alpha[alpha < 0.02] = 0.0

# --------------------------------------- 6. dé-prémultiplication des couleurs
a = alpha[..., None]
blend = (alpha > 0.02) & (alpha < 0.999)
rgb = img.copy()
corr = local_bg + (img - local_bg) / np.maximum(a, 0.02)
rgb[blend] = np.clip(corr[blend], 0, 255)

out = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)

# --------------------------------------------------------------- 7. recadrage
ys, xs = np.nonzero(alpha > 0.01)
pad_px = 2
y0, y1 = max(0, ys.min() - pad_px), min(H - 1, ys.max() + pad_px)
x0, x1 = max(0, xs.min() - pad_px), min(W - 1, xs.max() + pad_px)
out = out[y0:y1 + 1, x0:x1 + 1]
print(f"bbox: x{x0}-{x1} y{y0}-{y1}  =>  {out.shape[1]}x{out.shape[0]}  (ratio {out.shape[1]/out.shape[0]:.3f})")
print(f"alpha>0: {(alpha>0.01).sum()} px, semi: {((alpha>0.02)&(alpha<0.999)).sum()} px")

# ----------------------------------------------------------------- 8. export
h, w = out.shape[:2]
subprocess.run(["convert", "-size", f"{w}x{h}", "-depth", "8", "RGBA:-", "-strip",
                "-define", "png:compression-level=9",
                "-define", "png:compression-filter=5",
                OUT],
               input=out.tobytes(), check=True)
print("OK ->", OUT)

# L'extraction restaure d'abord l'illustration source complète. On réapplique
# ensuite systématiquement le mot-symbole officiel afin qu'une régénération ne
# réintroduise jamais l'ancien lettrage 3D.
subprocess.run([sys.executable, "scripts/redesign-logo-typography.py"], check=True)

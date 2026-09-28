"""
LOGO OFFICIEL — pipeline de détourage.

Source : `public/logosdre.jpg` — un JPEG dans lequel la « transparence » n'est
qu'un DAMIER gris/blanc peint dans l'image, avec un filigrane (« Genspark »)
en bas à droite.

Ce script en fabrique le PNG 32 bits réellement transparent utilisé par le
site, puis les icônes d'application :

  · public/ahmed-red-cars-logo.png  — logo détouré, recadré au contenu
  · src/app/icon.png (192×192)      — emblème « RC » sur carré d'encre
  · src/app/apple-icon.png (180×180)
  · public/favicon.ico (16/32/48)

Méthode : le damier est identifié (pixels neutres et clairs) puis RELIÉ AUX
BORDS de l'image — seul le fond extérieur devient transparent, les blancs
intérieurs du lettrage chromé (cernés de gris foncé) sont préservés. Les
pixels de bordure sont décontaminés (recolorés par le pixel opaque le plus
proche) pour qu'aucun liseré gris ne subsiste sur fond sombre.

Relancer :  python3 scripts/logo-cutout.py
"""

from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage

SRC = "public/logosdre.jpg"
OUT = "public/ahmed-red-cars-logo.png"
ICON_192 = "src/app/icon.png"
ICON_180 = "src/app/apple-icon.png"
FAVICON = "public/favicon.ico"

INK = (8, 8, 10)  # encre des icônes (identique à themeColor)
MAX_WIDTH = 1400  # largeur de diffusion du PNG final


def cutout() -> Image.Image:
    im = Image.open(SRC).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    h, w, _ = a.shape

    neutral = (a.max(axis=2) - a.min(axis=2)) <= 10  # le damier est gris/blanc
    light = a.min(axis=2) >= 228  # ses deux cases : ~238 et 255
    bg_like = neutral & light

    # Seul le damier RELIÉ AUX BORDS est du fond : les contre-formes claires
    # du lettrage restent opaques tant qu'elles sont cernées de gris foncé.
    lab, _ = ndimage.label(bg_like)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    border.discard(0)
    alpha = np.where(np.isin(lab, list(border)), 0.0, 1.0).astype(np.float32)

    # Filigrane « Genspark » (badge sombre en bas à droite) : effacé.
    alpha[1380:, 1250:] = 0.0

    # Décontamination des bords : les pixels de contour ont capté du gris de
    # damier — on leur réattribue la couleur opaque la plus proche.
    inner = ndimage.binary_erosion(alpha > 0.5, iterations=1)
    edge = (alpha > 0.5) & ~inner
    idx = ndimage.distance_transform_edt(~inner, return_distances=False, return_indices=True)
    rgb = a.copy()
    rgb[edge] = a[idx[0][edge], idx[1][edge]]

    # Alpha légèrement adouci puis resserré : contour net, sans halo.
    soft = np.asarray(
        Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    ).astype(np.float32) / 255.0
    soft = np.clip((soft - 0.25) / 0.6, 0.0, 1.0)

    img = Image.fromarray(np.dstack([rgb, soft * 255.0]).astype(np.uint8), "RGBA")

    # Recadrage au contenu (marge de 8 px) : plus aucune marge morte, la
    # hauteur CSS du logo correspond exactement au dessin.
    aa = np.asarray(img)[:, :, 3]
    ys, xs = np.where(aa > 12)
    pad = 8
    box = (
        max(0, int(xs.min()) - pad),
        max(0, int(ys.min()) - pad),
        min(w, int(xs.max()) + 1 + pad),
        min(h, int(ys.max()) + 1 + pad),
    )
    img = img.crop(box)

    if img.width > MAX_WIDTH:
        img = img.resize((MAX_WIDTH, round(img.height * MAX_WIDTH / img.width)), Image.LANCZOS)
    return img


def emblem(logo: Image.Image) -> Image.Image:
    """Emblème carré-compatible : le coupé rouge frappé du monogramme « RC ».

    Le lockup complet (voiture + « AHMED RED CARS ») est illisible à 16 px ;
    les icônes n'en gardent donc que la partie haute, recadrée au contenu."""
    a = np.asarray(logo)[:, :, 3]
    rows = (a > 12).sum(axis=1)
    # première bande vide sous la voiture = séparation voiture / lettrage
    gap = next(y for y in range(len(rows) // 3, len(rows)) if rows[y] == 0)
    top = logo.crop((0, 0, logo.width, gap))
    aa = np.asarray(top)[:, :, 3]
    ys, xs = np.where(aa > 12)
    mark = top.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))

    # Fenêtre resserrée sur le monogramme chromé : dans un carré d'icône, un
    # dessin de 2,9:1 devient minuscule. On garde un cadrage ~1,45:1 centré
    # sur le « RC » (le capot et l'aileron restent visibles de part et d'autre).
    m = np.asarray(mark).astype(int)
    silver = (m[:, :, 3] > 128) & ((m[:, :, :3].max(2) - m[:, :, :3].min(2)) <= 26) & (
        m[:, :, :3].mean(2) > 120
    )
    cx = int(np.average(np.where(silver)[1])) if silver.any() else mark.width // 2
    half = round(mark.height * 1.45 / 2)
    left = max(0, min(cx - half, mark.width - 2 * half))
    return mark.crop((left, 0, min(mark.width, left + 2 * half), mark.height))


def icon(logo: Image.Image, size: int, margin: float = 0.08) -> Image.Image:
    """Dessin centré sur un carré d'encre (les icônes n'ont pas de transparence)."""
    canvas = Image.new("RGBA", (size, size), INK + (255,))
    box = size * (1 - 2 * margin)
    scale = min(box / logo.width, box / logo.height)
    w, h = max(1, round(logo.width * scale)), max(1, round(logo.height * scale))
    canvas.alpha_composite(logo.resize((w, h), Image.LANCZOS), ((size - w) // 2, (size - h) // 2))
    return canvas


def main() -> None:
    logo = cutout()
    logo.save(OUT, optimize=True)
    print(f"{OUT} {logo.size} ratio {logo.width / logo.height:.3f}")

    mark = emblem(logo)
    icon(mark, 192, 0.06).save(ICON_192, optimize=True)
    icon(mark, 180, 0.06).save(ICON_180, optimize=True)
    icon(mark, 256, 0.04).save(FAVICON, sizes=[(16, 16), (32, 32), (48, 48)])
    print("icônes régénérées :", ICON_192, ICON_180, FAVICON)


if __name__ == "__main__":
    main()

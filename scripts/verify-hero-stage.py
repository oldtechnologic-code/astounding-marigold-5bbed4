#!/usr/bin/env python3
"""Verification geometrique du cadrage Hero « showroom » (apres reinvention).

Simule EXACTEMENT les regles CSS du hero de la page d'accueil
(`object-cover`, `object-position`, `aspect-ratio`, `max-width`,
largeurs en %, hauteurs de cadre) et verifie, pour chaque largeur cible :

  1. la voiture est ENTIEREMENT visible (caisse + barre LED arriere),
  2. les tours de la kasbah gardent leur tete,
  3. le facteur de zoom reste raisonnable (pas d'agrandissement excessif).

Geometrie de la scene source `hero-editorial.jpg` (1408 x 768), analysee
pixel par pixel (cf. scripts/verify-hero-crop.py) :
  - voiture         : x 790-1350, y 301-768
  - barre LED       : x 1003-1295, y 415-442
  - tours de kasbah : x 1140-1380, y 280-418

Fichier mobile `hero-stage-mobile.jpg` (653 x 648)
  = recadrage PUR de la source, region (755, 120) -> (1408, 768).
"""
from PIL import Image

SRC = Image.open("public/hero-editorial.jpg")
MOBILE = Image.open("public/hero-stage-mobile.jpg")

# Repères en coordonnées SOURCE (1408 x 768)
CAR = (790, 301, 1350, 768)
LED = (1003, 415, 1295, 442)
TOWERS_TOP = 280

# Origine du recadrage mobile dans la source
MOBILE_ORIGIN = (755, 120)


def cover(img_w, img_h, box_w, box_h, pos_x, pos_y):
    """object-cover : retourne (scale, ox, oy) de la region source visible."""
    s = max(box_w / img_w, box_h / img_h)
    vis_w, vis_h = box_w / s, box_h / s
    ox = (img_w - vis_w) * pos_x
    oy = (img_h - vis_h) * pos_y
    return s, ox, oy


def box_for(vw):
    """Boite du cadre photo : (largeur, hauteur, position_x, fichier)."""
    if vw >= 1024:  # lg : cadre lateral droit, pleine hauteur de section
        width_pct = 0.52 if vw >= 1800 else (0.56 if vw >= 1280 else 0.58)
        if vw >= 1800:
            min_h = 680
        elif vw >= 1536:
            min_h = 620
        elif vw >= 1280:
            min_h = 560
        else:
            min_h = 500
        # hauteur de section = padding-top (header 72 + 20) + min-h du bloc
        return (vw * width_pct, 92 + min_h, 1.0, "src")  # object-position 100% 50%
    if vw >= 640:  # sm : plaque centree, largeur plafonnee
        return (min(vw - 48, 720), min(vw - 48, 720) * 648 / 653, 0.5, "mobile")
    return (vw, vw * 648 / 653, 0.5, "mobile")  # plein cadre, ratio du fichier


def check(widths):
    print(f"{'vw':>6} | {'cadre':>13} | {'echelle':>7} | voiture      | LED | kasbah | zoom")
    print("-" * 88)
    failures = 0
    for vw in widths:
        bw, bh, pos_x, kind = box_for(vw)
        if kind == "mobile":
            img_w, img_h = MOBILE.size
            ox0, oy0 = MOBILE_ORIGIN
            s, ox, oy = cover(img_w, img_h, bw, bh, pos_x, 0.5)
            # repères source -> coordonnées du fichier mobile -> écran
            def to_screen(x, y):
                return ((x - ox0) - ox) * s, ((y - oy0) - oy) * s
            towers_y = to_screen(0, TOWERS_TOP)[1]
            shown_frac = (bw / s) / img_w
        else:
            img_w, img_h = SRC.size
            s, ox, oy = cover(img_w, img_h, bw, bh, pos_x, 0.5)

            def to_screen(x, y):
                return (x - ox) * s, (y - oy) * s
            towers_y = to_screen(0, TOWERS_TOP)[1]
            shown_frac = (bw / s) / img_w

        cx0, cy0 = to_screen(*CAR[:2])
        cx1, cy1 = to_screen(*CAR[2:])
        lx0, ly0 = to_screen(*LED[:2])
        lx1, ly1 = to_screen(*LED[2:])

        car_ok = cx0 >= -0.5 and cy0 >= -0.5 and cx1 <= bw + 0.5 and cy1 <= bh + 0.5
        led_ok = lx0 >= -0.5 and ly0 >= -0.5 and lx1 <= bw + 0.5 and ly1 <= bh + 0.5
        towers_ok = towers_y >= -1
        if not (car_ok and led_ok):
            failures += 1
        print(
            f"{vw:>6} | {bw:>6.0f}x{bh:<6.0f} | {s:>7.3f} | "
            f"{'OK ' if car_ok else 'COUPEE'} x[{cx0:5.0f},{cx1:5.0f}] y[{cy0:4.0f},{cy1:4.0f}] | "
            f"{'OK' if led_ok else 'X '}  | {'OK' if towers_ok else 'X '}     | {shown_frac:4.0%}"
        )
    print()
    if failures:
        raise SystemExit(f"!!! {failures} largeur(s) avec voiture coupee")
    print("Toutes les largeurs : voiture ET barre LED entieres.")


if __name__ == "__main__":
    check([320, 360, 390, 412, 430, 480, 540, 639, 640, 768, 900, 1023,
           1024, 1180, 1280, 1440, 1536, 1680, 1800, 1920, 2200, 2560])

#!/usr/bin/env python3
"""Preuves visuelles du Hero mobile-first (composition reelle reconstituee).

Génère :
  - hero-proof-{320,390,430}.png  : le hero mobile composé (photo réelle,
    fondus réels, logo réel, textes approchés, ligne de flot),
  - hero-proof-old-390.png        : l'ANCIEN hero (letterbox + console) pour
    comparaison — montre ce que voyait réellement un smartphone,
  - hero-proof-desktop-1440.png   : le cadre desktop (>= 1024 px).

Les métriques texte (positions verticales) suivent le CSS réel du composant :
pt = --header-h (64) + 1.25rem ; logo 184 px de large (11.5rem, ratio 1126/588) ;
H1 clamp(1.25rem, 7.3vw − 3.5px, 2.5rem), interligne 1.1 ; etc.
"""
from PIL import Image, ImageDraw, ImageFont
import numpy as np

INK = (10, 10, 10)
IVORY = (245, 241, 232)
GOLD = (200, 169, 107)
RED = (200, 16, 30)

F_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
F_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
F_SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"

CROP = Image.open("public/hero-editorial-mobile.jpg").convert("RGB")
SRC = Image.open("public/hero-editorial.jpg").convert("RGB")
LOGO = Image.open("public/new-logo.png").convert("RGBA")

# Géométrie voiture en coordonnées crop (source − (700,150))
CAR = (90, 151, 650, 618)
TAIL = (303, 265, 595, 292)


def cover_paste(img, box_w, box_h, pos_y=1.0):
    """object-cover object-[50%_100%] dans box_w x box_h."""
    s = max(box_w / img.width, box_h / img.height)
    nw, nh = round(img.width * s), round(img.height * s)
    resized = img.resize((nw, nh), Image.LANCZOS)
    ox = (nw - box_w) // 2
    oy = round((nh - box_h) * pos_y)
    return resized.crop((ox, oy, ox + box_w, oy + box_h)), s, ox, oy


def vgrad_alpha(h, w, stops):
    """Masque alpha vertical : stops = [(pos_frac, alpha), ...]."""
    ys = np.linspace(0, 1, h)
    a = np.interp(ys, [s[0] for s in stops], [s[1] for s in stops])
    return np.tile(a[:, None], (1, w))


def apply_band_fades(band):
    """Applique les 3 voiles <lg : ink/5 partout, fondu tête h-28, fondu pied h-20."""
    a = np.asarray(band).astype(float)
    h, w, _ = a.shape
    ink = np.array(INK, dtype=float)
    # voile global 5 %
    a = a * 0.95 + ink * 0.05
    # fondu de tête : h-28 (112 px), stops 0%:0.92, 46%:0.5, 100%:0
    fh = min(112, h)
    alpha = vgrad_alpha(fh, w, [(0.0, 0.92), (0.46, 0.5), (1.0, 0.0)])
    a[:fh] = a[:fh] * (1 - alpha[..., None]) + ink * alpha[..., None]
    # fondu de pied : h-20 (80 px), 0deg 0%:0.75, 55%:0.28, 100%:0
    fb = min(80, h)
    alpha = vgrad_alpha(fb, w, [(0.0, 0.75), (0.55, 0.28), (1.0, 0.0)])[::-1]
    a[h - fb:] = a[h - fb:] * (1 - alpha[..., None]) + ink * alpha[..., None]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def text_metrics(vw):
    """Positions verticales réelles du bloc éditorial (CSS du composant)."""
    h1 = max(20.0, min(0.073 * vw - 3.5, 40.0))  # clamp(1.25rem, 7.3vw-3.5px, 2.5rem)
    logo_w = min(0.594 * vw, 184.0)
    logo_h = logo_w * 588 / 1126
    pt = 64 + 20  # --header-h + 1.25rem
    y = pt
    y += logo_h  # logo
    y += 20  # mb-5
    eyebrow_h = 16
    y += eyebrow_h
    y += 14  # mt-3.5
    h1_h = h1 * 1.1 * 2
    y += h1_h
    y += 12  # mt-3
    sub_lines = 1 if vw >= 340 else 2
    sub_h = 24 * sub_lines
    y += sub_h
    y += 20  # mt-5
    cta_h = 48 + 10 + 44 if vw < 420 else 48  # empilé < 420 px
    return {
        "pt": pt, "logo_w": logo_w, "logo_h": logo_h,
        "y_eyebrow": pt + logo_h + 20,
        "y_h1": pt + logo_h + 20 + eyebrow_h + 14, "h1_px": h1, "h1_h": h1_h,
        "y_sub": pt + logo_h + 20 + eyebrow_h + 14 + h1_h + 12, "sub_h": sub_h,
        "y_cta": pt + logo_h + 20 + eyebrow_h + 14 + h1_h + 12 + sub_h + 20,
        "cta_h": cta_h,
    }


def band_box(vw):
    if vw >= 640:
        bw = min(vw, 680)
    else:
        bw = vw
    bh = bw * 618 / 708
    if vw < 640 and bh > 440:
        bh = 440
    return bw, bh


def draw_tracked(d, xy, text, font, fill, tracking=2.5):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill)
        x += d.textlength(ch, font=font) + tracking


def compose_mobile(vw, vh, out, fold=True):
    m = text_metrics(vw)
    bw, bh = band_box(vw)
    band_top = m["y_cta"] + m["cta_h"] + 16  # mt-4
    H = int(band_top + bh + 20 + 430)  # + mt-5 + console (approx 430)
    W = vw * 2  # rendu @2x
    k = 2
    canvas = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(canvas)

    # --- header fixe (simplifié) ---
    d.rectangle([0, 0, W, 64 * k], fill=(10, 10, 10))
    d.text((16 * k, 22 * k), "AHMED RED CARS", font=ImageFont.truetype(F_BOLD, 13 * k), fill=IVORY)
    d.rectangle([W - 90 * k, 24 * k, W - 16 * k, 40 * k], outline=(200, 16, 30, 255), width=2)
    d.rectangle([0, 0, W, 2 * k], fill=RED)

    # --- logo ---
    logo = LOGO.resize((int(m["logo_w"] * k), int(m["logo_h"] * k)), Image.LANCZOS)
    canvas.paste(logo, ((W - logo.width) // 2, int(m["pt"] * k)), logo)

    # --- eyebrow ---
    f_eye = ImageFont.truetype(F_BOLD, int(10.5 * k))
    draw_tracked(d, (16 * k, int(m["y_eyebrow"] * k)),
                 "LOCATION AUTOMOBILE · RABAT-SALÉ", f_eye, GOLD, tracking=2.3 * k)

    # --- H1 ---
    f_h1 = ImageFont.truetype(F_SERIF, int(m["h1_px"] * k))
    d.text((16 * k, int(m["y_h1"] * k)), "Prenez le volant.", font=f_h1, fill=(255, 255, 255))
    d.text((16 * k, int((m["y_h1"] + m["h1_px"] * 1.1) * k)), "Nous nous occupons du reste.",
           font=f_h1, fill=tuple(int(c * 0.75 + 10 * 0.25) for c in IVORY))

    # --- sous-titre ---
    f_sub = ImageFont.truetype(F_REG, int(15 * k))
    d.text((16 * k, int(m["y_sub"] * k)), "Louez simplement. Conduisez sereinement.",
           font=f_sub, fill=tuple(int(c * 0.85 + 10 * 0.15) for c in IVORY))

    # --- CTA ---
    f_cta = ImageFont.truetype(F_BOLD, int(15 * k))
    yb = int(m["y_cta"] * k)
    if vw < 420:
        d.rounded_rectangle([16 * k, yb, (vw - 16) * k, yb + 48 * k], radius=12 * k, fill=RED)
        tw = d.textlength("Réserver maintenant", font=f_cta)
        d.text(((W - tw) / 2, yb + 15 * k), "Réserver maintenant", font=f_cta, fill=(255, 255, 255))
        yb2 = yb + 58 * k
        d.rounded_rectangle([16 * k, yb2, (vw - 16) * k, yb2 + 44 * k], radius=22 * k,
                            fill=(60, 60, 62), outline=(128, 128, 130), width=1 * k)
        tw = d.textlength("Explorer la flotte", font=f_cta)
        d.text(((W - tw) / 2, yb2 + 13 * k), "Explorer la flotte", font=f_cta, fill=(255, 255, 255))
    else:
        d.rounded_rectangle([16 * k, yb, 240 * k, yb + 48 * k], radius=12 * k, fill=RED)
        d.text((34 * k, yb + 15 * k), "Réserver maintenant", font=f_cta, fill=(255, 255, 255))

    # --- bande photo ---
    band, s, ox, oy = cover_paste(CROP, vw, int(bh))
    band = apply_band_fades(band)
    band = band.resize((vw * k, int(bh) * k), Image.LANCZOS)
    canvas.paste(band, (0, int(band_top) * k))

    # --- console (simplifiée) ---
    cy = int((band_top + bh + 20) * k)
    d.rounded_rectangle([16 * k, cy, (vw - 16) * k, cy + 420 * k], radius=16 * k, fill=(250, 249, 246))
    d.rectangle([16 * k, cy, (vw - 16) * k, cy + 40 * k], fill=INK)
    d.text((36 * k, cy + 13 * k), "RECHERCHE DE DISPONIBILITÉ", font=ImageFont.truetype(F_BOLD, 11 * k), fill=GOLD)

    # --- annotations ---
    if fold:
        fy = int((vh - 101) * k)  # iOS Safari : ~101 px d'interface
        d.line([0, fy, W, fy], fill=(80, 220, 120), width=2 * k)
        d.text((20 * k, fy - 22 * k), f"ligne de flottaison ({vh} px − interface navigateur)",
               font=ImageFont.truetype(F_REG, 10 * k), fill=(80, 220, 128))
    # bbox voiture
    sx0, sy0 = (CAR[0] - 0) * s, (CAR[1] - oy) * s
    sx1, sy1 = (CAR[2] - 0) * s, (CAR[3] - oy) * s
    d.rectangle([sx0 * k, (band_top + sy0) * k, sx1 * k, (band_top + sy1) * k],
                outline=(255, 215, 90), width=1 * k)
    d.text((sx0 * k + 4 * k, (band_top + sy0) * k + 4 * k), "voiture (entière)",
           font=ImageFont.truetype(F_REG, 10 * k), fill=(255, 215, 90))

    canvas.save(out)
    print(f"{out}: {W}x{H} @2k — bande {vw}x{int(bh)} à y={int(band_top)}, "
          f"voiture {int((CAR[2]-CAR[0])*s)}x{int((CAR[3]-CAR[1])*s)} px, "
          f"toit à y={int(band_top + sy0)}, flottaison à y={vh-101}")


def compose_old_390(out):
    """L'ANCIEN hero à 390 px : cadre 580, image pt-180 object-90% 50%, masque,
    letterbox 380, console à ~463 → ce que voyait vraiment le smartphone."""
    vw, k = 390, 2
    frame_h = 580
    H = int(463 + 430 + 24)
    W = vw * k
    canvas = Image.new("RGB", (W, H), INK)
    # image : content-box 390x400 à y=180, cover, object-position 90% 50%
    s = max(vw / 1408, 400 / 768)
    nw, nh = 1408 * s, 768 * s
    vis_w = vw / s
    ox = (1408 - vis_w) * 0.9
    region = SRC.crop((int(ox), 0, int(ox + vis_w), 768)).resize((vw * k, 400 * k), Image.LANCZOS)
    canvas.paste(region, (0, 180 * k))
    d = ImageDraw.Draw(canvas)
    # masque : transparent 75px → opaque 265px (approximation par voile noir décroissant)
    for i in range(265):
        a = max(0.0, min(1.0, (i - 75) / 190))
        y = (180 + i) * k
        d.line([0, y, W, y], fill=tuple(int(10 * a + c * (1 - a)) for c in [0]))
    # au-dessus de 180 + au-delà de 265 : encre
    d.rectangle([0, 0, W, 180 * k], fill=INK)
    # letterbox 380 px : dégradé multi-paliers
    stops = [(0.0, 0.85), (0.30, 0.52), (0.55, 0.40), (0.75, 0.31), (0.90, 0.18), (1.0, 0.0)]
    for i in range(380):
        a = np.interp(i / 380, [s0 for s0, _ in stops], [a0 for _, a0 in stops])
        y = i * k
        d.line([0, y, W, y], fill=(int(10 * a),) * 3)
    # fondu bas h-24
    for i in range(96):
        a = 1 - i / 96
        a = a * a * 0.6 + (0.4 if i < 48 else 0)
        a = min(1.0, a)
        y = (580 - 96 + i) * k
        d.line([0, y, W, y], fill=(int(10 * a),) * 3)
    # voile ink/6
    overlay = Image.new("RGB", (W, H), INK)
    canvas = Image.blend(canvas, overlay, 0.06)
    d = ImageDraw.Draw(canvas)
    # console couvre y>=463
    d.rounded_rectangle([16 * k, 463 * k, (vw - 16) * k, 463 * k + 420 * k], radius=16 * k, fill=(250, 249, 246))
    d.rectangle([16 * k, 463 * k, (vw - 16) * k, 503 * k], fill=INK)
    # zone photo réellement visible : 380 → 463
    d.rectangle([0, 380 * k, W, 463 * k], outline=(255, 80, 80), width=2 * k)
    d.text((20 * k, 348 * k), "photographie réellement visible : bande de ~83 px",
           font=ImageFont.truetype(F_REG, 10 * k), fill=(255, 120, 120))
    canvas.save(out)
    print(f"{out} : ancien hero 390 px reconstitué")


def compose_desktop(vw, out):
    fh = 520 if vw >= 1280 else 460
    H = fh + 400
    region, s, ox, oy = cover_paste(SRC, vw, fh, pos_y=1.0)
    canvas = Image.new("RGB", (vw, H), INK)
    canvas.paste(region, (0, 0))
    # dégradé éditorial gauche (stops réels du CSS) + raccords
    a = np.asarray(canvas).astype(float)
    for x in range(vw):
        t = x / vw
        if t < 0.38:
            al = 1 - 0.1 * (t / 0.38)
        elif t < 0.55:
            al = 0.9 - 0.32 * ((t - 0.38) / 0.17)
        elif t < 0.70:
            al = 0.58 - 0.5 * ((t - 0.55) / 0.15)
        elif t < 0.82:
            al = 0.08 * (1 - (t - 0.70) / 0.12)
        else:
            al = 0
        a[:fh, x] = a[:fh, x] * (1 - al) + 10 * al
    # letterbox haut (h-24 from-ink/80) et raccord bas (h-24 from-ink)
    for i in range(96):
        a[:96, :] = a[:96, :] * (1 - 0.8 * (1 - i / 96)) + 10 * 0.8 * (1 - i / 96)
        a[fh - 96:fh, :] = a[fh - 96:fh, :] * (1 - (i / 96)) + 10 * (i / 96)
    canvas = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    canvas.save(out)
    print(f"{out} : desktop {vw}px (cadre {fh}px, dégradé éditorial)")


if __name__ == "__main__":
    compose_mobile(320, 568, "design-proofs/hero-proof-320.png")
    compose_mobile(390, 844, "design-proofs/hero-proof-390.png")
    compose_mobile(430, 932, "design-proofs/hero-proof-430.png")
    compose_old_390("design-proofs/hero-proof-old-390.png")
    compose_desktop(1440, "design-proofs/hero-proof-desktop-1440.png")

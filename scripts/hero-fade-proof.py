#!/usr/bin/env python3
"""Preuve visuelle du nouveau fondu bas du hero (`.hero::after`, 120 px fixes).

AUCUN navigateur headless n'est disponible dans cet environnement (les CDN
Chromium/Playwright sont injoignables) : cette preuve RECOMPOSE le rendu du
hero à partir des VRAIES valeurs du code —
  · la VRAIE photographie (`public/hero-arche-*-hd.jpg`) passée dans le VRAI
    pipeline CSS (`object-cover` + `object-position` + `scale(1.1)` de
    `.hero-media`, origine `center 45%`) ;
  · les VRAIS voiles (`.hero-scrim`, `.hero-vignette`, `.hero-backlight`) ;
  · le VRAI fondu `.hero::after` : `height: 120px`, `bottom: 0`,
    `linear-gradient(to bottom, rgba(255,255,255,0) 0%, rgba(255,255,255,1) 100%)` ;
  · les VRAIES polices du site (Archivo 900, Inter, Manrope 800 — fichiers
    @fontsource décompressés de woff2 en ttf) aux VRAIES tailles/interlettres ;
  · le VRAI chevauchement de la section « Réservez votre véhicule »
    (`mt-[-88px]` / `-72px` mobile) peint AU-DESSUS du fondu.
La typographie est approchée (mesures FreeType, pas celles du navigateur) ;
la géométrie du fondu, elle, est EXACTE : c'est l'objet de la preuve.

Sorties (design-proofs/, ignoré par git) :
  hero-fondu-120px-desktop.png   le hero complet + début de la section blanche
  hero-fondu-120px-mobile.png    idem, smartphone 390 px
  hero-fondu-120px-zoom-*.png    le bas du hero mesuré (bande 120 px, bouton)
  hero-fondu-avant-apres.png     ancien fondu clamp(180px,35vh,320px) vs 120px
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "design-proofs")
FONTS_SRC = os.path.join(ROOT, "node_modules", "@fontsource")
FONTS_TMP = "/tmp/proof-fonts"
os.makedirs(OUT, exist_ok=True)
os.makedirs(FONTS_TMP, exist_ok=True)

INK = (8, 8, 10)
WHITE = (255, 255, 255)
RED_PHOTO = (239, 69, 85)
RED_DEEP = (94, 12, 24)
RED_TRUE = (128, 18, 34)
RED_LIFT = (240, 163, 173)
GOLD = (201, 164, 76)
GOLD_DEEP = (122, 94, 30)
IVORY_90 = (250, 250, 250)
FOREGROUND = (22, 21, 26)
FOREGROUND_SOFT = (78, 75, 83)
GREEN = (31, 116, 73)


# ---------------------------------------------------------------- polices
def ttf(family: str, weight: int) -> str:
    src = os.path.join(FONTS_SRC, family, "files", f"{family}-latin-{weight}-normal.woff2")
    dst = os.path.join(FONTS_TMP, f"{family}-{weight}.ttf")
    if not os.path.exists(dst):
        f = TTFont(src)
        f.flavor = None
        f.save(dst)
    return dst


_font_cache: dict = {}


def font(family: str, weight: int, size: float):
    key = (family, weight, round(size, 2))
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(ttf(family, weight), size)
    return _font_cache[key]


def line_width(text, fnt, tracking):
    if not text:
        return 0.0
    return fnt.getlength(text) + tracking * (len(text) - 1)


def draw_tracked(layer, xy, text, fnt, tracking, fill):
    """Texte avec interlettre manuelle (le navigateur applique letter-spacing)."""
    d = ImageDraw.Draw(layer)
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=fnt, fill=fill)
        x += fnt.getlength(ch) + tracking
    return layer


def text_mask(size, text, fnt, tracking):
    w = int(math.ceil(line_width(text, fnt, tracking))) + 8
    h = int(math.ceil(size * 1.6)) + 8
    m = Image.new("L", (w, h), 0)
    draw_tracked(m, (4, 4), text, fnt, tracking, 255)
    return m


def over(arr, alpha, color, x, y):
    """Composite `color` avec masque alpha 2D sur arr (float 0..255) en (x, y)."""
    H, W = arr.shape[:2]
    mh, mw = alpha.shape
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(W, x + mw), min(H, y + mh)
    if x1 <= x0 or y1 <= y0:
        return
    a = alpha[y0 - y : y1 - y, x0 - x : x1 - x][..., None]
    c = np.array(color, dtype=float)
    arr[y0:y1, x0:x1] = arr[y0:y1, x0:x1] * (1 - a) + c * a


def paste_text(arr, mask, x, y, fill, opacity=1.0, shadows=()):
    """shadows = [(dx, dy, blur_css, (r, g, b, alpha))]."""
    for dx, dy, blur, col in shadows:
        sh = mask.copy()
        if blur:
            sh = sh.filter(ImageFilter.GaussianBlur(blur / 2.0))
        over(arr, np.asarray(sh).astype(float) / 255.0 * col[3], col[:3], x + dx, y + dy)
    over(arr, np.asarray(mask).astype(float) / 255.0 * opacity, fill, x, y)


def linear(t, stops):
    return np.interp(t, [s[0] for s in stops], [s[1] for s in stops])


# ---------------------------------------------------------------- photo
def hero_photo(path, W, H, pos_y):
    """object-cover(object-position 50% pos_y) puis scale(1.1) origine center 45%."""
    src = Image.open(path).convert("RGB")
    s = max(W / src.width, H / src.height)
    cov = src.resize((int(round(src.width * s)), int(round(src.height * s))), Image.LANCZOS)
    ox = (cov.width - W) // 2
    oy = round(pos_y * (cov.height - H))
    cov = cov.crop((ox, oy, ox + W, oy + H))
    # scale(1.1) autour de (0.5W, 0.45H) : fenêtre (0.05W, 0.045H) dans l'agrandi
    big = cov.resize((int(round(W * 1.1)), int(round(H * 1.1))), Image.LANCZOS)
    cx, cy = round(W * 0.05), round(H * 0.045)
    return np.asarray(big.crop((cx, cy, cx + W, cy + H))).astype(float)


def veil_scrim(W, H, stops):
    t = np.linspace(0, 1, H)[:, None]
    return np.tile(linear(t, stops), (1, W)), INK


def veil_vignette(W, H):
    X, Y = np.meshgrid(np.arange(W), np.arange(H))
    d = np.sqrt(((X - 0.5 * W) / (1.22 * W)) ** 2 + ((Y - 0.42 * H) / (0.96 * H)) ** 2)
    return linear(d, [(0.42, 0.0), (0.68, 0.12), (1.0, 0.34)]), INK


def veil_backlight(W, H, inset_x, top, hgt):
    x0, x1 = inset_x * W, (1 - inset_x) * W
    y0, y1 = top * H, (top + hgt) * H
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    rx, ry = (x1 - x0) / 2, (y1 - y0) / 2
    X, Y = np.meshgrid(np.arange(W), np.arange(H))
    d = np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2)
    return linear(np.clip(d, 0, 1), [(0.0, 0.44), (1.0, 0.0)]), INK


def fade_band(W, H, height, stops):
    """Bande ::after collée en bas (bottom: 0) — alpha blanc par ligne."""
    a = np.zeros((H, W))
    a[H - height :, :] = linear(np.linspace(0, 1, height), stops)[:, None]
    return a


# ---------------------------------------------------------------- hero
def wrap(text, fnt, tracking, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = f"{cur} {w}".strip()
        if line_width(t, fnt, tracking) <= max_w or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def render_hero(bp, variant="new"):
    W = bp["W"]
    wide = W >= 640
    lg = W >= 1024
    f_kick = font("inter", 500, bp["kick_size"])
    f_title = font("archivo", 900, bp["title_size"])
    f_brand = font("inter", 600, bp["brand_size"])
    f_tag = font("inter", 400, bp["tag_size"])
    f_btn = font("inter", 700, bp["btn_size"])
    tr_title = bp["title_size"] * (0.02 if lg else (0.016 if wide else 0.012))
    tr_kick = bp["kick_size"] * (0.22 if wide else 0.19)
    brand_track = 2.0 if wide else 1.7
    tag_track = 1.8 if wide else 1.5
    title_max_w = (13 if wide else 11) * f_title.getlength("0")
    kick_max_w = (10 ** 6) if wide else 34 * f_kick.getlength("0")
    title_lines = wrap(bp["title"].upper(), f_title, tr_title, title_max_w)
    kick_lines = wrap(bp["kicker"].upper(), f_kick, tr_kick, kick_max_w)
    lh_title = bp["title_size"] * 0.92
    brand_block = bp["brand_size"] * 1.2 + bp["brand_size"] * 0.22 + bp["tag_size"] * 1.2
    C = (
        len(kick_lines) * bp["kick_lh"]
        + bp["mt_title"] + len(title_lines) * lh_title
        + bp["mt_brand"] + brand_block
        + bp["mt_rule"] + 2
        + bp["mt_cta"] + bp["btn_h"]
    )
    H = int(round(max(bp["min_h"], bp["pt"] + C + bp["pb"])))
    y = bp["pt"] + max(0.0, (H - bp["pt"] - bp["pb"] - C) / 2)

    arr = hero_photo(bp["img"], W, H, bp["obj_pos"])
    for veil in (
        veil_scrim(W, H, bp["scrim"]),
        veil_vignette(W, H),
        veil_backlight(W, H, bp["bl_inset"], 0.16, 0.64),
    ):
        over(arr, veil[0], veil[1], 0, 0)

    if variant == "new":
        fade_h, stops = 120, [(0.0, 0.0), (1.0, 1.0)]
    else:
        fade_h = int(min(max(180, 0.35 * bp["vh"]), 320))
        stops = [(0.0, 0.0), (0.4, 0.3), (0.7, 0.75), (1.0, 1.0)]
    over(arr, fade_band(W, H, fade_h, stops), WHITE, 0, 0)

    # ---- kicker (blanc 68 %)
    for ln in kick_lines:
        tw = line_width(ln, f_kick, tr_kick)
        if bp["kick_bar"]:
            total = 24 + 10 + tw
            sx = (W - total) / 2
            over(arr, np.ones((2, 16)), RED_LIFT, int(sx), int(y + bp["kick_lh"] / 2 - 1))
            over(arr, np.ones((2, 5)), GOLD, int(sx + 16), int(y + bp["kick_lh"] / 2 - 1))
            tx = sx + 34
        else:
            tx = (W - tw) / 2
        m = text_mask(bp["kick_size"], ln, f_kick, tr_kick)
        paste_text(arr, m, int(tx) - 4, int(y + (bp["kick_lh"] - bp["kick_size"] * 1.2) / 2) - 4, WHITE, opacity=0.68)
        y += bp["kick_lh"]
    # ---- titre
    y += bp["mt_title"]
    for ln in title_lines:
        tw = line_width(ln, f_title, tr_title)
        m = text_mask(bp["title_size"], ln, f_title, tr_title)
        paste_text(
            arr, m, int((W - tw) / 2) - 4, int(y) - 4, WHITE,
            shadows=[(0, 2, 28, (0, 0, 0, 0.4)), (0, 1, 2, (0, 0, 0, 0.28))],
        )
        y += lh_title
    # ---- signature de marque
    y += bp["mt_brand"]
    bw = line_width("Ahmed Red Cars", f_brand, brand_track)
    m = text_mask(bp["brand_size"], "Ahmed Red Cars", f_brand, brand_track)
    paste_text(
        arr, m, int((W - bw) / 2) - 4, int(y) - 4, RED_PHOTO,
        shadows=[(0, 1, 2, INK + (0.6,)), (0, 2, 14, INK + (0.45,))],
    )
    y += bp["brand_size"] * 1.2 + bp["brand_size"] * 0.22
    tg = "— La route, c'est nous."
    tw = line_width(tg, f_tag, tag_track)
    m = text_mask(bp["tag_size"], tg, f_tag, tag_track)
    paste_text(arr, m, int((W - tw) / 2) - 4, int(y) - 4, IVORY_90)
    y += bp["tag_size"] * 1.2
    # ---- filet bordeaux + or
    y += bp["mt_rule"]
    rw = 80 if wide else 64
    over(arr, np.ones((2, int(rw * 0.75))), RED_TRUE, int(W / 2 - rw / 2), int(y))
    over(arr, np.ones((2, rw - int(rw * 0.75))), GOLD, int(W / 2 - rw / 2 + rw * 0.75), int(y))
    y += 2
    # ---- bouton RÉSERVER
    y += bp["mt_cta"]
    label = "RÉSERVER"
    tr_btn = bp["btn_size"] * 0.06
    bw_txt = line_width(label, f_btn, tr_btn)
    btn_w = int(bw_txt + 2 * bp["btn_px"] + 24)
    bx0, by0 = int(W / 2 - btn_w / 2), int(y)
    t = np.linspace(0, 1, bp["btn_h"])[:, None]
    pill = np.ones((bp["btn_h"], btn_w, 3)) * 255.0
    pill[:, :, 2] = linear(t, [(0.0, 255), (0.58, 255), (1.0, 241)])
    pill[:, :, 0] = pill[:, :, 1] = linear(t, [(0.0, 255), (0.58, 255), (1.0, 248)])
    mask = Image.new("L", (btn_w, bp["btn_h"]), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, btn_w - 1, bp["btn_h"] - 1], radius=bp["btn_h"] // 2, fill=255)
    border = Image.new("L", (btn_w, bp["btn_h"]), 0)
    ImageDraw.Draw(border).rounded_rectangle([0, 0, btn_w - 1, bp["btn_h"] - 1], radius=bp["btn_h"] // 2, outline=255)
    ma = np.asarray(mask).astype(float) / 255.0
    reg = arr[by0 : by0 + bp["btn_h"], bx0 : bx0 + btn_w]
    arr[by0 : by0 + bp["btn_h"], bx0 : bx0 + btn_w] = reg * (1 - ma[..., None]) + pill * ma[..., None]
    over(arr, np.asarray(border).astype(float) / 255.0 * 0.45, GOLD, bx0, by0)
    m = text_mask(bp["btn_size"], label, f_btn, tr_btn)
    tx = bx0 + bp["btn_px"]
    ty = by0 + (bp["btn_h"] - bp["btn_size"] * 1.2) / 2
    paste_text(arr, m, int(tx) - 4, int(ty) - 4, FOREGROUND)
    ax, ay = int(tx + bw_txt + 10), int(by0 + bp["btn_h"] / 2)
    arr[ay - 1 : ay + 1, ax : ax + 12] = np.array(GOLD_DEEP)
    for i in range(5):
        arr[ay - 4 + i : ay - 3 + i, ax + 11 - i : ax + 12 - i] = np.array(GOLD_DEEP)
        arr[ay + 3 - i : ay + 4 - i, ax + 11 - i : ax + 12 - i] = np.array(GOLD_DEEP)
    btn_bottom = by0 + bp["btn_h"]

    metrics = {
        "viewport_h": bp["vh"],
        "hero_height_px": H,
        "fade_height_px": fade_h,
        "button_bottom_above_hero_bottom_px": round(H - btn_bottom, 1),
    }
    return arr, metrics


def draw_booking_overlap(arr, H, W, overlap, pt_pad):
    """Eyebrow + h2 de « Réservez votre véhicule », peints AU-DESSUS du fondu."""
    x_pad = 32 if W >= 1024 else (24 if W >= 640 else 16)
    f_ey = font("inter", 600, 10.5)
    f_h2 = font("manrope", 800, 35.2 if W >= 1024 else (30.4 if W >= 640 else 25.6))
    y = H - overlap + pt_pad
    over(arr, np.ones((2, 16)), RED_TRUE, x_pad, int(y + 7))
    over(arr, np.ones((2, 5)), GOLD, x_pad + 16, int(y + 7))
    m = text_mask(10.5, "RÉSERVATION EN LIGNE", f_ey, 10.5 * 0.22)
    paste_text(arr, m, x_pad + 34, int(y), RED_DEEP)
    y += 16 + (12 if W >= 640 else 10)
    m = text_mask(f_h2.size, "Réservez votre véhicule", f_h2, 0)
    paste_text(arr, m, x_pad, int(y), FOREGROUND)


DESKTOP = dict(
    W=1440, vh=900, min_h=740, pt=72 + 48, pb=160,
    img=os.path.join(ROOT, "public/hero-arche-wide-hd.jpg"), obj_pos=0.48,
    scrim=[(0.0, 0.46), (0.26, 0.24), (0.52, 0.18), (0.74, 0.24), (1.0, 0.46)],
    bl_inset=0.06,
    kick_size=10.5, kick_lh=16, kick_bar=True,
    kicker="Location de voiture à Rabat et Salé, en toute simplicité.",
    title="Votre voyage commence ici.", title_size=78.4,
    mt_title=28, mt_brand=24, mt_rule=32, mt_cta=36,
    brand_size=14, tag_size=12, btn_size=14, btn_h=54, btn_px=40,
    overlap=88, pt_pad=20,
)
MOBILE = dict(
    W=390, vh=844, min_h=560, pt=60 + 28, pb=128,
    img=os.path.join(ROOT, "public/hero-arche-mobile-hd.jpg"), obj_pos=0.5,
    scrim=[(0.0, 0.52), (0.26, 0.3), (0.52, 0.24), (0.74, 0.3), (1.0, 0.52)],
    bl_inset=-0.2,
    kick_size=10, kick_lh=16, kick_bar=False,
    kicker="Location de voiture à Rabat et Salé, en toute simplicité.",
    title="Votre voyage commence ici.", title_size=39.0,
    mt_title=24, mt_brand=20, mt_rule=28, mt_cta=32,
    brand_size=12.5, tag_size=11.5, btn_size=13.5, btn_h=48, btn_px=32,
    overlap=72, pt_pad=12,
)


def with_white_below(arr, bp, white_below=150):
    H, W = arr.shape[:2]
    canvas = np.zeros((H + white_below, W, 3), dtype=float)
    canvas[:H] = arr
    canvas[H:] = 255.0
    draw_booking_overlap(canvas, H, W, bp["overlap"], bp["pt_pad"])
    return Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))


def make_zoom(arr, met, tag):
    H, W = arr.shape[:2]
    crop_top = H - 320
    crop = np.clip(arr[crop_top:H], 0, 255).astype(np.uint8)
    gutter = 360
    zoom = Image.new("RGB", (W + gutter, (H - crop_top) + 150), (255, 255, 255))
    zoom.paste(Image.fromarray(crop), (0, 0))
    zoom.paste(Image.fromarray(np.full((150, W, 3), 255, np.uint8)), (0, H - crop_top))
    d = ImageDraw.Draw(zoom)
    f_t = font("manrope", 800, 17)
    f_lab = font("inter", 500, 13)
    edge = H - crop_top
    band_top = edge - 120
    btn_line = edge - met["button_bottom_above_hero_bottom_px"]
    for yy, col in ((btn_line, GREEN), (band_top, GOLD_DEEP), (edge, RED_TRUE)):
        d.line([(0, int(yy)), (W, int(yy))], fill=col, width=2)
        d.line([(W, int(yy)), (W + 10, int(yy))], fill=col, width=2)
    labels = [
        (btn_line, "bas du bouton RÉSERVER (z-20)", f"{met['button_bottom_above_hero_bottom_px']:.0f} px au-dessus du bord → hors bande", GREEN, -1),
        (band_top, "haut de .hero::after", "height: 120px — fixe, ni %, ni min/max, ni clamp", GOLD_DEEP, -1),
        (edge, "bottom: 0 — bord bas du hero", "le dégradé y atteint rgba(255,255,255,1) = #ffffff", RED_TRUE, +1),
    ]
    for yy, t1, t2, col, side in labels:
        if side < 0:
            d.text((W + 16, int(yy) - 40), t1, font=f_t, fill=col)
            d.text((W + 16, int(yy) - 20), t2, font=f_lab, fill=FOREGROUND_SOFT)
        else:
            d.text((W + 16, int(yy) + 10), t1, font=f_t, fill=col)
            d.text((W + 16, int(yy) + 32), t2, font=f_lab, fill=FOREGROUND_SOFT)
    zoom.save(os.path.join(OUT, f"hero-fondu-120px-zoom-{tag}.png"))


def main():
    report = {}
    for tag, bp in (("desktop", DESKTOP), ("mobile", MOBILE)):
        arr, met = render_hero(bp, "new")
        with_white_below(arr, bp).save(os.path.join(OUT, f"hero-fondu-120px-{tag}.png"))
        make_zoom(arr, met, tag)
        report[tag] = met

    old_arr, old_met = render_hero(DESKTOP, "old")
    new_arr, new_met = render_hero(DESKTOP, "new")
    H = old_arr.shape[0]
    cut = 460
    panels = []
    for arr, title, sub in (
        (old_arr, "AVANT — div .hero-fade", f"clamp(180px, 35vh, 320px) = {old_met['fade_height_px']} px, 4 arrêts"),
        (new_arr, "APRÈS — .hero::after", "height: 120px, bottom: 0, 2 arrêts"),
    ):
        body = np.clip(arr[H - cut :], 0, 255).astype(np.uint8)
        head = Image.new("RGB", (body.shape[1], 64), (255, 255, 255))
        dd = ImageDraw.Draw(head)
        dd.text((16, 10), title, font=font("manrope", 800, 20), fill=FOREGROUND)
        dd.text((16, 36), sub, font=font("inter", 500, 13), fill=FOREGROUND_SOFT)
        panels.append(np.vstack([np.asarray(head), body]))
    gap = np.full((panels[0].shape[0], 16, 3), 255, np.uint8)
    Image.fromarray(np.hstack([panels[0], gap, panels[1]])).save(
        os.path.join(OUT, "hero-fondu-avant-apres.png")
    )
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    sys.exit(main())

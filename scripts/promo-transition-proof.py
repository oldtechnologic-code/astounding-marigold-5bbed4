#!/usr/bin/env python3
"""Preuve visuelle — AVANT / APRES — de la zone « bandeau Reservations en
2 minutes (encre) → section Votre arrivee, notre priorite (blanc) ».

Le rendu suit le CSS reel, palier par palier, et les deux etats sont
reconstruits a cote : c'est la comparaison qui est la preuve, pas une
illustration d'intention.

  AVANT   carte d'encre + marge `mb-2` + bande `.promo-fade` autonome
          (h-6, 86 % de largeur, encre 30 % -> transparent, flou 9 px)
          → deux defauts : (1) le bas de la carte est une coupe franche
          avec la photographie, (2) la bande floutee posee 8 px plus bas
          cree une couture et une barre claire sous la carte ;
          titre du bandeau 2,1-2,7 rem (43,2 px a 1280) / titre du
          selecteur 1,65 rem (26,4 px) → deux tailles ecrites a la main.

  APRES   meme carte, mais un PIED D'ENCRE (`.promo-floor`) l'amene a
          l'encre pure avant sa queue, puis la carte s'efface elle-meme
          dans le blanc (`.promo-dissolve`, masque CSS de 80 px) : aucun
          element ajoute sous la carte, donc aucune couture possible ;
          titre du bandeau 2,2 rem (35,2 px) sur `.arc-section-title` /
          titre du selecteur 1,76 rem (28,2 px) sur le cran compact —
          80 % exactement, meme famille, meme graisse (800).

Couleurs et geometrie relevees dans `src/app/globals.css` : encre #08080a,
bordeaux profond #5e0c18, blanc #ffffff, carte `max-w-5xl` (1024) ×
`min-h-[452px]`, rayon 16 px, pied 160 px (h-40), queue 80 px (>= 1024).

Sortie (gitignore, regenerable) :
  design-proofs/promo-transition.png         — desktop 1280, avant | apres
  design-proofs/promo-transition-mobile.png  — mobile 390,  avant | apres
"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np

INK = (8, 8, 10)
BORDEAUX = (94, 12, 24)
WHITE = (255, 255, 255)

PHOTO = Image.open("public/banners/reservations-bg.jpg").convert("RGB")

F_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
F_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# --- Le masque de dissolution, tel qu'il est ecrit dans `globals.css`. ----
MASK_STOPS = [(0.0, 1.0), (0.25, 0.94), (0.50, 0.72), (0.72, 0.42), (0.88, 0.18), (1.0, 0.0)]
# --- Le pied d'encre (`.promo-floor`). -----------------------------------
FLOOR_STOPS = [(0.0, 0.0), (0.25, 0.55), (0.38, 1.0), (1.0, 1.0)]
FLOOR_RATIO = 1.6      # hauteur du pied = 1,6 x la queue (`.promo-floor`)


# ---------------------------------------------------------------- outils
def cover(img, w, h, pos_x, pos_y):
    s = max(w / img.width, h / img.height)
    nw, nh = round(img.width * s), round(img.height * s)
    res = img.resize((nw, nh), Image.LANCZOS)
    ox, oy = round((nw - w) * pos_x), round((nh - h) * pos_y)
    return res.crop((ox, oy, ox + w, oy + h))


def vgrad(h, w, stops, rgb, alpha_scale=1.0):
    ys = np.linspace(0, 1, h)
    a = np.interp(ys, [s[0] for s in stops], [s[1] for s in stops]) * alpha_scale
    out = np.zeros((h, w, 4))
    out[..., :3] = rgb
    out[..., 3] = np.tile(a[:, None] * 255.0, (1, w))
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def hgrad(w, h, stops, rgb):
    xs = np.linspace(0, 1, w)
    a = np.interp(xs, [s[0] for s in stops], [s[1] for s in stops])
    out = np.zeros((h, w, 4))
    out[..., :3] = rgb
    out[..., 3] = np.tile(a[None, :] * 255.0, (h, 1))
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def apply_mask(card, stops, height):
    """Masque CSS `mask-image` + `mask-size: 100% height` + `position: bottom`."""
    h = card.height
    a = np.ones(h)
    a[h - height:] = np.interp(
        np.linspace(0, 1, height), [s[0] for s in stops], [s[1] for s in stops]
    )
    arr = np.asarray(card).copy()
    arr[..., 3] = (arr[..., 3].astype(float) * a[:, None]).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def round_corners(img, radius):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, img.width - 1, img.height - 1], radius, fill=255
    )
    arr = np.asarray(img).copy()
    arr[..., 3] = (arr[..., 3].astype(float) * (np.asarray(mask) / 255.0)).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


# ----------------------------------------------------- le bandeau (la carte)
def banner(width, height, state):
    """`state` = "avant" | "apres". Retourne la carte RGBA (rayon applique)."""
    card = Image.new("RGBA", (width, height), INK + (255,))

    if width >= 640:                       # ---------- palier tablette/desktop
        photo = cover(PHOTO, width, height, 0.72, 0.40)
        scrim = hgrad(
            width, height,
            [(0.0, 1.0), (0.26, 1.0), (0.44, 0.86), (0.60, 0.42), (0.78, 0.06), (1.0, 0.0)],
            INK,
        )
        card = Image.alpha_composite(photo.convert("RGBA"), scrim)
        if state == "apres":
            fh = round(80 * FLOOR_RATIO)
            card.alpha_composite(vgrad(fh, width, FLOOR_STOPS, INK), (0, height - fh))
        card = desktop_content(card, state)
        if state == "apres":
            card = apply_mask(card, MASK_STOPS, 80)
    else:                                  # -------------- palier mobile
        photo = cover(PHOTO, width, height, 0.72, 0.32)
        scrim_m = Image.alpha_composite(
            hgrad(width, height, [(0.0, 0.80), (0.42, 0.45), (0.72, 0.05)] + [(1.0, 0.05)], INK),
            vgrad(height, width,
                  [(0.0, 0.32), (0.28, 0.10), (0.58, 0.40), (1.0, 0.90)], INK),
        )
        card = Image.alpha_composite(photo.convert("RGBA"), scrim_m)
        if state == "apres":
            fh = round(40 * FLOOR_RATIO)
            card.alpha_composite(vgrad(fh, width, FLOOR_STOPS, INK), (0, height - fh))
        card = mobile_content(card, state)
        if state == "apres":
            card = apply_mask(card, MASK_STOPS, 40)

    # Filet `border border-black/[0.07]` : 1 px a l'interieur du rayon.
    edge = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    ImageDraw.Draw(edge).rounded_rectangle(
        [0, 0, width - 1, height - 1], 16, outline=(0, 0, 0, 18), width=1
    )
    card = Image.alpha_composite(card, edge)
    return round_corners(card, 16)


def phone_mock(d, x, y, w, scale):
    """Mini-ecran « Reservation confirmee » (maquette du composant)."""
    h = int(w * 1.29)
    d.rounded_rectangle([x, y, x + w, y + h], int(14 * scale), fill=(26, 26, 31),
                        outline=(52, 52, 58))
    d.rounded_rectangle([x + int(5 * scale), y + int(5 * scale),
                         x + w - int(5 * scale), y + h - int(5 * scale)],
                        int(8 * scale), fill=(8, 8, 10))
    f = ImageFont.truetype(F_BOLD, max(6, int(9.5 * scale)))
    d.text((x + w * 0.2, y + int(16 * scale)), "AHMED RED CARS", font=f, fill=WHITE)
    d.rounded_rectangle([x + int(10 * scale), y + int(34 * scale),
                         x + w - int(10 * scale), y + int(92 * scale)],
                        int(8 * scale), fill=(20, 20, 25))
    fr = ImageFont.truetype(F_REG, max(6, int(8.5 * scale)))
    for i, row in enumerate(("Choix du véhicule", "Dates et lieu", "Confirmation")):
        ry = y + int(44 * scale) + i * int(17 * scale)
        r = int(4 * scale)
        d.ellipse([x + int(16 * scale), ry, x + int(16 * scale) + 2 * r, ry + 2 * r],
                  outline=(239, 69, 85))
        d.text((x + int(24 * scale), ry - 1), row, font=fr, fill=(191, 189, 185))
    r = int(10 * scale)
    cx = x + w // 2
    d.ellipse([cx - r, y + int(104 * scale), cx + r, y + int(104 * scale) + 2 * r],
              outline=(239, 69, 85), width=2)
    d.text((x + int(24 * scale), y + int(130 * scale)), "Réservation confirmée",
           font=fr, fill=WHITE)


def desktop_content(card, state):
    """Le contenu HTML du bandeau, aux positions de la grille reelle
    (min-h 452, py-11, ps-11, badges a ~118 px du pied)."""
    d = ImageDraw.Draw(card)
    w, h = card.size
    # Titre : 2,2 rem sur desktop « apres » ; l'ancien clamp a 1280 px.
    title_px = 35 if state == "apres" else 43
    f_eyebrow = ImageFont.truetype(F_REG, 11)
    f_title = ImageFont.truetype(F_BOLD, title_px)
    f_desc = ImageFont.truetype(F_REG, 14)
    f_badge = ImageFont.truetype(F_REG, 11)

    x, y = 44, 100
    d.rectangle([x, y + 4, x + 24, y + 6], fill=BORDEAUX)
    d.text((x + 34, y), "S I M P L E   ·   R A P I D E   ·   S É C U R I S É",
           font=f_eyebrow, fill=(240, 163, 173))
    y += 42
    d.text((x, y), "Réservations", font=f_title, fill=(250, 250, 250))
    d.text((x, y + int(title_px * 1.06)), "en 2 minutes", font=f_title, fill=(250, 250, 250))
    y += int(title_px * 1.06) * 2 + 16
    for line in ("Choisissez votre voiture, réservez en quelques clics",
                 "et prenez la route en toute simplicité."):
        d.text((x, y), line, font=f_desc, fill=(191, 189, 185))
        y += 22

    by = h - 120
    bx = x
    for i, lab in enumerate(("Réservation en 2 minutes", "Sans carte de crédit",
                             "Confirmation immédiate")):
        if i:
            d.rectangle([bx - 22, by, bx - 21, by + 16], fill=(64, 64, 70))
            bx += 6
        d.ellipse([bx, by, bx + 17, by + 17], outline=(232, 232, 232), width=2)
        bx += 26
        d.text((bx, by + 3), lab, font=f_badge, fill=(191, 189, 185))
        bx += int(d.textlength(lab, font=f_badge)) + 26

    phone_mock(d, w - 168 - 130, (h - 216) // 2, 168, 1.0)
    return card


def mobile_content(card, state):
    """390 px. Le titre du bandeau : 25,6 px apres (1,6 rem, echelle mobile
    de section) contre 27,3 px avant (clamp(1.5rem, 7vw, 1.75rem))."""
    d = ImageDraw.Draw(card)
    w, h = card.size
    f_eyebrow = ImageFont.truetype(F_REG, 10)
    f_title = ImageFont.truetype(F_BOLD, 26 if state == "apres" else 27)
    f_desc = ImageFont.truetype(F_REG, 12)
    f_badge = ImageFont.truetype(F_REG, 9)

    x, y = 16, 20
    d.rectangle([x, y + 4, x + 24, y + 6], fill=BORDEAUX)
    d.text((x + 34, y), "S I M P L E · R A P I D E · S É C U R I S É",
           font=f_eyebrow, fill=(240, 163, 173))
    y += 26
    d.text((x, y), "Réservations", font=f_title, fill=(250, 250, 250))
    d.text((x, y + 26), "en 2 minutes", font=f_title, fill=(250, 250, 250))
    y += 60
    d.text((x, y), "Choisissez votre voiture, réservez en", font=f_desc, fill=(191, 189, 185))
    d.text((x, y + 17), "quelques clics et prenez la route.", font=f_desc, fill=(191, 189, 185))

    phone_mock(d, w - 112 - 16, 40, 112, 0.72)

    by = h - 65   # `pb-10` : la rangee de badges vit a 40 px du pied
    bx = x
    for i, lab in enumerate(("Réservation en 2 min.", "Sans carte", "Confirmée")):
        if i:
            d.rectangle([bx - 10, by, bx - 9, by + 12], fill=(64, 64, 70))
            bx += 4
        d.ellipse([bx, by, bx + 13, by + 13], outline=(232, 232, 232), width=2)
        bx += 18
        d.text((bx, by + 2), lab, font=f_badge, fill=(191, 189, 185))
        bx += int(d.textlength(lab, font=f_badge)) + 12
    return card


# ---------------------------------------------------- la suite (fond blanc)
def section_head(canvas, y, state, compact=True, scale=1.0, h2_px=None):
    """Sourcil + H2 du selecteur : cran compact (apres) ou taille ecrite a
    la main de palier en palier (avant)."""
    d = ImageDraw.Draw(canvas)
    f_eyebrow = ImageFont.truetype(F_REG, int(11 * scale))
    f_h2 = ImageFont.truetype(F_BOLD, int(h2_px if h2_px else (28.2 if compact else 26.4)))
    d.rectangle([0, y + int(4 * scale), int(24 * scale), y + int(6 * scale)], fill=BORDEAUX)
    d.text((int(34 * scale), y), "V O T R E   A R R I V É E ,   N O T R E   P R I O R I T É",
           font=f_eyebrow, fill=BORDEAUX)
    d.text((0, y + int(24 * scale)), "Où souhaitez-vous récupérer votre voiture ?",
           font=f_h2, fill=(22, 21, 26))
    return canvas


def compose(state, width, card_h, pad_top=60, below=150, mb=8, h2_px=None, scale=1.0):
    """Une colonne : contexte d'encre, la carte, la transition, le blanc."""
    total_h = pad_top + card_h + card_h // 2 + below
    canvas = Image.new("RGBA", (width, total_h), WHITE + (255,))
    # Bandeau precedent (hero/fleet) : juste assez pour situer le bloc.
    canvas.alpha_composite(Image.new("RGBA", (width, pad_top), INK + (255,)), (0, 0))

    card = banner(width, card_h, state)
    canvas.alpha_composite(card, (0, pad_top))
    y = pad_top + card_h

    if state == "avant":
        # `.promo-fade` : bande autonome, 86 % de largeur, flou 9 px.
        y += mb
        band_w = round(width * 0.86)
        band = vgrad(24, band_w, [(0.0, 0.30), (1.0, 0.0)], INK).filter(ImageFilter.GaussianBlur(9))
        canvas.alpha_composite(band, ((width - band_w) // 2, y))
        y += 24
        section_head(canvas, y + 26, state, compact=False, h2_px=h2_px, scale=scale)
    else:
        section_head(canvas, y + 26, state, compact=True, h2_px=h2_px, scale=scale)
    return canvas.convert("RGB")


def zoom(canvas, card_h, pad_top, height=170):
    """Zoom vertical x2 sur la zone de transition."""
    y0 = pad_top + card_h - height
    band = canvas.crop((0, y0, canvas.width, y0 + height + 90))
    return band.resize((band.width, band.height * 2), Image.NEAREST)


def label(sheet, text, x, y, fill=(22, 21, 26)):
    ImageDraw.Draw(sheet).text((x, y), text, font=ImageFont.truetype(F_BOLD, 15), fill=fill)


def main():
    import os

    os.makedirs("design-proofs", exist_ok=True)

    # ---------------------------------------------------------- DESKTOP
    W, H, PAD = 1024, 452, 60
    before = compose("avant", W, H, PAD)
    after = compose("apres", W, H, PAD)
    gap = 36
    sheet = Image.new("RGB", (W * 2 + gap, before.height + 34), (245, 245, 247))
    sheet.paste(before, (0, 34))
    sheet.paste(after, (W + gap, 34))
    label(sheet, "AVANT — coupe franche + bande floutee — bandeau 2,1-2,7 rem / selecteur 1,65 rem", 4, 9)
    label(sheet, "APRES — dissolution portee par la carte — bandeau 2,2 rem / selecteur 1,76 rem", W + gap + 4, 9)
    sheet.save("design-proofs/promo-transition.png")

    # Le meme, zoom x2 sur la couture.
    zb, za = zoom(before, H, PAD), zoom(after, H, PAD)
    zsheet = Image.new("RGB", (W * 2 + gap, zb.height + 34), (245, 245, 247))
    zsheet.paste(zb, (0, 34))
    zsheet.paste(za, (W + gap, 34))
    label(zsheet, "AVANT — la coupe, la couture, la barre (zoom x2)", 4, 9)
    label(zsheet, "APRES — l'encre s'eteint, aucun element ajoute (zoom x2)", W + gap + 4, 9)
    zsheet.save("design-proofs/promo-transition-zoom.png")

    # ----------------------------------------------------------- MOBILE
    w, h = 358, 236          # carte 390 - 2*16, hauteur au contenu
    mb = compose("avant", w, h, 40, 120, h2_px=19.5, scale=0.62)
    ma = compose("apres", w, h, 40, 120, h2_px=20.5, scale=0.62)
    gap2 = 28
    msheet = Image.new("RGB", (w * 2 + gap2, ma.height + 34), (245, 245, 247))
    msheet.paste(mb, (0, 34))
    msheet.paste(ma, (w + gap2, 34))
    label(msheet, "AVANT — 390 px — bandeau 1,71 rem / selecteur 1,22 rem", 4, 9)
    label(msheet, "APRES — 390 px — bandeau 1,60 rem / selecteur 1,28 rem", w + gap2 + 4, 9)
    msheet.save("design-proofs/promo-transition-mobile.png")

    print("design-proofs/promo-transition.png", sheet.size)
    print("design-proofs/promo-transition-zoom.png", zsheet.size)
    print("design-proofs/promo-transition-mobile.png", msheet.size)


if __name__ == "__main__":
    main()

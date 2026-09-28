#!/usr/bin/env python3
"""Rebuild the official lockup's two type lines without touching the car artwork.

The source/output is the site's canonical transparent logo. Pixels in the car
zone (y=0..639) are copied directly, while the previous serif/3D wordmark and
signature are replaced with a restrained Montserrat Light treatment:

  AHMED  RED  CARS
  LOCATION DE VOITURES

AHMED/CARS use a near-white silver finish; RED keeps the brand red. The second
line is smaller and more widely tracked. The output remains a true RGBA PNG.

Run from the repository root:
    python3 scripts/redesign-logo-typography.py
"""

from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
LOGO = ROOT / "public/ahmed-red-cars-logo-officiel.png"
FONT = ROOT / "scripts/fonts/Montserrat-Light.ttf"

CANVAS_W, CANVAS_H = 1888, 965
CAR_ZONE_H = 640

# ImageMagick label metrics for the bundled Montserrat Light font.
MAIN_POINT_SIZE = 170
MAIN_KERNING = 10
MAIN_W, MAIN_H = 1736, 209
MAIN_X, MAIN_Y = 76, 634
RED_X, RED_W = 799, 368

SUB_POINT_SIZE = 55
SUB_KERNING = 20
SUB_W, SUB_H = 1071, 69
SUB_X, SUB_Y = 408, 895


def run(*args: str) -> None:
    subprocess.run([str(a) for a in args], check=True, cwd=ROOT)


def dimensions(path: Path) -> tuple[int, int]:
    result = subprocess.run(
        ["identify", "-format", "%w %h", str(path)],
        check=True,
        capture_output=True,
        text=True,
        cwd=ROOT,
    ).stdout
    width, height = (int(value) for value in result.split())
    return width, height


def masked_gradient(
    mask: Path,
    output: Path,
    width: int,
    height: int,
    top: str,
    bottom: str,
) -> None:
    run(
        "convert",
        "-size", f"{width}x{height}",
        f"gradient:{top}-{bottom}",
        "-alpha", "off",
        str(mask),
        "-compose", "CopyOpacity",
        "-composite",
        str(output),
    )


def masked_solid(
    mask: Path,
    output: Path,
    width: int,
    height: int,
    color: str,
    opacity: float,
) -> None:
    run(
        "convert",
        "-size", f"{width}x{height}",
        f"xc:{color}",
        "-alpha", "off",
        str(mask),
        "-compose", "CopyOpacity",
        "-composite",
        "-channel", "A",
        "-evaluate", "multiply", str(opacity),
        "+channel",
        str(output),
    )


def main() -> None:
    if not LOGO.exists():
        raise SystemExit(f"Missing source logo: {LOGO}")
    if not FONT.exists():
        raise SystemExit(f"Missing bundled font: {FONT}")
    if dimensions(LOGO) != (CANVAS_W, CANVAS_H):
        raise SystemExit(
            f"Unexpected logo size {dimensions(LOGO)}; expected "
            f"{CANVAS_W}x{CANVAS_H}. Refusing to alter the artwork."
        )

    with tempfile.TemporaryDirectory(prefix="arc-logo-") as folder:
        tmp = Path(folder)
        car = tmp / "car.png"
        main_mask = tmp / "main-mask.png"
        main_silver = tmp / "main-silver.png"
        red_mask = tmp / "red-mask.png"
        red_fill = tmp / "red-fill.png"
        main_type = tmp / "main-type.png"
        main_depth = tmp / "main-depth.png"
        sub_mask = tmp / "sub-mask.png"
        sub_type = tmp / "sub-type.png"
        sub_depth = tmp / "sub-depth.png"
        output = tmp / "logo.png"

        # Preserve every source pixel belonging to the car/emblem. The old type
        # starts below this crop, after a fully transparent separator.
        run(
            "convert", str(LOGO),
            "-crop", f"{CANVAS_W}x{CAR_ZONE_H}+0+0",
            "+repage", str(car),
        )

        run(
            "convert",
            "-background", "none",
            "-fill", "white",
            "-font", str(FONT),
            "-pointsize", str(MAIN_POINT_SIZE),
            "-kerning", str(MAIN_KERNING),
            "label:AHMED RED CARS",
            str(main_mask),
        )
        if dimensions(main_mask) != (MAIN_W, MAIN_H):
            raise SystemExit(
                f"Unexpected main text metrics {dimensions(main_mask)}; "
                f"expected {MAIN_W}x{MAIN_H}."
            )

        # Near-white chrome is intentionally restrained: just one soft tonal
        # transition, no bevel. RED receives the same treatment in brand red.
        masked_gradient(
            main_mask, main_silver, MAIN_W, MAIN_H,
            "#ffffff", "#cbd0d5",
        )
        run(
            "convert", str(main_mask),
            "-crop", f"{RED_W}x{MAIN_H}+{RED_X}+0",
            "+repage", str(red_mask),
        )
        masked_gradient(
            red_mask, red_fill, RED_W, MAIN_H,
            "#ff3340", "#bd000d",
        )
        run(
            "convert", str(main_silver), str(red_fill),
            "-geometry", f"+{RED_X}+0",
            "-compose", "Over", "-composite",
            str(main_type),
        )
        masked_solid(
            main_mask, main_depth, MAIN_W, MAIN_H,
            "#555b61", 0.24,
        )

        run(
            "convert",
            "-background", "none",
            "-fill", "white",
            "-font", str(FONT),
            "-pointsize", str(SUB_POINT_SIZE),
            "-kerning", str(SUB_KERNING),
            "label:LOCATION DE VOITURES",
            str(sub_mask),
        )
        if dimensions(sub_mask) != (SUB_W, SUB_H):
            raise SystemExit(
                f"Unexpected subtitle metrics {dimensions(sub_mask)}; "
                f"expected {SUB_W}x{SUB_H}."
            )
        masked_gradient(
            sub_mask, sub_type, SUB_W, SUB_H,
            "#f8f9fa", "#aeb4ba",
        )
        masked_solid(
            sub_mask, sub_depth, SUB_W, SUB_H,
            "#555b61", 0.20,
        )

        # A two-pixel vertical offset supplies barely perceptible depth without
        # the heavy drop shadow of the previous lettering.
        run(
            "convert",
            "-size", f"{CANVAS_W}x{CANVAS_H}", "xc:none",
            str(car), "-geometry", "+0+0", "-compose", "Over", "-composite",
            str(main_depth), "-geometry", f"+{MAIN_X}+{MAIN_Y + 2}", "-composite",
            str(main_type), "-geometry", f"+{MAIN_X}+{MAIN_Y}", "-composite",
            str(sub_depth), "-geometry", f"+{SUB_X}+{SUB_Y + 2}", "-composite",
            str(sub_type), "-geometry", f"+{SUB_X}+{SUB_Y}", "-composite",
            "-strip",
            "-define", "png:color-type=6",
            "-define", "png:compression-level=9",
            str(output),
        )

        if dimensions(output) != (CANVAS_W, CANVAS_H):
            raise SystemExit("Generated logo has an invalid canvas size.")
        output.replace(LOGO)

    print(f"Updated {LOGO.relative_to(ROOT)} ({CANVAS_W}x{CANVAS_H}, RGBA)")


if __name__ == "__main__":
    main()

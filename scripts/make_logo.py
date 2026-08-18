from PIL import Image, ImageDraw, ImageFont

GOLD = (203, 163, 101)
BG = (5, 5, 5)
FONT = "/tmp/CormorantGaramond-SemiBold.ttf"
OUT = "/app/frontend/public"


def load_font(size):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_name("SemiBold")
    except Exception:
        pass
    return f


def monogram(size):
    img = Image.new("RGBA", (size, size), BG + (255,))
    d = ImageDraw.Draw(img)
    inset = int(size * 0.055)
    w = max(2, int(size * 0.012))
    d.rectangle([inset, inset, size - inset - 1, size - inset - 1], outline=GOLD, width=w)

    font = load_font(int(size * 0.52))
    probe = Image.new("RGBA", (10, 10))
    dp = ImageDraw.Draw(probe)
    bbox = dp.textbbox((0, 0), "C", font=font)
    cw, ch = bbox[2] - bbox[0], bbox[3] - bbox[1]

    glyph = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    dg = ImageDraw.Draw(glyph)
    dg.text((-bbox[0], -bbox[1]), "C", font=font, fill=GOLD)
    flipped = glyph.transpose(Image.FLIP_LEFT_RIGHT)

    overlap = int(cw * 0.38)
    total_w = cw * 2 - overlap
    x0 = (size - total_w) // 2
    y0 = (size - ch) // 2 - int(size * 0.015)
    img.alpha_composite(glyph, (x0, y0))
    img.alpha_composite(flipped, (x0 + cw - overlap, y0))
    return img


master = monogram(1024)
master.resize((512, 512), Image.LANCZOS).convert("RGB").save(f"{OUT}/logo512.png")
master.resize((192, 192), Image.LANCZOS).convert("RGB").save(f"{OUT}/logo192.png")
master.resize((180, 180), Image.LANCZOS).convert("RGB").save(f"{OUT}/apple-touch-icon.png")
master.save(f"{OUT}/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

W, H = 1200, 630
og = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(og)
d.rectangle([28, 28, W - 29, H - 29], outline=GOLD, width=3)
og.paste(monogram(360).convert("RGB"), (90, (H - 360) // 2))
d.text((510, 205), "Canepa Cerisola", font=load_font(92), fill=(255, 255, 255))
x = 514
f_small = load_font(34)
for ch in "ARTGALLERY":
    d.text((x, 345), ch, font=f_small, fill=GOLD)
    x += int(d.textlength(ch, font=f_small)) + 15
d.text((514, 445), "Meno pareti vuote, più emozioni.", font=load_font(44), fill=(161, 161, 170))
og.save(f"{OUT}/og-image.png")

print("logo files generated")

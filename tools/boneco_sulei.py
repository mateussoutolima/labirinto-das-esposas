"""Boneco do Sulei: cabelo preto curto e cacheado, barba cheia preta, pele clara,
camiseta preta lisa e calça jeans.

Rodar:  python3 tools/boneco_sulei.py   (gera assets/noivo_sulei.png e noivo_sulei_mundo.png)
"""
import os
from PIL import Image, ImageDraw
import make_assets as M

OUT = M.OUT
SKIN = (240, 196, 166, 255)
SKIN_D = (208, 158, 130, 255)
BEARD = (36, 28, 28, 255)
HAIR = (26, 20, 22, 255)
HAIR_HI = (80, 66, 68, 255)
SHIRT = (48, 46, 54, 255)
SHIRT_HI = (80, 76, 90, 255)
JEANS = (62, 100, 168, 255)
EYE = (36, 24, 20, 255)
WHITE = (250, 250, 246, 255)
MOUTH = (126, 46, 50, 255)

PAL = {'H': HAIR, 'k': HAIR_HI, 's': SKIN, 'S': SKIN_D, 'e': EYE, 'b': BEARD, 'm': WHITE,
       't': SHIRT, 'T': SHIRT_HI, 'p': JEANS, 'f': (52, 38, 32, 255)}

FRONT = [  # metade esquerda; a direita é espelhada
    "........", "....H.HH", "...HkHkH", "...HHkHk", "...HHsss", "...Hssss", "...ssesS", "...bsssS",
    "...bbbbb", "...bbbmm", "....bbbb", "....tttt", "....tTtt", "...s.ttt", ".....ppp", ".....ff."]
BACK = [
    "........", "....H.HH", "...HkHkH", "...HHkHk", "...HkHHH", "...HHHkH", "...HHHHH", "...sHHHH",
    "...ssHHH", "....ssss", ".....sss", "....tttt", "....tTtt", "...s.ttt", ".....ppp", ".....ff."]
SIDE = [  # desenhado olhando para a esquerda; walker() espelha
    "................", "......H.HH.HH...", ".....HkHHkHHHH..", ".....HHkHHHkHH..", ".....sssHHHHH...",
    ".....ssssHHHH...", ".....sessssHH...", "....ssssssbHH...", ".....bbbbbbH....", ".....mmbbbbb....",
    ".....bbbbbb.....", "......tttt......", "......tTtt......", "......tstt......", "......pppp......",
    ".....ff.ff......"]


def _img(rows):
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        assert len(r) == 16, (y, r)
        for x, ch in enumerate(r):
            if ch != '.':
                im.putpixel((x, y), PAL[ch])
    return M.outline(im)


def _set(rows, y, row):
    rows = list(rows)
    rows[y] = row
    return rows


def walker():
    front = [r + r[::-1] for r in FRONT]
    back = [r + r[::-1] for r in BACK]
    fa = _set(front, 15, "....fff....ff...")
    fb = _set(front, 15, "....ff....fff...")
    ba = _set(back, 15, "....fff....ff...")
    bb = _set(back, 15, "....ff....fff...")
    sa = _set(SIDE, 15, "...fff....ff....")
    sb = _set(SIDE, 15, ".....ff.fff.....")
    side, sa, sb = ([r[::-1] for r in f] for f in (SIDE, sa, sb))
    frames = [front, back, side, front, fa, fb, ba, bb, sa, sb]
    sheet = Image.new("RGBA", (160, 16), (0, 0, 0, 0))
    for k, rows in enumerate(frames):
        sheet.paste(_img(rows), (k * 16, 0))
    return sheet


def portrait():
    """Retrato 48x48."""
    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([2, 36, 45, 64], fill=SHIRT)  # camiseta preta
    d.rectangle([19, 30, 28, 39], fill=SKIN_D)
    d.arc([16, 33, 31, 42], 0, 180, fill=SHIRT_HI)
    d.ellipse([10, 20, 14, 27], fill=SKIN)
    d.ellipse([33, 20, 37, 27], fill=SKIN)
    d.ellipse([12, 5, 35, 24], fill=HAIR)  # cabelo cacheado
    for cx, cy in [(14, 11), (17, 7), (21, 5), (26, 5), (30, 7), (33, 11)]:
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=HAIR)
    d.ellipse([13, 9, 34, 38], fill=SKIN)
    d.polygon([(13, 18), (14, 11), (19, 8), (24, 9), (29, 8), (33, 11), (34, 18), (31, 13), (24, 12), (16, 13)], fill=HAIR)
    for cx, cy in [(15, 10), (19, 6), (24, 5), (29, 7), (32, 11), (21, 10), (27, 10)]:
        d.arc([cx - 2, cy - 2, cx + 2, cy + 2], 180, 360, fill=HAIR_HI)
    d.line([(16, 17), (21, 16)], fill=HAIR, width=2)
    d.line([(26, 16), (31, 17)], fill=HAIR, width=2)
    for x in (18, 28):
        d.rectangle([x, 20, x + 1, 22], fill=EYE)
        d.point([(x, 20)], fill=WHITE)
    d.line([(23, 21), (22, 26), (25, 26)], fill=SKIN_D)
    d.polygon([(13, 22), (13, 31), (17, 38), (24, 41), (30, 38), (34, 31), (34, 22), (31, 28), (24, 27), (16, 28)], fill=BEARD)  # barba cheia
    d.polygon([(17, 30), (20, 28), (23, 28), (24, 29), (25, 28), (28, 28), (31, 30), (27, 30), (24, 30), (21, 30)], fill=HAIR)  # bigode
    d.chord([20, 28, 28, 34], 0, 180, fill=MOUTH)
    d.line([(21, 31), (27, 31)], fill=WHITE)
    return M.outline(im)


if __name__ == "__main__":
    walker().save(os.path.join(OUT, "noivo_sulei_mundo.png"))
    portrait().save(os.path.join(OUT, "noivo_sulei.png"))
    print("ok")

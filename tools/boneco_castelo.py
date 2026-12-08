"""Boneco do Castelo: cabelo castanho ondulado com mecha grisalha, óculos redondos pretos,
bigode escuro, cavanhaque grisalho, pele clara, camiseta preta e calça jeans.

Rodar:  python3 tools/boneco_castelo.py   (gera assets/noivo_castelo.png e noivo_castelo_mundo.png)
"""
import os
from PIL import Image, ImageDraw
import make_assets as M

OUT = M.OUT
SKIN = (240, 196, 166, 255)
SKIN_D = (208, 158, 130, 255)
HAIR = (110, 76, 52, 255)
HAIR_HI = (150, 112, 80, 255)
GREY = (176, 172, 168, 255)
MUST = (52, 36, 28, 255)
GLASS = (24, 20, 24, 255)
SHIRT = (40, 38, 46, 255)
SHIRT_HI = (76, 72, 86, 255)
JEANS = (62, 100, 168, 255)
EYE = (36, 24, 20, 255)
WHITE = (250, 250, 246, 255)
MOUTH = (126, 46, 50, 255)

PAL = {'H': HAIR, 'k': HAIR_HI, 'g': GREY, 's': SKIN, 'S': SKIN_D, 'o': GLASS, 'e': EYE, 'b': MUST,
       'm': WHITE, 't': SHIRT, 'T': SHIRT_HI, 'p': JEANS, 'f': (52, 38, 32, 255)}

FRONT = [  # metade esquerda; a direita é espelhada (a mecha grisalha entra depois, só de um lado)
    "........", "....HkHH", "...HHkHk", "...HkHHH", "...HHsss", "...Hssss", "...ooose", "...osooS",
    "...ssbbb", "...ssgmm", "....sggg", "....tttt", "....tTtt", "...s.ttt", ".....ppp", ".....ff."]
BACK = [
    "........", "....HkHH", "...HHkHk", "...HkHHH", "...HHHkH", "...HkHHH", "...HHHHH", "...sHHHH",
    "...ssHHH", "....ssss", ".....sss", "....tttt", "....tTtt", "...s.ttt", ".....ppp", ".....ff."]
SIDE = [  # olhando para a esquerda; walker() espelha
    "................", "......HkHHkH....", ".....HHkHHHkHH..", ".....HkHHHgHgH..", ".....sssHHHgH...",
    ".....ssssHHHH...", "....ooosssHH....", "....oeosssHH....", "....sbbbsssH....", ".....ggsss......",
    "......gss.......", "......tttt......", "......tTtt......", "......tstt......", "......pppp......",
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


def _mecha(rows):
    """Mecha grisalha do lado direito da cabeça (de frente)."""
    rows = list(rows)
    rows[2] = rows[2][:11] + "gHg" + rows[2][14:]
    rows[3] = rows[3][:11] + "Hgg" + rows[3][14:]
    return rows


def walker():
    front = _mecha([r + r[::-1] for r in FRONT])
    back = [r + r[::-1] for r in BACK]
    back = [r[:2] + r[2:5].replace('H', 'g', 1) + r[5:] if i in (2, 3) else r for i, r in enumerate(back)]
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
    d.ellipse([11, 4, 36, 24], fill=HAIR)  # cabelo ondulado e volumoso
    for cx, cy in [(13, 12), (16, 7), (21, 4), (27, 4), (31, 7), (34, 12)]:
        d.ellipse([cx - 4, cy - 3, cx + 4, cy + 3], fill=HAIR)
    for cx, cy in [(31, 8), (34, 12), (33, 16)]:  # mecha grisalha
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=GREY)
    d.ellipse([13, 10, 34, 38], fill=SKIN)
    d.polygon([(13, 18), (14, 11), (19, 9), (24, 10), (29, 8), (33, 11), (34, 18), (31, 13), (25, 14), (17, 13)], fill=HAIR)
    for cx, cy in [(16, 8), (21, 5), (26, 6), (19, 11), (24, 9)]:
        d.arc([cx - 3, cy - 2, cx + 3, cy + 2], 180, 360, fill=HAIR_HI)
    d.line([(16, 16), (21, 16)], fill=HAIR, width=2)  # sobrancelhas
    d.line([(26, 16), (31, 16)], fill=HAIR, width=2)
    for x0 in (14, 25):  # óculos redondos
        d.ellipse([x0, 17, x0 + 8, 25], outline=GLASS, width=2)
    d.line([(22, 20), (25, 20)], fill=GLASS)
    for x in (18, 28):
        d.rectangle([x, 20, x + 1, 22], fill=EYE)
        d.point([(x, 20)], fill=WHITE)
    d.line([(23, 23), (22, 27), (25, 27)], fill=SKIN_D)
    d.polygon([(17, 30), (20, 28), (23, 28), (24, 29), (25, 28), (28, 28), (31, 30), (27, 30), (24, 30), (21, 30)], fill=MUST)  # bigode
    d.chord([19, 28, 29, 35], 0, 180, fill=MOUTH)  # sorriso
    d.line([(20, 31), (28, 31)], fill=WHITE)
    d.polygon([(20, 36), (24, 40), (28, 36), (26, 38), (22, 38)], fill=GREY)  # cavanhaque grisalho
    d.rectangle([21, 36, 27, 38], fill=GREY)
    return M.outline(im)


if __name__ == "__main__":
    walker().save(os.path.join(OUT, "noivo_castelo_mundo.png"))
    portrait().save(os.path.join(OUT, "noivo_castelo.png"))
    print("ok")

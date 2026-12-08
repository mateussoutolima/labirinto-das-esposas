"""Gera as imagens e sons do jogo a partir de fonte_assets/.

Rodar:  python3 tools/make_assets.py
"""
import os
import random
import subprocess
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "fonte_assets")
OUT = os.path.join(ROOT, "assets")
os.makedirs(OUT, exist_ok=True)

OUTLINE = (24, 20, 36, 255)


def outline(img, color=OUTLINE):
    """Contorno de 1px em volta do que não é transparente (estilo pixel art)."""
    w, h = img.size
    src = img.load()
    out = img.copy()
    o = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0 and src[nx, ny][:3] != color[:3]:
                    o[x, y] = color
                    break
    return out


# ---------------------------------------------------------------- noivas (mundo)
HAIR = (237, 189, 52)
HEADBAND = (143, 0, 0)
PINK = (255, 147, 147)
WHITE = (250, 250, 255)
VEIL = (226, 232, 248)
TEAM_HAIR = [HAIR, (128, 78, 44)]  # time 1 loira, time 2 morena


def make_brides():
    sheet = Image.open(os.path.join(SRC, "characters.png")).convert("RGBA")
    girl = sheet.crop((0, 16 * 16, 160, 17 * 16))
    out = Image.new("RGBA", (160, 32), (0, 0, 0, 0))
    for team, hair in enumerate(TEAM_HAIR):
        g = girl.copy()
        px = g.load()
        for col in range(10):
            back = col in (1, 6, 7)  # quadros de costas
            for y in range(16):
                for x in range(col * 16, col * 16 + 16):
                    r, gg, b, a = px[x, y]
                    if a == 0:
                        continue
                    c = (r, gg, b)
                    if c == PINK and y >= 9:
                        px[x, y] = WHITE + (255,)
                    elif c == HEADBAND:
                        px[x, y] = VEIL + (255,)
                    elif c == HAIR:
                        if back and 3 <= y <= 13 and (x - col * 16) in range(4, 12):
                            px[x, y] = VEIL + (255,)  # véu caindo nas costas
                        else:
                            px[x, y] = hair + (255,)
        # tira as "listras" escuras do vestido (pixels de contorno no meio do branco)
        snap = g.copy().load()
        for col in range(10):
            for y in range(9, 15):
                for x in range(col * 16 + 1, col * 16 + 15):
                    if snap[x, y][:3] != (7, 24, 33) or snap[x, y][3] == 0:
                        continue
                    nb = [snap[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                    if all(n[3] > 0 for n in nb) and sum(n[:3] == WHITE for n in nb) >= 1:
                        px[x, y] = (214, 214, 230, 255)
        out.paste(g, (0, team * 16))
    out.save(os.path.join(OUT, "noivas.png"))
    # mago e outros NPCs: o pacote original inteiro
    sheet.save(os.path.join(OUT, "personagens.png"))


GROOM_ROWS = [2, 9, 17, 18, 0, 8]


def is_skin(c):
    r, g, b = c[:3]
    return r > 200 and g > 140 and b > 100 and r >= g >= b


def make_groom_walkers():
    """Bonecos masculinos do pacote com a roupa pintada de terno (noivos no labirinto)."""
    sheet = Image.open(os.path.join(SRC, "characters.png")).convert("RGBA")
    out = Image.new("RGBA", (160, 16 * len(GROOM_ROWS)), (0, 0, 0, 0))
    for i, row in enumerate(GROOM_ROWS):
        g = sheet.crop((0, row * 16, 160, row * 16 + 16))
        px = g.load()
        for col in range(10):
            for y in range(9, 16):
                for x in range(col * 16, col * 16 + 16):
                    c = px[x, y]
                    if c[3] == 0 or c[:3] == (7, 24, 33) or is_skin(c):
                        continue
                    px[x, y] = (46, 46, 64, 255)
            # camisa branca e gravata no meio do peito (quadros de frente: 0, 4, 5)
            if col in (0, 4, 5):
                for y in (9, 10):
                    for x in (col * 16 + 7, col * 16 + 8):
                        if px[x, y][3] and px[x, y][:3] == (46, 46, 64):
                            px[x, y] = (250, 250, 255, 255)
                if px[col * 16 + 7, 9][:3] == (250, 250, 255):
                    px[col * 16 + 7, 9] = (200, 40, 60, 255)
                    px[col * 16 + 8, 9] = (200, 40, 60, 255)
        out.paste(g, (0, i * 16))
    out.save(os.path.join(OUT, "noivos_mundo.png"))


# ---------------------------------------------------------------- batalha
def make_groom(hair, skin, tie, name):
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    tux = (36, 36, 52, 255)
    tux_hi = (70, 70, 96, 255)
    d.polygon([(3, 31), (7, 23), (24, 23), (28, 31)], fill=tux)
    d.line([(8, 24), (6, 30)], fill=tux_hi)
    d.line([(23, 24), (25, 30)], fill=tux_hi)
    d.polygon([(13, 23), (18, 23), (16, 31), (15, 31)], fill=WHITE + (255,))
    d.rectangle([14, 19, 17, 23], fill=skin)
    d.rectangle([13, 23, 18, 24], fill=tie)
    d.point([(15, 24), (16, 24)], fill=(min(tie[0] + 60, 255), tie[1], tie[2], 255))
    d.point([(9, 26), (10, 26), (9, 27)], fill=(255, 255, 255, 255))  # flor na lapela
    d.point([(10, 27)], fill=(240, 120, 160, 255))
    d.ellipse([9, 5, 22, 21], fill=skin)
    d.rectangle([7, 11, 8, 14], fill=skin)
    d.rectangle([23, 11, 24, 14], fill=skin)
    d.ellipse([8, 2, 23, 12], fill=hair)
    d.rectangle([8, 7, 9, 11], fill=hair)
    d.rectangle([22, 7, 23, 11], fill=hair)
    d.point([(12, 13), (12, 14), (19, 13), (19, 14)], fill=OUTLINE)
    d.line([(14, 17), (17, 17)], fill=(150, 60, 60, 255))
    d.point([(13, 16), (18, 16)], fill=(150, 60, 60, 255))
    blush = (min(skin[0] + 10, 255), max(skin[1] - 40, 0), max(skin[2] - 30, 0), 255)
    d.point([(11, 16), (20, 16)], fill=blush)
    im = outline(im)
    im.save(os.path.join(OUT, f"noivo_{name}.png"))


def make_bride_back(hair, name):
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(2, 31), (7, 22), (24, 22), (29, 31)], fill=WHITE + (255,))
    d.line([(7, 25), (5, 31)], fill=(210, 212, 228, 255))
    d.line([(24, 25), (26, 31)], fill=(210, 212, 228, 255))
    d.ellipse([9, 4, 22, 22], fill=hair + (255,))
    d.rectangle([11, 17, 20, 25], fill=hair + (255,))
    veil = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    vd = ImageDraw.Draw(veil)
    vd.polygon([(11, 6), (20, 6), (27, 31), (4, 31)], fill=VEIL + (120,))
    im = Image.alpha_composite(im, veil)
    d = ImageDraw.Draw(im)
    for x in range(11, 21, 2):
        d.point([(x, 5)], fill=(255, 214, 90, 255))  # tiara
    d.point([(15, 4), (16, 4)], fill=(255, 214, 90, 255))
    im = outline(im)
    im.save(os.path.join(OUT, f"noiva_costas_{name}.png"))


SKINS = [(255, 206, 160, 255), (226, 168, 120, 255), (176, 118, 78, 255), (120, 78, 52, 255)]
HAIRS = [(60, 40, 30, 255), (30, 26, 30, 255), (150, 96, 50, 255), (220, 180, 80, 255)]
TIES = [(200, 40, 60, 255), (60, 90, 200, 255), (60, 160, 90, 255), (150, 60, 170, 255)]


def make_battle():
    for i in range(4):
        make_groom(HAIRS[i], SKINS[(i * 3) % 4], TIES[i], str(i))
    make_bride_back(TEAM_HAIR[0], "0")
    make_bride_back(TEAM_HAIR[1], "1")


# ---------------------------------------------------------------- ícones 16x16
def icon(name, draw):
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    draw(ImageDraw.Draw(im))
    outline(im).save(os.path.join(OUT, f"{name}.png"))


def draw_ring(d):
    gold = (250, 200, 60, 255)
    d.ellipse([2, 5, 13, 14], outline=gold, width=2)
    d.arc([2, 5, 13, 14], 200, 300, fill=(255, 240, 160, 255))
    d.polygon([(6, 4), (9, 1), (12, 4), (9, 7)], fill=(190, 240, 255, 255))
    d.point([(8, 3)], fill=(255, 255, 255, 255))


def draw_torch(d):
    d.rectangle([7, 7, 9, 15], fill=(140, 90, 50, 255))
    d.rectangle([6, 6, 10, 8], fill=(90, 90, 100, 255))
    d.polygon([(8, 0), (12, 4), (10, 6), (6, 6), (4, 4)], fill=(255, 140, 30, 255))
    d.polygon([(8, 2), (10, 4), (9, 5), (7, 5), (6, 4)], fill=(255, 230, 90, 255))


def draw_pick(d):
    d.line([(3, 14), (11, 6)], fill=(140, 90, 50, 255), width=2)
    d.arc([2, 1, 15, 13], 200, 340, fill=(170, 175, 190, 255), width=2)
    d.point([(4, 6), (14, 6)], fill=(230, 235, 245, 255))


def draw_compass(d):
    d.ellipse([1, 1, 14, 14], fill=(200, 160, 60, 255))
    d.ellipse([3, 3, 12, 12], fill=(250, 245, 230, 255))
    d.polygon([(8, 3), (10, 8), (6, 8)], fill=(220, 50, 70, 255))
    d.polygon([(8, 12), (10, 8), (6, 8)], fill=(90, 90, 110, 255))


def draw_arrow(d):
    d.polygon([(15, 8), (6, 1), (6, 5), (0, 5), (0, 11), (6, 11), (6, 15)], fill=(255, 230, 90, 255))


def draw_bang(d):
    d.rectangle([3, 0, 12, 15], fill=(255, 255, 255, 255))
    d.rectangle([7, 2, 8, 9], fill=(220, 40, 60, 255))
    d.rectangle([7, 11, 8, 13], fill=(220, 40, 60, 255))


def draw_heart(d):
    red = (230, 60, 90, 255)
    d.ellipse([1, 3, 8, 10], fill=red)
    d.ellipse([7, 3, 14, 10], fill=red)
    d.polygon([(2, 8), (13, 8), (8, 14)], fill=red)
    d.point([(4, 5)], fill=(255, 200, 210, 255))


# ---------------------------------------------------------------- tiles 16x16
def noise_tile(base, dots, seed, n=14):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (16, 16), base + (255,))
    px = im.load()
    for _ in range(n):
        px[rnd.randrange(16), rnd.randrange(16)] = rnd.choice(dots) + (255,)
    return im


FLOOR = (206, 182, 142)
FLOOR_D = [(184, 156, 118), (222, 200, 162)]


def floor(seed=1):
    return noise_tile(FLOOR, FLOOR_D, seed)


def make_tiles():
    tiles = []
    # 0 chão (2 variações) — índices 0 e 1
    tiles.append(floor(1))
    tiles.append(floor(7))
    # 2 parede de pedra
    wall = Image.new("RGBA", (16, 16), (70, 52, 60, 255))
    d = ImageDraw.Draw(wall)
    d.rectangle([0, 0, 15, 9], fill=(116, 88, 84, 255))
    d.rectangle([0, 10, 15, 15], fill=(72, 54, 62, 255))
    d.line([(0, 9), (15, 9)], fill=(46, 34, 44, 255))
    for (x, y) in [(3, 2), (10, 4), (6, 6), (13, 1)]:
        d.point([(x, y), (x + 1, y)], fill=(150, 120, 110, 255))
    for (x, y) in [(2, 12), (9, 13), (13, 11)]:
        d.point([(x, y)], fill=(52, 38, 48, 255))
    d.line([(7, 0), (7, 8)], fill=(92, 70, 72, 255))
    tiles.append(wall)
    # 3 canteiro de flores (onde aparecem noivos)
    fl = floor(3)
    d = ImageDraw.Draw(fl)
    rnd = random.Random(5)
    for _ in range(10):
        x, y = rnd.randrange(1, 15), rnd.randrange(1, 15)
        d.line([(x, y), (x, y + 2)], fill=(80, 150, 70, 255))
        d.point([(x - 1, y + 1)], fill=(100, 170, 80, 255))
    for (x, y, c) in [(3, 3, (250, 250, 255)), (11, 4, (255, 150, 190)), (6, 10, (255, 150, 190)),
                      (12, 12, (250, 250, 255)), (2, 13, (255, 210, 90))]:
        d.point([(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)], fill=c + (255,))
    tiles.append(fl)
    # 4 pedra que quebra (sobre o chão)
    rock = floor(4)
    r2 = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(r2)
    d.ellipse([1, 2, 14, 15], fill=(140, 140, 156, 255))
    d.ellipse([3, 3, 9, 8], fill=(178, 178, 192, 255))
    d.line([(8, 6), (10, 9), (8, 12)], fill=(80, 80, 96, 255))
    d.line([(10, 9), (12, 10)], fill=(80, 80, 96, 255))
    rock = Image.alpha_composite(rock, outline(r2))
    tiles.append(rock)
    # 5 saída fechada (altar com grade)  6 saída aberta
    for open_ in (False, True):
        t = Image.new("RGBA", (16, 16), (150, 30, 50, 255))
        d = ImageDraw.Draw(t)
        d.rectangle([1, 1, 14, 15], fill=(196, 50, 70, 255))
        d.rectangle([3, 2, 12, 15], fill=(255, 245, 220, 255) if open_ else (40, 30, 40, 255))
        d.arc([3, -2, 12, 7], 180, 360, fill=(255, 214, 90, 255), width=1)
        if open_:
            d.ellipse([5, 5, 10, 10], fill=(255, 200, 220, 255))
            d.point([(7, 7), (8, 7)], fill=(230, 60, 90, 255))
        else:
            for x in (4, 7, 10):
                d.line([(x, 3), (x, 15)], fill=(200, 200, 210, 255))
            d.rectangle([6, 8, 9, 11], fill=(255, 214, 90, 255))
        tiles.append(t)
    # 7 entrada (tapete)
    t = floor(9)
    d = ImageDraw.Draw(t)
    d.rectangle([2, 2, 13, 13], fill=(196, 50, 70, 255))
    d.rectangle([4, 4, 11, 11], fill=(230, 90, 110, 255))
    tiles.append(t)
    # 8 cascalho (pedra quebrada)
    t = floor(11)
    d = ImageDraw.Draw(t)
    for (x, y) in [(3, 4), (10, 3), (6, 10), (12, 12), (2, 12), (8, 7)]:
        d.rectangle([x, y, x + 1, y + 1], fill=(140, 140, 156, 255))
        d.point([(x, y)], fill=(178, 178, 192, 255))
    tiles.append(t)
    sheet = Image.new("RGBA", (16 * len(tiles), 16))
    for i, t in enumerate(tiles):
        sheet.paste(t, (i * 16, 0))
    sheet.save(os.path.join(OUT, "tiles.png"))


# ---------------------------------------------------------------- sons
def make_audio():
    music = {
        "Title-Theme.wav": "musica_titulo.mp3",
        "And-the-Journey-Begins.wav": "musica_labirinto.mp3",
        "Decisive-Battle.wav": "musica_batalha.mp3",
    }
    sfx = {
        "03_Claw_03.wav": "sfx_golpe.mp3",
        "03_Step_grass_03.wav": "sfx_passo.mp3",
        "13_Ice_explosion_01.wav": "sfx_magia.mp3",
        "51_Flee_02.wav": "sfx_fuga.mp3",
    }
    for src, dst, rate in [(k, v, "64k") for k, v in music.items()] + [(k, v, "64k") for k, v in sfx.items()]:
        out = os.path.join(OUT, dst)
        if os.path.exists(out):
            continue
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", os.path.join(SRC, src),
                        "-ac", "1", "-b:a", rate, out], check=True)


if __name__ == "__main__":
    make_brides()
    make_battle()
    icon("alianca", draw_ring)
    icon("tocha", draw_torch)
    icon("picareta", draw_pick)
    icon("coracao", draw_heart)
    icon("bussola", draw_compass)
    icon("seta", draw_arrow)
    icon("exclamacao", draw_bang)
    make_groom_walkers()
    make_tiles()
    make_audio()
    # as esposas exploradoras substituem os desenhos acima
    # (os bonecos dos maridos são desenhados por peças no jogo: src/bonecos.js)
    import esposas
    sheet = Image.new("RGBA", (160, 32), (0, 0, 0, 0))
    for t in (0, 1):
        sheet.paste(esposas.walker(t), (0, t * 16))
        esposas.back_view(t).save(os.path.join(OUT, f"noiva_costas_{t}.png"))
    sheet.save(os.path.join(OUT, "noivas.png"))
    print("ok:", sorted(os.listdir(OUT)))

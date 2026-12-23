"""Cenário, efeitos e sons do Ringue dos Maridos.

Rodar:  python3 tools/luta_itens.py          (ou só alguns:  python3 tools/luta_itens.py energia onda)
Gera em assets/:
  luta_cenario_<nome>.png  6 cenários de 320x180 (o jogo amplia 3x para 960x540; os pés ficam em y=157):
                           festa, praia, mercado, churrasco, cozinha e areia
  luta_cenarios_mini.png   as 6 miniaturas de 80x45 lado a lado, para a escolha do cenário
  luta_torcida.png         2 quadros de 320x56, convidados torcendo (base em y=150 na festa, praia e churrasco)
  luta_faisca.png   4 quadros de 32x32, faísca de golpe
  luta_defesa.png   4 quadros de 32x32, brilho azul de defesa
  luta_poeira.png   4 quadros de 32x16, poeira de queda e corrida
  luta_energia.png  4 quadros de 32x32, a bola de energia em volta do projétil (voando para a direita)
  luta_onda.png     4 quadros de 64x40, a onda do golpe de prancha (indo para a direita)
  luta_espuma.png   4 quadros de 16x16, bolha de espuma, do miolo ao estouro
  luta_martelo.png  16x16, o martelo
  luta_aura.png     4 quadros de 64x80, aura dourada do SUPER (atrás do lutador)
  sfx_soco, sfx_chute, sfx_defesa, sfx_whoosh, sfx_especial, sfx_ko, sfx_round (.mp3)
Precisa de Pillow e ffmpeg. Tudo é desenhado e sintetizado aqui, sem arquivos de terceiros.
"""
import math, os, random, struct, subprocess, tempfile, wave
from PIL import Image, ImageDraw
import make_assets as M  # contorno de pixel art (outline)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets")
CHAO = 157  # linha onde ficam os pés dos lutadores


def mistura(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


# ---------------------------------------------------------------- letras 3x5 (para a faixa)
LETRAS = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ ", [
    "010101111101101", "110101110101110", "011100100100011", "110101101101110", "111100110100111",
    "111100110100100", "011100101101011", "101101111101101", "111010010010111", "001001001101010",
    "101101110101101", "100100100100111", "101111111101101", "110101101101101", "010101101101010",
    "110101110100100", "010101101111011", "110101110101101", "011100010001110", "111010010010010",
    "101101101101111", "101101101101010", "101101111111101", "101101010101101", "101101010010010",
    "111001010100111", "000000000000000"]))
LETRAS = {k: [v[i:i + 3] for i in range(0, 15, 3)] for k, v in LETRAS.items()}


def escreve(d, x, y, texto, cor, escala=1):
    for ch in texto:
        for j, linha in enumerate(LETRAS[ch]):
            for i, c in enumerate(linha):
                if c == "1":
                    d.rectangle([x + i * escala, y + j * escala, x + (i + 1) * escala - 1, y + (j + 1) * escala - 1], fill=cor)
        x += 4 * escala
    return x


def largura(texto, escala=1):
    return len(texto) * 4 * escala - escala


# ---------------------------------------------------------------- cenário
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def pontilha(a, b, t, x, y):
    """Escolhe entre duas cores com pontilhado (dither) 4x4, como nos jogos de 16 bits."""
    return b if t * 16 > BAYER[y % 4][x % 4] + 0.5 else a


def degrade(cores, p, x, y):
    """p de 0 a 1 ao longo da lista de cores, com pontilhado entre vizinhas."""
    p = max(0.0, min(0.9999, p)) * (len(cores) - 1)
    i = int(p)
    return pontilha(cores[i], cores[i + 1], p - i, x, y)


def escurece(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3])


def camada(im, desenho):
    """Desenha numa camada transparente e cola por cima (para brilhos e luzes)."""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    desenho(ImageDraw.Draw(lay))
    return Image.alpha_composite(im, lay)


CEU = [(20, 18, 50), (34, 26, 72), (58, 36, 94), (92, 48, 108), (138, 64, 112), (178, 88, 110), (204, 118, 108)]
HORIZONTE = 98
PISO_TOPO = 146  # onde começa a pista (a torcida fica por cima, com os pés em y=150)
BORDA = 175      # beirada da frente do palco


def festa():
    W, H = 320, 180
    rnd = random.Random(11)
    im = Image.new("RGBA", (W, H))
    px = im.load()

    # céu do fim de tarde virando noite, em faixas pontilhadas
    for y in range(HORIZONTE):
        for x in range(W):
            px[x, y] = degrade(CEU, y / HORIZONTE, x, y) + (255,)
    for _ in range(55):  # estrelas, só no alto
        x, y = rnd.randrange(W), rnd.randrange(16, 52)
        px[x, y] = ((150, 150, 196) if rnd.random() < 0.7 else (230, 226, 250)) + (255,)
    d = ImageDraw.Draw(im)

    # sol se pondo no meio (entre os dois lutadores), com as listras de pôr do sol retrô
    for y in range(70, HORIZONTE):
        for x in range(160 - 24, 160 + 25):
            if (x - 160) ** 2 + (y - 96) ** 2 <= 24 * 24:
                if y > 82 and (y - 83) % 4 >= 4 - (y - 80) // 5:
                    continue
                t = (y - 70) / 28
                px[x, y] = pontilha((236, 176, 112), (224, 120, 100), t, x, y) + (255,)

    # morros e a cidade ao longe, com janelinhas acesas
    for x in range(W):
        h1 = 86 + 4 * math.sin(x / 23) + 3 * math.sin(x / 9 + 1)
        for y in range(int(h1), HORIZONTE + 2):
            px[x, y] = (70, 42, 86, 255)
    xb = 0
    while xb < W:
        bw, bh = rnd.randint(6, 12), rnd.randint(4, 14)
        if not 128 < xb < 186:  # não tampa o sol
            d.rectangle([xb, HORIZONTE - bh, xb + bw, HORIZONTE + 1], fill=(54, 34, 74))
            for wy in range(HORIZONTE - bh + 2, HORIZONTE, 3):
                for wx in range(xb + 1, xb + bw, 3):
                    if rnd.random() < 0.35:
                        d.point((wx, wy), fill=(236, 196, 120))
        xb += bw + rnd.randint(1, 4)

    # árvores do jardim, mais perto, com bordas pontilhadas
    for (cx, r) in [(52, 18), (78, 14), (244, 16), (270, 19), (14, 15), (304, 15)]:
        for y in range(HORIZONTE - r - 10, HORIZONTE + 8):
            for x in range(cx - r - 2, cx + r + 3):
                if 0 <= x < W:
                    dist = math.hypot(x - cx, (y - (HORIZONTE - 6)) * 1.15)
                    if dist < r - 1 or (dist < r + 1 and (x + y) % 2 == 0):
                        luz = 1.0 if (x - cx) + (y - HORIZONTE + 6) < -r * 0.6 else 0.0
                        px[x, y] = ((62, 56, 86) if luz else (42, 38, 66)) + (255,)

    # sebe com florzinhas atrás da torcida, e o fundo do salão até a pista
    for y in range(HORIZONTE + 2, PISO_TOPO):
        t = (y - HORIZONTE - 2) / (PISO_TOPO - HORIZONTE - 2)
        for x in range(W):
            px[x, y] = degrade([(52, 50, 72), (40, 40, 62), (34, 30, 52)], t, x, y) + (255,)
    for x in range(0, W, 3):  # topo recortado da sebe
        d.point((x, HORIZONTE + 1), fill=(52, 50, 72))
    for _ in range(90):
        x, y = rnd.randrange(W), rnd.randrange(HORIZONTE + 3, 118)
        d.point((x, y), fill=rnd.choice([(170, 120, 150), (190, 170, 120), (140, 150, 190)]))
    # mesas redondas com velinhas ao fundo (aparecem entre as pernas da torcida)
    for cx in range(20, W, 46):
        d.ellipse([cx - 14, 128, cx + 14, 136], fill=(120, 104, 130))
        d.rectangle([cx - 14, 132, cx + 14, 144], fill=(96, 82, 112))
        d.line([(cx - 14, 132), (cx + 14, 132)], fill=(140, 124, 150))
        d.point([(cx - 4, 129), (cx + 5, 130)], fill=(255, 220, 140))

    # bolo de casamento numa mesa alta à esquerda (acima da torcida)
    d.rectangle([40, 92, 76, 94], fill=(190, 172, 186))
    d.rectangle([42, 95, 74, 108], fill=(154, 136, 160))
    for (x0, x1, y0, y1) in [(46, 70, 80, 91), (50, 66, 71, 79), (54, 62, 64, 70)]:
        d.rectangle([x0, y0, x1, y1], fill=(222, 212, 214))
        d.line([(x0 + 1, y0 + 1), (x0 + 1, y1)], fill=(244, 238, 240))
        d.line([(x1, y0), (x1, y1)], fill=(184, 170, 184))
        for x in range(x0 + 1, x1, 3):  # babadinho rosa
            d.point((x, y0), fill=(220, 150, 170))
            d.point((x, y1 - 1), fill=(220, 150, 170))
    d.point([(56, 61), (56, 62), (56, 63), (60, 61), (60, 62), (60, 63)], fill=(40, 34, 50))  # noivinhos
    d.point([(56, 60), (60, 60)], fill=(220, 186, 150))
    d.point([(59, 62), (61, 63)], fill=(246, 246, 250))

    # cabine do DJ à direita, com caixas de som e luzinhas
    d.rectangle([236, 82, 284, 108], fill=(52, 44, 70))
    d.rectangle([236, 82, 284, 84], fill=(96, 82, 120))
    for i, x in enumerate(range(240, 282, 4)):
        d.point((x, 88), fill=[(236, 110, 150), (120, 200, 220), (236, 200, 110)][i % 3])
    d.rectangle([250, 77, 270, 81], fill=(70, 64, 90))  # pickups
    d.ellipse([252, 78, 258, 81], fill=(30, 26, 40))
    d.ellipse([262, 78, 268, 81], fill=(30, 26, 40))
    for sx in (224, 286):
        d.rectangle([sx, 70, sx + 10, 108], fill=(40, 34, 56))
        d.line([(sx, 70), (sx + 10, 70)], fill=(80, 70, 100))
        for cy, r in ((78, 3), (93, 4)):
            d.ellipse([sx + 5 - r, cy - r, sx + 5 + r, cy + r], fill=(24, 20, 34), outline=(90, 80, 110))

    # tenda listrada: o teto e os babados de cima
    LISTRA = [(226, 210, 206), (196, 116, 136)]
    for y in range(0, 23):
        for x in range(W):
            seg = x // 20
            borda = 15 + int(6 * math.sqrt(max(0.0, 1 - ((x % 20 - 9.5) / 10) ** 2)))
            if y > borda:
                continue
            c = LISTRA[seg % 2]
            sombra = 0.82 + 0.18 * math.sin(math.pi * (x % 20) / 20)  # dobra do tecido
            if y >= borda - 1:
                c = (120, 60, 84)
                sombra = 1
            px[x, y] = escurece(c, sombra) + (255,)
    for x in range(W):  # franja dourada
        if x % 2 == 0:
            yb = 15 + int(6 * math.sqrt(max(0.0, 1 - ((x % 20 - 9.5) / 10) ** 2)))
            px[x, yb + 1] = (214, 176, 96, 255)

    # cortinas presas nos lados e os mastros da tenda
    for lado in (0, 1):
        for y in range(20, PISO_TOPO + 4):
            # a cortina afina até o laço (y=96) e se abre de novo até o chão
            if y < 96:
                larg = 30 - (y - 20) * 22 / 76
            else:
                larg = 8 + (y - 96) * 12 / 54
            for i in range(int(larg)):
                x = i if lado == 0 else W - 1 - i
                dobra = 0.75 + 0.25 * math.sin(i * 1.3 + y * 0.02)
                base = LISTRA[0] if (i // 6) % 2 == 0 else (210, 190, 196)
                px[x, y] = escurece(base, dobra * (0.95 if lado else 0.9)) + (255,)
            xe = int(larg) if lado == 0 else W - 1 - int(larg)
            px[min(W - 1, xe), y] = (120, 92, 118, 255)
        lx = 6 if lado == 0 else W - 14
        d.ellipse([lx, 93, lx + 8, 99], fill=(190, 70, 96))  # laço
        d.point([(lx + 3, 95), (lx + 4, 95)], fill=(236, 140, 160))
    for mx in (32, 285):
        d.rectangle([mx, 20, mx + 3, PISO_TOPO + 2], fill=(204, 196, 204))
        d.line([(mx, 20), (mx, PISO_TOPO + 2)], fill=(236, 232, 240))
        d.line([(mx + 3, 20), (mx + 3, PISO_TOPO + 2)], fill=(150, 140, 160))
        d.ellipse([mx - 1, 18, mx + 4, 22], fill=(214, 176, 96))

    # balões presos nos mastros
    for (bx, by, c) in [(42, 44, (206, 92, 116)), (48, 36, (226, 196, 120)), (54, 46, (226, 232, 240)),
                        (46, 54, (140, 156, 214)), (276, 44, (206, 92, 116)), (270, 36, (226, 232, 240)),
                        (264, 46, (226, 196, 120)), (272, 54, (140, 170, 150))]:
        mx = 35 if bx < 160 else 285
        d.line([(bx, by + 6), (mx, 62)], fill=(150, 140, 160))
        d.ellipse([bx - 5, by - 6, bx + 5, by + 6], fill=escurece(c, 0.85))
        d.ellipse([bx - 4, by - 6, bx + 3, by + 3], fill=c)
        d.point([(bx - 2, by - 3), (bx - 2, by - 2), (bx - 1, by - 4)], fill=(255, 255, 255))
        d.point((bx, by + 7), fill=escurece(c, 0.7))

    # bola espelhada pendurada (lado direito, acima da cabeça do lutador)
    d.line([(214, 21), (214, 34)], fill=(150, 140, 160))
    for y in range(34, 46):
        for x in range(208, 221):
            if (x - 214) ** 2 + (y - 40) ** 2 <= 36:
                quad = (x // 2 + y // 2) % 3
                px[x, y] = [(200, 204, 220), (150, 154, 180), (236, 236, 250)][quad] + (255,)
    d.point([(211, 37), (212, 37)], fill=(255, 255, 255))

    # varais de lâmpadas, com um brilhinho em volta de cada uma
    cores = [(255, 214, 110), (255, 150, 120), (160, 226, 170), (150, 196, 255), (246, 160, 226)]
    lampadas = []
    for (xa, xb2, ya, flecha, passo, fase) in [(35, 285, 24, 30, 11, 0), (35, 160, 22, 14, 10, 2), (160, 285, 22, 14, 10, 4)]:
        for x in range(xa, xb2 + 1):
            t = (x - xa) / (xb2 - xa)
            y = round(ya + flecha * 4 * t * (1 - t))
            d.point((x, y), fill=(44, 32, 52))
        for i, x in enumerate(range(xa + 5, xb2 - 3, passo)):
            t = (x - xa) / (xb2 - xa)
            lampadas.append((x, round(ya + flecha * 4 * t * (1 - t)) + 1, cores[(i + fase) % len(cores)]))

    def brilho(dl):
        for (x, y, c) in lampadas:
            dl.ellipse([x - 3, y - 2, x + 3, y + 4], fill=c + (40,))
            dl.ellipse([x - 2, y - 1, x + 2, y + 3], fill=c + (60,))
    im = camada(im, brilho)
    d = ImageDraw.Draw(im)
    for (x, y, c) in lampadas:
        d.point((x, y), fill=(70, 60, 70))
        d.rectangle([x, y + 1, x + 1, y + 2], fill=c)
        d.point((x, y + 1), fill=(255, 252, 230))

    # faixa "RINGUE DOS MARIDOS"
    txt = "RINGUE DOS MARIDOS"
    tw = largura(txt)
    bx0, bx1, by0, by1 = (W - tw) // 2 - 9, (W + tw) // 2 + 8, 27, 37
    d.line([(bx0 + 2, by0), (bx0 - 10, 21)], fill=(44, 32, 52))
    d.line([(bx1 - 2, by0), (bx1 + 10, 21)], fill=(44, 32, 52))
    d.polygon([(bx0 - 4, by0), (bx0, by0), (bx0, by1), (bx0 - 4, by1), (bx0 - 1, (by0 + by1) // 2)], fill=(120, 48, 70))
    d.polygon([(bx1 + 4, by0), (bx1, by0), (bx1, by1), (bx1 + 4, by1), (bx1 + 1, (by0 + by1) // 2)], fill=(120, 48, 70))
    d.rectangle([bx0, by0, bx1, by1], fill=(160, 62, 88))
    d.line([(bx0, by0), (bx1, by0)], fill=(198, 98, 116))
    d.line([(bx0, by1), (bx1, by1)], fill=(110, 40, 62))
    escreve(d, (W - tw) // 2 + 1, by0 + 4, txt, (90, 30, 50))  # sombra das letras
    escreve(d, (W - tw) // 2, by0 + 3, txt, (246, 222, 166))
    for hx in (bx0 + 2, bx1 - 4):
        d.point([(hx, by0 + 4), (hx + 2, by0 + 4), (hx, by0 + 5), (hx + 1, by0 + 5), (hx + 2, by0 + 5), (hx + 1, by0 + 6)], fill=(255, 206, 214))

    # pista de dança em perspectiva: ladrilhos, alguns acesos
    acesas = {(r, c) for r in range(-2, 10) for c in range(-12, 12) if (r * 7 + c * 3) % 5 == 0}
    LUZ = [(196, 120, 150), (120, 168, 176), (200, 170, 110)]

    def ladrilho(r, c, fr, fc):
        if (r, c) in acesas:
            return LUZ[(r + c) % 3]
        return (124, 88, 116) if (r + c) % 2 == 0 else (98, 68, 98)
    piso(im, PISO_TOPO, BORDA, ladrilho, (60, 40, 64))
    sombra_fundo(im, PISO_TOPO, (40, 28, 48))
    beirada(im, BORDA, (214, 176, 120), (108, 70, 54), (150, 104, 72))
    d = ImageDraw.Draw(im)

    # holofotes: dois fachos suaves e duas manchas de luz onde ficam os lutadores
    def fachos(dl):
        for (x0, x1) in ((40, 100), (280, 220)):
            dl.polygon([(x0 - 3, 22), (x0 + 3, 22), (x1 + 30, CHAO), (x1 - 30, CHAO)], fill=(255, 230, 190, 14))
        for cx in (100, 220):
            dl.ellipse([cx - 38, CHAO - 5, cx + 38, CHAO + 7], fill=(255, 226, 190, 30))
            dl.ellipse([cx - 26, CHAO - 3, cx + 26, CHAO + 5], fill=(255, 226, 190, 24))
    im = camada(im, fachos)
    salva(im, "festa")
    return im


# ---------------------------------------------------------------- torcida
PELES = [(236, 196, 160), (210, 160, 120), (170, 116, 80), (120, 80, 56), (246, 210, 180)]
CABELOS = [(40, 30, 30), (90, 56, 36), (200, 160, 70), (150, 70, 40), (210, 206, 210), (30, 26, 40)]
ROUPAS = [(196, 70, 96), (70, 110, 190), (230, 190, 90), (90, 160, 120), (150, 90, 180), (230, 230, 236),
          (220, 120, 70), (50, 50, 70), (110, 190, 200)]
CONTORNO = (30, 22, 42, 255)


def convidado(d, x, base, alt, p, quadro):
    """Uma pessoa da festa de frente. p é um dicionário com as escolhas dela; quadro 0 ou 1."""
    pele, cab, roupa = p["pele"], p["cabelo"], p["roupa"]
    pulo = 1 if (quadro + p["fase"]) % 2 and p["pose"] in ("pula", "dois") else 0
    topo = base - alt - pulo
    cx = x
    cab_y = topo
    corpo_y = topo + 9
    # pernas e corpo
    if p["vestido"]:
        d.polygon([(cx - 4, corpo_y + 1), (cx + 4, corpo_y + 1), (cx + 6, base), (cx - 6, base)], fill=roupa)
        d.line([(cx - 4, corpo_y + 5), (cx + 4, corpo_y + 5)], fill=escurece(roupa, 0.8))
    else:
        d.rectangle([cx - 4, corpo_y + 1, cx + 4, corpo_y + alt // 2], fill=roupa)
        d.rectangle([cx - 4, corpo_y + alt // 2 + 1, cx + 4, base], fill=p["calca"])
        d.line([(cx, corpo_y + alt // 2 + 3), (cx, base)], fill=escurece(p["calca"], 0.7))
        if p["terno"]:  # camisa e gravata-borboleta
            d.polygon([(cx - 1, corpo_y + 1), (cx + 1, corpo_y + 1), (cx, corpo_y + 5)], fill=(240, 240, 244))
            d.point([(cx - 1, corpo_y + 1), (cx + 1, corpo_y + 1)], fill=(200, 50, 70))
    d.line([(cx + 4, corpo_y + 1), (cx + 4, corpo_y + alt // 2)], fill=escurece(roupa, 0.8))
    # braços conforme a pose
    om = (cx - 5, corpo_y + 2), (cx + 5, corpo_y + 2)
    pose = p["pose"]
    if pose == "dois" or (pose == "pula"):
        alto = quadro == 0 or pose == "pula"
        maos = [(cx - 8, topo - (3 if alto else -2)), (cx + 8, topo - (3 if alto else -2))]
    elif pose == "acena":
        maos = [(cx - 6, corpo_y + 9), (cx + 7 + (2 if quadro else -1), topo - 3)]
    elif pose == "palmas":
        maos = [(cx - (1 if quadro else 4), corpo_y + 4), (cx + (1 if quadro else 4), corpo_y + 4)]
    else:  # "taça" ou "celular": braço erguido segurando algo
        maos = [(cx - 6, corpo_y + 9), (cx + 6, topo + (0 if quadro else 2))]
    for o, m in zip(om, maos):
        d.line([o, m], fill=roupa if p["manga"] else pele, width=2)
        d.rectangle([m[0] - 1, m[1] - 1, m[0], m[1]], fill=pele)
    if pose == "taça":
        mx, my = maos[1]
        d.polygon([(mx - 2, my - 5), (mx + 2, my - 5), (mx, my - 2)], fill=(240, 220, 150))
        d.line([(mx, my - 2), (mx, my - 1)], fill=(220, 230, 240))
    if pose == "celular":
        mx, my = maos[1]
        d.rectangle([mx - 1, my - 5, mx + 1, my - 1], fill=(40, 40, 50))
        if quadro == 0:
            d.point((mx, my - 4), fill=(255, 255, 230))  # flash
    # cabeça, cabelo e enfeites
    d.rectangle([cx - 1, corpo_y - 1, cx + 1, corpo_y + 1], fill=pele)
    d.ellipse([cx - 4, cab_y + 1, cx + 4, cab_y + 9], fill=pele)
    if p["cabelo_longo"]:
        d.rectangle([cx - 5, cab_y + 2, cx - 4, cab_y + 11], fill=cab)
        d.rectangle([cx + 4, cab_y + 2, cx + 5, cab_y + 11], fill=cab)
    d.chord([cx - 5, cab_y, cx + 5, cab_y + 8], 180, 360, fill=cab)
    olho = cab_y + 5
    d.point([(cx - 2, olho), (cx + 2, olho)], fill=(30, 24, 36))
    if pose in ("dois", "pula", "acena"):
        d.line([(cx - 1, olho + 2), (cx + 1, olho + 2)], fill=(150, 50, 60))  # boca aberta, gritando
    if p["chapeu"]:
        d.polygon([(cx - 3, cab_y + 1), (cx + 3, cab_y + 1), (cx, cab_y - 6)], fill=p["chapeu"])
        d.point((cx, cab_y - 7), fill=(250, 230, 150))
    if p["oculos"]:
        d.line([(cx - 3, olho), (cx + 3, olho)], fill=(30, 24, 36))
    if p["flor"]:
        d.point([(cx + 4, cab_y + 2), (cx + 5, cab_y + 3), (cx + 3, cab_y + 3)], fill=(250, 200, 210))


def sorteia_pessoa(rnd):
    vestido = rnd.random() < 0.45
    return {
        "pele": rnd.choice(PELES), "cabelo": rnd.choice(CABELOS), "roupa": rnd.choice(ROUPAS),
        "calca": rnd.choice([(50, 50, 70), (70, 80, 110), (120, 100, 80), (40, 40, 50)]),
        "vestido": vestido, "terno": not vestido and rnd.random() < 0.5,
        "cabelo_longo": vestido and rnd.random() < 0.7, "manga": rnd.random() < 0.5,
        "chapeu": rnd.choice([(230, 110, 140), (110, 180, 220), (240, 200, 90)]) if rnd.random() < 0.25 else None,
        "oculos": rnd.random() < 0.2, "flor": vestido and rnd.random() < 0.4,
        "pose": rnd.choice(["dois", "dois", "pula", "acena", "palmas", "palmas", "taça", "celular"]),
        "fase": rnd.randint(0, 1),
    }


def torcida():
    W, H = 320, 56
    rnd = random.Random(42)
    fileiras = []
    for (alt, passo, y0, luz) in [(34, 13, H - 8, 0.5), (40, 15, H, 0.68)]:
        gente = []
        x = rnd.randint(4, 9)
        while x < W - 3:
            gente.append((x + rnd.randint(-1, 1), alt + rnd.randint(-3, 3), sorteia_pessoa(rnd)))
            x += passo + rnd.randint(-2, 3)
        fileiras.append((gente, y0, luz))
    frames = []
    for q in (0, 1):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for (gente, y0, luz) in fileiras:
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            for (x, alt, p) in gente:
                convidado(d, x, y0, alt, p, q)
            lay = M.outline(lay, CONTORNO)
            # a torcida fica na penumbra, um pouco arroxeada, para os lutadores se destacarem
            pxl = lay.load()
            for yy in range(H):
                f = luz * (0.85 + 0.15 * (1 - yy / H))
                for xx in range(W):
                    r, g, b, a = pxl[xx, yy]
                    if a:
                        pxl[xx, yy] = (int(r * f + 40 * (1 - f) * 0.6), int(g * f + 24 * (1 - f) * 0.6), int(b * f + 60 * (1 - f) * 0.6), a)
            im = Image.alpha_composite(im, lay)
        frames.append(im)
    tira(frames, W, H).save(os.path.join(OUT, "luta_torcida.png"), optimize=True)


# ---------------------------------------------------------------- peças comuns dos cenários
def piso(im, topo, fim, ladrilho, rejunte, fuga=96, k_linha=520, k_col=2.0, colunas=True):
    """Chão em perspectiva. ladrilho(r, c, fr, fc) dá a cor de cada ladrilho (linha r, coluna c);
    fica mais escuro no fundo e nos lados, com rejunte e um reflexo no canto."""
    px = im.load()
    W = im.size[0]
    for y in range(topo, fim):
        prof = y - fuga
        linha = k_linha / prof
        r = int(linha)
        fr = linha - r
        for x in range(W):
            col = (x - 160) / prof * k_col
            c = math.floor(col)
            fc = col - c
            base = ladrilho(r, c, fr, fc)
            if fr > 1 - 0.09 * (60 / prof) or (colunas and fc < 0.05):
                base = rejunte
            elif fr > 0.80 or (colunas and fc > 0.9):
                base = escurece(base, 0.86)
            elif fr < 0.18 and fc < 0.5:
                base = escurece(base, 1.12)
            f = (0.72 + 0.28 * (y - topo) / max(1, fim - topo)) * (1 - 0.35 * (abs(x - 160) / 160) ** 2)
            px[x, y] = pontilha(escurece(base, f), escurece(base, f * 0.92), 0.5, x, y) + (255,)


def sombra_fundo(im, topo, cor):
    px = im.load()
    for y in range(topo, topo + 3):
        for x in range(im.size[0]):
            if (x + y) % (y - topo + 2) == 0:
                px[x, y] = cor + (255,)


def beirada(im, y0, claro, face, meio):
    d = ImageDraw.Draw(im)
    W, H = im.size
    d.rectangle([0, y0, W, y0], fill=claro)
    d.rectangle([0, y0 + 1, W, H], fill=face)
    d.line([(0, y0 + 1), (W, y0 + 1)], fill=meio)
    d.line([(0, H - 1), (W, H - 1)], fill=escurece(face, 0.65))
    for x in range(8, W, 20):
        d.point((x, y0 + 3), fill=claro)


def ceu(im, cores, ate, estrelas=0, seed=1):
    px = im.load()
    rnd = random.Random(seed)
    for y in range(ate):
        for x in range(im.size[0]):
            px[x, y] = degrade(cores, y / ate, x, y) + (255,)
    for _ in range(estrelas):
        x, y = rnd.randrange(im.size[0]), rnd.randrange(16, ate // 2)
        px[x, y] = ((150, 150, 196) if rnd.random() < 0.7 else (230, 226, 250)) + (255,)


def nuvem(d, x, y, larg, cor, sombra):
    for i in range(0, larg, 6):
        r = 5 + (i * 7) % 4
        d.ellipse([x + i - r, y - r, x + i + r, y + r // 2 + 2], fill=sombra)
    for i in range(0, larg, 6):
        r = 4 + (i * 7) % 4
        d.ellipse([x + i - r, y - r - 1, x + i + r, y + r // 2], fill=cor)


def luzes(im, fachos):
    """fachos: lista de (x_topo, x_chao, cor RGBA) para fachos de luz suaves, e manchas onde ficam os lutadores."""
    def f(dl):
        for (x0, x1, cor) in fachos:
            dl.polygon([(x0 - 3, 18), (x0 + 3, 18), (x1 + 30, CHAO), (x1 - 30, CHAO)], fill=cor)
        for cx in (100, 220):
            dl.ellipse([cx - 38, CHAO - 5, cx + 38, CHAO + 7], fill=(255, 226, 190, 26))
            dl.ellipse([cx - 26, CHAO - 3, cx + 26, CHAO + 5], fill=(255, 226, 190, 20))
    return camada(im, f)


def pessoa(im, x, base, alt, p, quadro=0, luz=0.85):
    """Uma pessoa desenhada direto no cenário (a mesma da torcida)."""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    convidado(ImageDraw.Draw(lay), x, base, alt, p, quadro)
    lay = M.outline(lay, CONTORNO)
    pxl = lay.load()
    for yy in range(max(0, base - alt - 10), min(im.size[1], base + 1)):
        for xx in range(max(0, x - 12), min(im.size[0], x + 13)):
            r, g, b, a = pxl[xx, yy]
            if a:
                pxl[xx, yy] = (int(r * luz), int(g * luz), int(b * luz), a)
    return Image.alpha_composite(im, lay)


def salva(im, nome):
    """Guarda com paleta indexada (arquivo pequeno para embutir no jogo da festa)."""
    rgb = im.convert("RGB")
    p = rgb.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    p.save(os.path.join(OUT, f"luta_cenario_{nome}.png"), optimize=True)
    CENARIOS[nome] = rgb


CENARIOS = {}


# ---------------------------------------------------------------- praia do kitesurf, no pôr do sol
def praia():
    W, H = 320, 180
    rnd = random.Random(21)
    im = Image.new("RGBA", (W, H))
    ceu(im, [(64, 52, 110), (120, 70, 128), (186, 96, 120), (226, 132, 110), (240, 176, 120)], 92)
    d = ImageDraw.Draw(im)
    px = im.load()
    nuvem(d, 30, 40, 40, (236, 160, 150), (190, 110, 130))
    nuvem(d, 230, 30, 52, (236, 160, 150), (190, 110, 130))
    nuvem(d, 120, 58, 28, (246, 186, 150), (206, 130, 130))
    # sol baixo no meio
    for y in range(66, 92):
        for x in range(140, 181):
            if (x - 160) ** 2 + (y - 90) ** 2 <= 20 * 20:
                px[x, y] = pontilha((250, 222, 150), (246, 170, 110), (y - 66) / 26, x, y) + (255,)
    # ilha ao longe
    d.polygon([(220, 92), (240, 84), (256, 82), (276, 88), (290, 92)], fill=(120, 70, 110))
    # mar com faixas de onda e o reflexo do sol
    MAR = [(150, 90, 130), (90, 90, 140), (60, 80, 130), (44, 66, 112)]
    for y in range(92, 126):
        for x in range(W):
            c = degrade(MAR, (y - 92) / 34, x, y)
            if abs(x - 160) < 22 - (y - 92) * 0.3 and (x * 3 + y * 5) % 7 < 2:
                c = (250, 200, 140)
            elif (x + (y * 13) % 17) % 23 == 0:
                c = escurece(c, 1.3)
            px[x, y] = c + (255,)
    # pipas de kitesurf no céu, com as linhas descendo até o mar
    for (kx, ky, cor, kw) in [(70, 34, (230, 90, 110), 22), (196, 48, (90, 200, 200), 16), (272, 62, (246, 210, 90), 12)]:
        d.line([(kx - kw // 2 + 1, ky + 2), (kx + 6, 112)], fill=(80, 60, 90))
        d.line([(kx + kw // 2 - 1, ky + 2), (kx + 6, 112)], fill=(80, 60, 90))
        d.chord([kx - kw // 2, ky - 6, kx + kw // 2, ky + 10], 180, 360, fill=escurece(cor, 0.75))
        d.chord([kx - kw // 2 + 1, ky - 6, kx + kw // 2 - 1, ky + 6], 180, 360, fill=cor)
        d.chord([kx - kw // 2 + 4, ky - 2, kx + kw // 2 - 4, ky + 10], 180, 360, fill=escurece(cor, 0.75))
        d.point([(kx + 6, 112), (kx + 6, 113)], fill=(40, 30, 50))  # o kitesurfista lá longe
    # areia até a pista (a torcida fica aqui)
    for y in range(126, 146):
        for x in range(W):
            px[x, y] = degrade([(214, 160, 120), (196, 140, 108), (176, 120, 96)], (y - 126) / 20, x, y) + (255,)
    for x in range(W):  # espuma na beira
        if (x // 3) % 3:
            px[x, 126] = (240, 220, 210, 255)
    # quiosque à direita
    d.rectangle([236, 96, 296, 126], fill=(150, 96, 70))
    d.rectangle([236, 96, 296, 99], fill=(110, 70, 54))
    d.polygon([(228, 96), (304, 96), (288, 78), (244, 78)], fill=(206, 170, 100))
    for x in range(232, 302, 4):
        d.line([(x, 96), (x + 1, 99)], fill=(170, 136, 80))
    d.rectangle([248, 104, 284, 114], fill=(70, 44, 50))
    for i, x in enumerate(range(250, 284, 6)):
        d.rectangle([x, 106, x + 2, 112], fill=[(230, 120, 90), (240, 220, 120), (120, 200, 160)][i % 3])
    escreve(d, 252, 84, "KITE", (110, 64, 50))
    # palmeiras nos cantos
    for (bx, topo_y, lado) in [(16, 30, 1), (304, 36, -1), (44, 58, 1)]:
        for i in range(0, 146 - topo_y, 2):
            x = bx + int(lado * 6 * math.sin(i / 40))
            y = 146 - i
            d.rectangle([x - 2, y - 1, x + 2, y], fill=(120, 80, 60) if (i // 2) % 2 else (96, 62, 50))
        tx = bx + int(lado * 6 * math.sin((146 - topo_y) / 40))
        for (ax, ay) in [(-18, 6), (18, 6), (-14, -4), (14, -4), (-4, -10), (8, 12), (-10, 12)]:
            pts = [(tx + ax * t + ax * 0.0, topo_y + ay * t + 6 * t * t) for t in [i / 6 for i in range(7)]]
            d.line(pts, fill=(54, 100, 80), width=3)
            d.line(pts, fill=(80, 140, 96), width=1)
        d.ellipse([tx - 3, topo_y - 1, tx + 3, topo_y + 4], fill=(110, 76, 50))
    # deque de madeira em perspectiva (tábuas indo para o fundo)
    def tabua(r, c, fr, fc):
        tom_ = [(170, 116, 84), (156, 104, 76), (182, 126, 90)][(c * 7 + r // 3) % 3]
        if (r + c * 2) % 4 == 0 and fr > 0.88:
            return (110, 70, 54)  # emenda da tábua
        return tom_
    piso(im, 146, BORDA, tabua, (100, 64, 50), k_col=3.0, k_linha=300)
    sombra_fundo(im, 146, (120, 80, 70))
    beirada(im, BORDA, (226, 190, 140), (190, 140, 104), (206, 160, 118))
    d = ImageDraw.Draw(im)
    for x in range(0, W, 7):  # areia na beirada
        d.point((x + rnd.randint(0, 3), 178), fill=(230, 196, 150))
    # boia e prancha encostadas no deque, nos cantos
    d.ellipse([4, 156, 20, 172], fill=(246, 120, 50))
    d.ellipse([8, 160, 16, 168], fill=(0, 0, 0, 0))
    d.ellipse([8, 160, 16, 168], fill=escurece((176, 120, 90), 0.9))
    d.rectangle([4, 163, 20, 165], fill=(250, 250, 250))
    im = luzes(im, [(60, 100, (255, 210, 170, 12)), (260, 220, (255, 210, 170, 12))])
    salva(im, "praia")


# ---------------------------------------------------------------- supermercado
def mercado():
    W, H = 320, 180
    rnd = random.Random(31)
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    px = im.load()
    # teto de placas com lâmpadas compridas
    for y in range(0, 26):
        for x in range(W):
            c = (176, 180, 186) if (x % 32 and y % 9) else (140, 144, 154)
            px[x, y] = c + (255,)
    for x0 in range(10, W, 64):
        d.rectangle([x0, 19, x0 + 40, 22], fill=(246, 250, 250))
        d.line([(x0, 23), (x0 + 40, 23)], fill=(200, 210, 214))
    # parede do fundo
    for y in range(26, 146):
        for x in range(W):
            px[x, y] = degrade([(186, 206, 190), (168, 190, 176), (140, 162, 150)], (y - 26) / 120, x, y) + (255,)
    d.rectangle([0, 26, W, 30], fill=(196, 84, 70))  # faixa vermelha do mercado
    # placas dos corredores
    for (cx, txt, cor) in [(84, "HORTIFRUTI", (90, 150, 90)), (160, "PADARIA", (200, 140, 70)), (240, "LIMPEZA", (80, 130, 190))]:
        tw = largura(txt)
        d.line([(cx - tw // 2, 23), (cx - tw // 2, 33)], fill=(90, 90, 100))
        d.line([(cx + tw // 2, 23), (cx + tw // 2, 33)], fill=(90, 90, 100))
        d.rectangle([cx - tw // 2 - 4, 33, cx + tw // 2 + 4, 42], fill=cor)
        d.rectangle([cx - tw // 2 - 4, 42, cx + tw // 2 + 4, 42], fill=escurece(cor, 0.7))
        escreve(d, cx - tw // 2, 35, txt, (250, 250, 240))
    # gôndolas com produtos coloridos (um pouco apagados, para os lutadores aparecerem)
    PROD = [(200, 90, 80), (90, 140, 200), (220, 190, 90), (110, 170, 110), (210, 140, 170), (236, 236, 230),
            (170, 110, 80), (120, 100, 170), (240, 150, 70)]
    for (g0, g1) in [(64, 136), (140, 180), (184, 256), (260, 318)]:
        d.rectangle([g0, 48, g1, 146], fill=(120, 126, 134))
        d.rectangle([g0 + 2, 50, g1 - 2, 146], fill=(84, 90, 100))
        for prat in range(5):
            yb = 66 + prat * 18
            x = g0 + 3
            while x < g1 - 4:
                lw = rnd.randint(3, 6)
                lh = rnd.randint(7, 14)
                cor = mistura(rnd.choice(PROD), (130, 140, 140), 0.45)
                for k in range(rnd.randint(1, 3)):
                    if x + lw >= g1 - 2:
                        break
                    d.rectangle([x, yb - lh, x + lw - 1, yb - 1], fill=cor)
                    d.line([(x, yb - lh), (x, yb - 1)], fill=escurece(cor, 1.15))
                    d.line([(x + 1, yb - lh + 3), (x + lw - 2, yb - lh + 3)], fill=escurece(cor, 0.75))
                    x += lw
                x += 1
            d.rectangle([g0 + 2, yb, g1 - 2, yb + 2], fill=(200, 204, 210))
            for xx in range(g0 + 6, g1 - 4, 11):
                d.point((xx, yb + 1), fill=(236, 200, 60))  # etiqueta de preço
    # caixa (checkout) na esquerda, com a moça do caixa
    d.rectangle([0, 48, 58, 146], fill=(160, 176, 166))
    d.rectangle([4, 52, 54, 94], fill=(196, 210, 214))  # vidro da porta
    d.line([(29, 52), (29, 94)], fill=(150, 160, 170))
    d.line([(8, 56), (16, 90)], fill=(236, 240, 244))
    escreve(d, 14, 98, "CAIXA", (60, 80, 70))
    d.rectangle([40, 96, 46, 104], fill=(220, 70, 60))
    escreve(d, 42, 98, "I", (250, 250, 240))
    caixa = {"pele": (210, 160, 120), "cabelo": (90, 56, 36), "roupa": (196, 70, 80), "calca": (50, 50, 70),
             "vestido": False, "terno": False, "cabelo_longo": True, "manga": True, "chapeu": None,
             "oculos": False, "flor": False, "pose": "acena", "fase": 0}
    im = pessoa(im, 22, 140, 30, caixa, luz=0.9)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 122, 60, 146], fill=(90, 96, 110))
    d.rectangle([0, 122, 60, 125], fill=(40, 40, 46))  # esteira
    d.rectangle([34, 112, 46, 121], fill=(60, 64, 76))  # registradora
    d.rectangle([36, 113, 44, 116], fill=(120, 220, 160))
    for (x, c) in [(4, (220, 190, 90)), (10, (200, 90, 80)), (17, (110, 170, 110))]:
        d.rectangle([x, 116, x + 4, 121], fill=c)
    # caixotes de frutas entre os lutadores
    for (x0, cor) in [(140, (220, 70, 60)), (160, (240, 170, 60)), (150, (120, 180, 80))]:
        y0 = 126 if x0 != 150 else 114
        d.rectangle([x0, y0, x0 + 18, y0 + 12], fill=(170, 120, 80))
        d.line([(x0, y0 + 6), (x0 + 18, y0 + 6)], fill=(130, 90, 60))
        for i in range(5):
            d.ellipse([x0 + 1 + i * 3, y0 - 3, x0 + 4 + i * 3, y0], fill=cor)
    # carrinho de compras à direita
    cx = 284
    d.polygon([(cx, 120), (cx + 30, 120), (cx + 26, 138), (cx + 4, 138)], outline=(170, 176, 186))
    for xx in range(cx + 3, cx + 28, 4):
        d.line([(xx, 121), (xx + 1, 137)], fill=(150, 156, 166))
    d.line([(cx + 30, 120), (cx + 34, 114)], fill=(196, 70, 60), width=2)
    d.rectangle([cx + 6, 113, cx + 12, 120], fill=(230, 190, 90))  # pacote
    d.rectangle([cx + 14, 110, cx + 18, 120], fill=(90, 140, 200))  # garrafa
    for xx in (cx + 6, cx + 24):
        d.ellipse([xx - 2, 142, xx + 2, 146], fill=(50, 50, 56))
    d.line([(cx + 4, 139), (cx + 26, 139)], fill=(170, 176, 186))
    # piso de lajotas brilhantes, com o reflexo das lâmpadas
    def lajota(r, c, fr, fc):
        base = (214, 214, 206) if (r + c) % 2 == 0 else (176, 186, 192)
        return base
    piso(im, 146, H, lajota, (140, 146, 150), k_linha=420, k_col=1.6)
    sombra_fundo(im, 146, (90, 96, 104))
    px = im.load()
    for y in range(148, H):  # reflexos verticais das lâmpadas
        for x0 in range(30, W, 64):
            for x in range(x0 - 3, x0 + 4):
                if (x + y) % 3 == 0:
                    r, g, b, a = px[x, y]
                    px[x, y] = (min(255, r + 18), min(255, g + 18), min(255, b + 18), a)
    im = luzes(im, [])
    salva(im, "mercado")


# ---------------------------------------------------------------- churrasco no quintal, à tarde
def churrasco():
    W, H = 320, 180
    rnd = random.Random(41)
    im = Image.new("RGBA", (W, H))
    ceu(im, [(96, 140, 206), (130, 170, 216), (170, 198, 220), (214, 214, 200)], 96)
    d = ImageDraw.Draw(im)
    px = im.load()
    nuvem(d, 70, 44, 46, (244, 244, 246), (200, 210, 226))
    nuvem(d, 196, 56, 34, (244, 244, 246), (200, 210, 226))
    nuvem(d, 260, 30, 30, (244, 244, 246), (200, 210, 226))
    # copas de árvores e o telhado da casa do vizinho
    d.polygon([(90, 80), (130, 58), (170, 80)], fill=(170, 90, 74))
    d.rectangle([98, 80, 162, 96], fill=(226, 206, 170))
    d.rectangle([118, 84, 128, 92], fill=(120, 160, 190))
    d.rectangle([140, 84, 150, 92], fill=(120, 160, 190))
    for (cx, cy, r) in [(30, 74, 22), (70, 82, 16), (196, 80, 18), (238, 72, 22), (290, 78, 20)]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(70, 120, 76))
        d.ellipse([cx - r + 3, cy - r + 1, cx + r - 6, cy + r - 8], fill=(96, 150, 90))
        for _ in range(12):
            x, y = cx + rnd.randint(-r + 4, r - 4), cy + rnd.randint(-r + 4, r - 4)
            d.point((x, y), fill=(130, 176, 110))
    # muro de tábuas
    for x in range(0, W, 8):
        d.polygon([(x, 92), (x + 3, 88), (x + 7, 92), (x + 7, 146), (x, 146)], fill=(166, 120, 84))
        d.line([(x, 92), (x, 146)], fill=(130, 90, 64))
        d.line([(x + 1, 92), (x + 1, 146)], fill=(190, 144, 104))
    d.rectangle([0, 104, W, 106], fill=(130, 90, 64))
    d.rectangle([0, 128, W, 130], fill=(130, 90, 64))
    # varal de bandeirinhas
    cores = [(220, 80, 80), (240, 200, 80), (80, 150, 210), (110, 180, 100), (230, 130, 190)]
    for (xa, xb2, ya, flecha, fase) in [(0, 160, 22, 14, 0), (160, W, 22, 14, 2), (0, W, 30, 22, 1)]:
        for x in range(xa, xb2):
            t = (x - xa) / (xb2 - xa)
            d.point((x, round(ya + flecha * 4 * t * (1 - t))), fill=(90, 80, 80))
        for i, x in enumerate(range(xa + 4, xb2 - 4, 9)):
            t = (x - xa) / (xb2 - xa)
            y = round(ya + flecha * 4 * t * (1 - t))
            c = cores[(i + fase) % 5]
            d.polygon([(x - 3, y), (x + 3, y), (x, y + 7)], fill=c)
            d.line([(x - 3, y), (x, y + 7)], fill=escurece(c, 1.2))
    # churrasqueira de tijolo à esquerda, com fumaça
    d.rectangle([10, 70, 58, 146], fill=(170, 84, 64))
    for y in range(70, 146, 4):
        d.line([(10, y), (58, y)], fill=(140, 66, 52))
        for x in range(10 + (6 if (y // 4) % 2 else 0), 58, 12):
            d.line([(x, y), (x, y + 3)], fill=(140, 66, 52))
    d.rectangle([22, 40, 46, 70], fill=(160, 80, 62))
    d.rectangle([20, 38, 48, 41], fill=(120, 110, 110))
    for y in range(42, 70, 4):
        d.line([(22, y), (46, y)], fill=(136, 64, 50))
    d.rectangle([16, 90, 52, 112], fill=(40, 28, 30))  # boca da churrasqueira
    for x in range(18, 51, 3):
        d.point((x, 110), fill=(250, 140, 60))
        d.point((x + 1, 109), fill=(250, 200, 90))
    d.line([(16, 98), (52, 98)], fill=(150, 150, 160))
    for (x, c) in [(22, (160, 70, 50)), (30, (190, 110, 70)), (38, (160, 70, 50)), (46, (220, 200, 120))]:
        d.line([(x - 4, 97), (x + 4, 97)], fill=(200, 200, 210))
        d.rectangle([x - 2, 95, x + 2, 97], fill=c)  # espetinhos
    def fumaca(dl):
        for i, (x, y, r) in enumerate([(34, 32, 5), (38, 24, 6), (34, 15, 7), (42, 8, 8)]):
            dl.ellipse([x - r, y - r, x + r, y + r], fill=(230, 230, 236, 120 - i * 18))
    im = camada(im, fumaca)
    d = ImageDraw.Draw(im)
    # guarda-sol, mesa e isopor à direita
    d.line([(282, 50), (282, 146)], fill=(220, 220, 220), width=2)
    for i in range(8):
        a0 = math.pi + i * math.pi / 8
        a1 = a0 + math.pi / 8
        d.polygon([(282, 44), (282 + 34 * math.cos(a0), 60 + 12 * math.sin(a0) + 4),
                   (282 + 34 * math.cos(a1), 60 + 12 * math.sin(a1) + 4)], fill=[(230, 90, 80), (246, 240, 230)][i % 2])
    d.rectangle([258, 112, 306, 115], fill=(236, 236, 230))
    d.line([(262, 115), (262, 146)], fill=(170, 170, 170))
    d.line([(302, 115), (302, 146)], fill=(170, 170, 170))
    d.rectangle([266, 102, 276, 111], fill=(120, 170, 90))  # vinagrete
    d.rectangle([284, 100, 288, 111], fill=(120, 70, 40))  # garrafa de guaraná
    d.rectangle([285, 97, 287, 100], fill=(120, 70, 40))
    d.rectangle([228, 124, 254, 146], fill=(240, 240, 244))  # isopor
    d.rectangle([228, 124, 254, 127], fill=(214, 216, 224))
    d.line([(254, 124), (254, 146)], fill=(200, 200, 210))
    escreve(d, 233, 132, "GELO", (90, 140, 200))
    # chão: lajotas de pedra do quintal, com grama na beirada
    def pedra(r, c, fr, fc):
        return [(190, 150, 120), (176, 136, 110), (200, 164, 130)][(r * 5 + c * 3) % 3]
    piso(im, 146, BORDA, pedra, (110, 130, 80))
    sombra_fundo(im, 146, (90, 110, 70))
    d = ImageDraw.Draw(im)
    d.rectangle([0, BORDA, W, H], fill=(90, 140, 70))
    for x in range(0, W, 2):
        h = 1 + (x * 7) % 3
        d.line([(x, BORDA - h + 1), (x, BORDA)], fill=(110, 166, 80) if x % 4 else (80, 126, 60))
    for x in range(0, W, 3):
        d.point((x, BORDA + 2 + (x % 3)), fill=(70, 116, 56))
    im = luzes(im, [])
    salva(im, "churrasco")


# ---------------------------------------------------------------- cozinha e sala, de noite (a casa bagunçada)
def cozinha():
    W, H = 320, 180
    rnd = random.Random(51)
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    px = im.load()
    # parede: metade cozinha (azulejo) e metade sala (pintada)
    for y in range(0, 146):
        for x in range(W):
            if x < 176:
                c = degrade([(150, 150, 140), (130, 130, 124)], y / 146, x, y)
            else:
                c = degrade([(110, 96, 120), (96, 82, 108)], y / 146, x, y)
            px[x, y] = c + (255,)
    for y in range(62, 112):  # azulejos atrás da pia
        for x in range(30, 176):
            if (x - 30) % 8 == 0 or (y - 62) % 8 == 0:
                px[x, y] = (150, 162, 160, 255)
            else:
                px[x, y] = ((200, 212, 206) if ((x - 30) // 8 + (y - 62) // 8) % 2 else (186, 200, 196)) + (255,)
    d.rectangle([174, 0, 178, 146], fill=(120, 110, 120))  # quina da parede
    # armários de cima
    for x0 in range(30, 172, 36):
        d.rectangle([x0, 20, x0 + 33, 56], fill=(170, 120, 84))
        d.rectangle([x0 + 2, 22, x0 + 31, 54], fill=(186, 136, 96))
        d.point([(x0 + 28, 50), (x0 + 28, 51)], fill=(230, 220, 200))
    # geladeira com ímãs
    d.rectangle([2, 26, 28, 146], fill=(214, 220, 224))
    d.line([(2, 72), (28, 72)], fill=(160, 168, 176))
    d.line([(26, 30), (26, 68)], fill=(170, 176, 184))
    d.line([(26, 76), (26, 140)], fill=(170, 176, 184))
    for (x, y, c) in [(6, 34, (220, 80, 80)), (14, 40, (80, 150, 210)), (8, 50, (240, 200, 80))]:
        d.rectangle([x, y, x + 3, y + 3], fill=c)
    d.rectangle([10, 80, 20, 92], fill=(246, 246, 236))  # lista de compras presa
    for y in (83, 86, 89):
        d.line([(11, y), (19, y)], fill=(140, 140, 160))
    # bancada e pia com a pilha de louça suja
    d.rectangle([30, 112, 176, 117], fill=(90, 86, 96))
    d.rectangle([30, 118, 176, 146], fill=(170, 120, 84))
    for x0 in range(32, 172, 24):
        d.rectangle([x0, 120, x0 + 21, 144], fill=(186, 136, 96))
    d.rectangle([44, 109, 96, 113], fill=(170, 176, 184))  # cuba
    d.line([(70, 92), (70, 108)], fill=(190, 196, 204), width=2)  # torneira
    d.line([(70, 92), (78, 92)], fill=(190, 196, 204), width=2)
    pratos = [(48, 108, 22), (50, 105, 20), (47, 102, 22), (51, 99, 18), (49, 96, 20), (52, 93, 16)]
    for (x, y, w) in pratos:
        d.rectangle([x, y, x + w, y + 2], fill=(236, 236, 230))
        d.line([(x, y + 2), (x + w, y + 2)], fill=(180, 180, 176))
        d.point([(x + 4, y), (x + 11, y + 1)], fill=(170, 130, 70))  # sujeira
    d.ellipse([80, 96, 98, 108], fill=(80, 80, 90))  # panela
    d.line([(96, 100), (108, 94)], fill=(50, 50, 56), width=2)
    d.rectangle([84, 97, 94, 99], fill=(200, 150, 80))  # resto de comida
    for (x, y) in [(74, 100), (66, 102)]:
        d.rectangle([x, y, x + 3, y + 8], fill=(200, 220, 230))  # copos
    d.point([(62, 90), (90, 88), (58, 86)], fill=(120, 120, 60))  # mosquinhas
    # fogão entre os lutadores, com uma panela soltando vapor
    d.rectangle([138, 108, 172, 146], fill=(220, 220, 224))
    d.rectangle([138, 108, 172, 112], fill=(60, 60, 66))
    d.rectangle([142, 118, 168, 140], fill=(70, 70, 80))
    d.rectangle([144, 120, 166, 126], fill=(110, 110, 124))
    d.rectangle([146, 98, 162, 108], fill=(160, 166, 176))
    d.line([(144, 98), (164, 98)], fill=(200, 206, 214))
    def vapor(dl):
        for i, (x, y, r) in enumerate([(152, 92, 3), (156, 86, 4), (151, 79, 5)]):
            dl.ellipse([x - r, y - r, x + r, y + r], fill=(240, 240, 250, 110 - i * 25))
    im = camada(im, vapor)
    d = ImageDraw.Draw(im)
    # janela da sala com a lua
    d.rectangle([196, 30, 250, 78], fill=(100, 80, 70))
    d.rectangle([199, 33, 247, 75], fill=(40, 44, 90))
    d.ellipse([228, 38, 240, 50], fill=(236, 230, 196))
    for (x, y) in [(206, 40), (216, 60), (236, 66), (210, 52)]:
        d.point((x, y), fill=(220, 220, 240))
    d.line([(223, 33), (223, 75)], fill=(100, 80, 70), width=2)
    d.line([(199, 54), (247, 54)], fill=(100, 80, 70), width=2)
    d.rectangle([192, 28, 200, 84], fill=(160, 70, 90))  # cortina
    d.rectangle([246, 28, 254, 84], fill=(160, 70, 90))
    # quadro torto do casal na parede
    d.polygon([(268, 40), (296, 42), (295, 62), (267, 60)], fill=(200, 170, 100))
    d.polygon([(270, 42), (294, 44), (293, 60), (269, 58)], fill=(150, 190, 200))
    d.ellipse([276, 46, 282, 52], fill=(220, 180, 150))
    d.ellipse([284, 47, 290, 53], fill=(200, 150, 120))
    # sofá com o videogame largado
    d.rectangle([208, 108, 300, 146], fill=(90, 110, 150))
    d.rectangle([212, 100, 296, 120], fill=(110, 130, 170))
    d.rectangle([204, 112, 214, 146], fill=(80, 98, 136))
    d.rectangle([294, 112, 304, 146], fill=(80, 98, 136))
    d.line([(254, 102), (254, 120)], fill=(90, 110, 150))
    d.rectangle([214, 122, 294, 128], fill=(120, 140, 180))
    d.rectangle([230, 120, 240, 124], fill=(50, 50, 60))  # controle
    d.point([(232, 121), (238, 121)], fill=(220, 80, 80))
    d.line([(240, 122), (262, 130), (300, 136), (306, 140)], fill=(30, 30, 36))  # fio
    d.rectangle([306, 120, 318, 146], fill=(70, 56, 60))  # rack
    d.rectangle([307, 104, 318, 120], fill=(30, 30, 40))  # TV (só a quina)
    d.rectangle([308, 106, 318, 118], fill=(120, 180, 220))
    d.rectangle([308, 136, 316, 140], fill=(40, 40, 50))  # console
    d.point((314, 138), fill=(100, 240, 140))
    d.rectangle([262, 110, 276, 118], fill=(220, 190, 150))  # caixa de pizza no sofá
    d.line([(262, 110), (276, 110)], fill=(190, 160, 120))
    # cadeira com a toalha molhada
    d.rectangle([180, 112, 184, 146], fill=(120, 80, 60))
    d.rectangle([180, 124, 200, 127], fill=(140, 96, 70))
    d.line([(198, 127), (198, 146)], fill=(120, 80, 60), width=2)
    d.polygon([(178, 110), (186, 110), (188, 132), (176, 134)], fill=(90, 170, 190))
    d.line([(178, 120), (186, 120)], fill=(240, 240, 240))
    for (x, y) in [(178, 138), (183, 142)]:
        d.point([(x, y), (x, y + 1)], fill=(150, 200, 230))  # pingando
    # piso de cerâmica xadrez
    def ceramica(r, c, fr, fc):
        return (170, 132, 110) if (r + c) % 2 == 0 else (206, 190, 166)
    piso(im, 146, H, ceramica, (120, 96, 84), k_linha=420, k_col=1.6)
    sombra_fundo(im, 146, (80, 60, 60))
    d = ImageDraw.Draw(im)
    d.ellipse([170, 150, 192, 154], fill=(150, 196, 214))  # poça da toalha
    d.point([(176, 151), (186, 152)], fill=(220, 240, 250))
    d.ellipse([22, 168, 30, 172], fill=(250, 250, 250))  # meia perdida
    d.rectangle([22, 164, 26, 170], fill=(250, 250, 250))
    # luz da noite: lustre amarelado no meio e o brilho azul da TV
    def noite(dl):
        dl.rectangle([0, 0, W, H], fill=(20, 20, 60, 50))
        dl.line([(110, 0), (110, 16)], fill=(60, 60, 60, 255))
        dl.polygon([(102, 16), (118, 16), (114, 22), (106, 22)], fill=(220, 190, 120, 255))
        dl.polygon([(104, 22), (116, 22), (160, CHAO), (60, CHAO)], fill=(255, 220, 150, 10))
        dl.polygon([(306, 106), (306, 118), (230, 146), (230, 100)], fill=(140, 200, 255, 22))
        for cx in (100, 220):
            dl.ellipse([cx - 38, CHAO - 5, cx + 38, CHAO + 7], fill=(255, 226, 190, 22))
    im = camada(im, noite)
    salva(im, "cozinha")


# ---------------------------------------------------------------- praia de dia, na areia (todos de sunga)
def areia():
    W, H = 320, 180
    rnd = random.Random(33)
    im = Image.new("RGBA", (W, H))
    ceu(im, [(46, 134, 214), (84, 172, 232), (142, 208, 240), (206, 236, 244)], 86)
    d = ImageDraw.Draw(im)
    px = im.load()
    for y in range(8, 34):  # sol alto, à esquerda
        for x in range(56, 84):
            r = math.hypot(x - 70, y - 21)
            if r <= 9:
                px[x, y] = (255, 246, 190, 255)
            elif r <= 12 and (x + y) % 2:
                px[x, y] = (255, 236, 160, 255)
    for (x, y, l) in [(120, 30, 40), (214, 20, 54), (286, 44, 30), (20, 52, 28)]:
        nuvem(d, x, y, l, (252, 254, 255), (196, 222, 240))
    # morros ao longe
    d.polygon([(196, 86), (206, 74), (214, 58), (222, 50), (231, 52), (239, 66), (247, 78), (252, 86)], fill=(86, 128, 140))
    d.polygon([(222, 50), (231, 52), (239, 66), (247, 78), (252, 86), (232, 86), (228, 66)], fill=(68, 108, 124))
    d.polygon([(236, 86), (254, 72), (274, 68), (296, 74), (320, 66), (320, 86)], fill=(98, 148, 130))
    d.polygon([(268, 86), (290, 78), (320, 72), (320, 86)], fill=(78, 126, 112))
    # mar: fundo escuro, raso verde claro, com cristas de onda
    for y in range(86, 127):
        for x in range(W):
            c = degrade([(28, 104, 176), (32, 136, 192), (54, 176, 196), (122, 214, 204)], (y - 86) / 38, x, y)
            if (x + (y * 29) % 37) % 31 < 2 + (y - 86) // 12:
                c = escurece(c, 1.22)
            px[x, y] = c + (255,)
    for (y0, fase, amp) in [(98, 0.0, 1.4), (108, 1.7, 2.0)]:
        for x in range(W):
            y = int(y0 + amp * math.sin(x / 17 + fase))
            if (x + y0) % 53 < 40:
                px[x, y] = (244, 252, 250, 255)
                px[x, y + 1] = (170, 226, 224, 255)
    # veleiro, prancha de stand-up e boias
    d.polygon([(150, 88), (150, 70), (161, 87)], fill=(250, 250, 246))
    d.polygon([(148, 88), (148, 74), (141, 87)], fill=(240, 100, 80))
    d.polygon([(139, 89), (163, 89), (159, 93), (143, 93)], fill=(120, 70, 50))
    for x in range(12, 126, 14):
        d.point([(x, 103), (x + 1, 103)], fill=(250, 130, 50))
    # espuma da beira e areia molhada
    for x in range(W):
        yb = int(122 + 2.2 * math.sin(x / 23) + 1.2 * math.sin(x / 7))
        for y in range(yb, 134):
            k = (y - yb) / max(1, 134 - yb)
            px[x, y] = ((250, 254, 250) if y < yb + 2 else degrade([(176, 158, 120), (212, 186, 136), (236, 210, 156)], k, x, y)) + (255,)
    # areia seca, com grãos e ondulações (mais largas perto da câmera)
    for y in range(134, H):
        for x in range(W):
            c = degrade([(240, 214, 160), (246, 222, 168), (236, 206, 148)], (y - 134) / (H - 134), x, y)
            onda = math.sin(x / (9 + (y - 134) * 0.35) + y * 0.9 + 1.4 * math.sin(x / 31))
            if onda > 0.93:
                c = escurece(c, 0.93)
            px[x, y] = c + (255,)
    for _ in range(420):
        x, y = rnd.randrange(W), rnd.randrange(135, H)
        px[x, y] = rnd.choice([(214, 182, 126), (255, 240, 200), (206, 172, 120)]) + (255,)

    def guarda_sol(x, base, r, a, b, inclina=0):
        d.line([(x, base), (x + inclina, base - r - 14)], fill=(236, 232, 224), width=2)
        d.line([(x + 1, base), (x + inclina + 1, base - r - 14)], fill=(170, 164, 160))
        cx, cy = x + inclina, base - r - 6
        for i in range(8):
            d.pieslice([cx - r, cy - r * 0.62, cx + r, cy + r * 0.62], 180 + i * 22.5, 180 + (i + 1) * 22.5, fill=a if i % 2 else b)
        for i in range(-r, r + 1):  # babado
            if (i // 3) % 2:
                d.point((cx + i, cy + 1), fill=a if ((i + r) * 4 // r) % 2 else b)
        d.ellipse([x - r + 2, base - 2, x + r - 2, base + 3], fill=(206, 176, 124))

    def cadeira(x, y, cor, lado):
        d.line([(x, y), (x + 7 * lado, y - 11)], fill=(240, 240, 236), width=1)
        d.polygon([(x + 1 * lado, y - 3), (x + 7 * lado, y - 13), (x + 9 * lado, y - 12), (x + 3 * lado, y - 2)], fill=cor)
        d.polygon([(x + 1 * lado, y - 3), (x - 9 * lado, y - 4), (x - 9 * lado, y - 2), (x + 2 * lado, y - 1)], fill=escurece(cor, 0.82))
        d.line([(x - 8 * lado, y - 2), (x - 6 * lado, y + 2)], fill=(240, 240, 236))
        d.line([(x + 2 * lado, y - 1), (x, y + 2)], fill=(240, 240, 236))

    # barraca de coco, à direita
    d.rectangle([254, 108, 312, 142], fill=(196, 138, 84))
    for y in range(112, 142, 5):
        d.line([(254, y), (312, y)], fill=(164, 110, 66))
    d.rectangle([258, 112, 308, 124], fill=(70, 48, 44))
    for i, x in enumerate(range(261, 306, 9)):  # cocos no balcão
        d.ellipse([x, 118, x + 6, 124], fill=(70, 156, 74) if i % 3 else (92, 180, 88))
        d.point((x + 2, 119), fill=(170, 224, 140))
    d.rectangle([252, 124, 314, 127], fill=(230, 180, 116))
    for i in range(8):  # toldo listrado
        d.polygon([(250 + i * 8, 108), (258 + i * 8, 108), (256 + i * 7, 97), (249 + i * 7 + 3, 97)], fill=(250, 246, 236) if i % 2 else (226, 74, 66))
        d.pieslice([250 + i * 8, 104, 258 + i * 8, 112], 0, 180, fill=(250, 246, 236) if i % 2 else (226, 74, 66))
    d.rectangle([264, 86, 302, 96], fill=(250, 214, 90))
    escreve(d, 275, 89, "COCO", (110, 64, 40))
    # rede de vôlei ao fundo
    for x in (92, 178):
        d.rectangle([x, 100, x + 1, 138], fill=(236, 232, 224))
        d.line([(x + 1, 101), (x + 1, 138)], fill=(150, 146, 150))
    for y in range(103, 116, 3):
        d.line([(93, y), (178, y)], fill=(70, 92, 120))
    for x in range(95, 178, 4):
        d.line([(x, 103), (x, 115)], fill=(70, 92, 120))
    d.rectangle([93, 101, 178, 102], fill=(250, 220, 70))
    d.rectangle([93, 115, 178, 116], fill=(250, 220, 70))
    # guarda-sóis, cadeiras, isopor, toalha, castelo e bola
    guarda_sol(30, 140, 25, (232, 72, 72), (252, 246, 232), 3)
    guarda_sol(222, 138, 20, (40, 120, 200), (252, 220, 90), -2)
    cadeira(46, 141, (60, 170, 190), 1)
    cadeira(17, 142, (244, 150, 50), -1)
    cadeira(236, 139, (232, 90, 130), 1)
    d.rectangle([60, 135, 72, 142], fill=(66, 130, 210))
    d.rectangle([59, 132, 73, 135], fill=(246, 248, 250))
    d.polygon([(102, 140), (128, 140), (124, 144), (96, 144)], fill=(250, 170, 60))
    for i in range(0, 26, 6):
        d.line([(103 + i, 140), (98 + i, 144)], fill=(230, 90, 70))
    d.rectangle([190, 132, 206, 141], fill=(224, 190, 130))
    for x in (188, 196, 204):
        d.rectangle([x, 127, x + 4, 141], fill=(232, 200, 142))
        d.point([(x, 126), (x + 2, 126), (x + 4, 126)], fill=(232, 200, 142))
        d.line([(x + 4, 127), (x + 4, 141)], fill=(200, 162, 106))
    d.rectangle([197, 136, 199, 141], fill=(170, 130, 84))
    d.line([(198, 126), (198, 118)], fill=(120, 84, 60))
    d.polygon([(199, 118), (205, 120), (199, 122)], fill=(232, 72, 72))
    d.ellipse([140, 135, 148, 143], fill=(250, 246, 236))
    d.pieslice([140, 135, 148, 143], 200, 290, fill=(60, 110, 210))
    d.pieslice([140, 135, 148, 143], 20, 110, fill=(250, 200, 50))
    # a arena: fita azul na areia, em perspectiva, com bandeirinhas nos cantos
    fita, fita2 = (36, 104, 196), (120, 178, 236)
    d.line([(38, 147), (282, 147)], fill=fita)
    d.line([(38, 148), (282, 148)], fill=fita2)
    d.line([(38, 147), (6, 172)], fill=fita, width=2)
    d.line([(282, 147), (314, 172)], fill=fita, width=2)
    d.line([(6, 172), (314, 172)], fill=fita, width=2)
    d.line([(6, 174), (314, 174)], fill=(206, 172, 120))
    for x, lado in ((38, 1), (282, -1)):
        d.line([(x, 148), (x, 134)], fill=(250, 250, 246))
        d.polygon([(x, 134), (x + 8 * lado, 137), (x, 140)], fill=(250, 90, 70))
    for _ in range(26):  # pegadas
        x, y = rnd.randrange(30, 290), rnd.randrange(151, 170)
        d.ellipse([x, y, x + 4, y + 1], fill=(216, 184, 128))
        d.point((x + 5, y), fill=(216, 184, 128))
    for (x, y) in [(20, 176), (250, 177), (300, 163), (12, 160)]:  # conchas e estrela-do-mar
        d.point([(x, y), (x + 1, y), (x, y - 1)], fill=(250, 170, 150))
    salva(im, "areia")


def miniaturas():
    """As 6 miniaturas lado a lado (80x45 cada, borda escura) para a escolha do cenário."""
    tor = Image.open(os.path.join(OUT, "luta_torcida.png")).convert("RGBA").crop((0, 0, 320, 56))
    folha = Image.new("RGB", (480, 45))
    for i, nome in enumerate(["festa", "praia", "mercado", "churrasco", "cozinha", "areia"]):
        im = CENARIOS[nome].convert("RGBA")
        if nome in COM_TORCIDA:
            im.alpha_composite(tor, (0, TORCIDA_Y - 56))
        mini = im.convert("RGB").resize((80, 45), Image.BOX)
        ImageDraw.Draw(mini).rectangle([0, 0, 79, 44], outline=(24, 20, 36))
        folha.paste(mini, (i * 80, 0))
    folha.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(
        os.path.join(OUT, "luta_cenarios_mini.png"), optimize=True)


COM_TORCIDA = ("festa", "praia", "churrasco")
TORCIDA_Y = 150  # base da torcida no cenário


# ---------------------------------------------------------------- efeitos
def estrela(d, cx, cy, raios, r_ext, r_int, rot, cor):
    pts = []
    for i in range(raios * 2):
        a = rot + math.pi * i / raios
        r = r_ext if i % 2 == 0 else r_int
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    d.polygon(pts, fill=cor)


def tira(frames, w, h):
    folha = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        folha.paste(f, (i * w, 0))
    return folha


def faisca():
    frames = []
    for k in range(4):
        im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        c = 15.5
        if k < 3:
            r = [7, 13, 15][k]
            estrela(d, c, c, 8, r, r * 0.42, k * 0.2, (230, 90, 30, 255))
            estrela(d, c, c, 8, r * 0.78, r * 0.32, k * 0.2, (255, 190, 50, 255))
            estrela(d, c, c, 4, r * 0.62, r * 0.22, k * 0.2 + 0.4, (255, 250, 200, 255))
            d.ellipse([c - r * 0.22, c - r * 0.22, c + r * 0.22, c + r * 0.22], fill=(255, 255, 255, 255))
            if k == 2:  # o miolo começa a abrir
                d.ellipse([c - 2, c - 2, c + 2, c + 2], fill=(255, 220, 120, 255))
        else:  # quebra em lascas que voam para fora
            for i in range(8):
                a = math.pi * i / 4 + 0.3
                x, y = c + 12 * math.cos(a), c + 12 * math.sin(a)
                d.line([(x, y), (x + 3 * math.cos(a), y + 3 * math.sin(a))], fill=(255, 190, 50, 255), width=2)
                d.point((round(x), round(y)), fill=(255, 250, 200, 255))
            d.ellipse([c - 4, c - 4, c + 4, c + 4], outline=(230, 90, 30, 180))
        frames.append(im)
    tira(frames, 32, 32).save(os.path.join(OUT, "luta_faisca.png"), optimize=True)


def defesa():
    frames = []
    for k in range(4):
        im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        a = [255, 255, 220, 140][k]
        rx, ry = [6, 10, 12, 13][k], [9, 13, 14, 15][k]
        cx, cy = 16, 16
        # escudo em arco, mais grosso no meio (o golpe vem de lado)
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(60, 150, 240, a * 2 // 5 if k < 3 else a // 6))
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=(110, 220, 255, a), width=2 if k < 3 else 1)
        if k < 3:
            d.ellipse([cx - rx + 3, cy - ry + 3, cx + rx - 3, cy + ry - 3], outline=(210, 250, 255, a), width=1)
            d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=(255, 255, 255, a))
        # hexágonos/brilhos nas pontas
        for j in range(6):
            ang = math.pi * j / 3 + k * 0.25
            px, py = cx + (rx + 2) * math.cos(ang), cy + (ry + 1) * math.sin(ang)
            if k > 0:
                d.point((round(px), round(py)), fill=(220, 255, 255, a))
        if k == 3:
            d.line([(cx, cy - ry - 1), (cx, cy - ry + 2)], fill=(220, 255, 255, a))
            d.line([(cx, cy + ry - 2), (cx, cy + ry + 1)], fill=(220, 255, 255, a))
        frames.append(im)
    tira(frames, 32, 32).save(os.path.join(OUT, "luta_defesa.png"), optimize=True)


def poeira():
    random.seed(3)
    nuvens = [(-9, 0, 4), (-4, -1, 5), (2, 0, 5), (8, 1, 4), (-13, 2, 3), (12, 2, 3)]
    frames = []
    for k in range(4):
        im = Image.new("RGBA", (32, 16), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        esp = 1 + k * 0.35  # abre para os lados
        sobe = k * 1.5
        a = [230, 200, 150, 90][k]
        for (dx, dy, r) in nuvens:
            rr = r * [0.6, 1.0, 1.05, 0.9][k]
            x, y = 16 + dx * esp, 12 + dy - sobe
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(150, 126, 104, a))
            d.ellipse([x - rr * 0.7, y - rr, x + rr * 0.5, y + rr * 0.3], fill=(206, 186, 160, a))
        frames.append(im)
    tira(frames, 32, 16).save(os.path.join(OUT, "luta_poeira.png"), optimize=True)


def aura():
    AW, AH = 64, 80
    frames = []
    for k in range(4):
        im = Image.new("RGBA", (AW, AH), (0, 0, 0, 0))
        camadas = [(1.0, (255, 196, 60, 110)), (0.72, (255, 230, 130, 140)), (0.42, (255, 252, 220, 150))]
        for (esc, cor) in camadas:
            lay = Image.new("RGBA", (AW, AH), (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            pts = []
            # contorno de chama: largo embaixo, línguas para cima que tremem a cada quadro
            for i in range(0, 49):
                t = i / 48  # 0..1 ao redor, da esquerda passando por cima até a direita
                ang = math.pi * (1 + t)
                lingua = (5 + 9 * esc) * max(0, math.sin(t * math.pi * 5 + k * 1.6)) * math.sin(t * math.pi)
                rx = 29 * esc + lingua * 0.3
                ry = 40 * esc + lingua
                pts.append((AW / 2 + rx * math.cos(ang), 52 + ry * math.sin(ang) * 1.1))
            pts += [(AW / 2 + 29 * esc, AH - 2), (AW / 2 - 29 * esc, AH - 2)]
            d.polygon(pts, fill=cor)
            im = Image.alpha_composite(im, lay)
        d = ImageDraw.Draw(im)
        rnd = random.Random(20 + k)
        for _ in range(8):  # faíscas subindo
            x, y = rnd.randint(5, AW - 6), rnd.randint(2, 50)
            d.point([(x, y), (x, y + 1)], fill=(255, 255, 230, 220))
        frames.append(im)
    tira(frames, AW, AH).save(os.path.join(OUT, "luta_aura.png"), optimize=True)


def energia():
    """Bola azul com cauda, no espírito dos projéteis de jogo de luta."""
    frames = []
    for k in range(4):
        im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        for cor, r, cauda in (((30, 90, 220, 190), 13, 1), ((70, 170, 255, 220), 10, 0), ((190, 240, 255, 235), 7, -1)):
            pts = []
            for i in range(9):  # cauda de chama para trás, tremendo
                x = 18 - r * 0.6 - (r + 1) * (0.55 if i % 2 else 0.05) + math.sin(k * 1.57 + i) * 1.2
                pts.append((x if i not in (0, 8) else 18, 16 - r + i * r / 4))
            d.polygon(pts, fill=cor)
            d.ellipse([18 - r, 16 - r, 18 + r, 16 + r], fill=cor)
        for i in range(5):
            a = i * 1.26 + k * 0.8
            d.point((round(18 + 12 * math.cos(a)), round(16 + 12 * math.sin(a))), fill=(235, 252, 255, 255))
        frames.append(im)
    tira(frames, 32, 32).save(os.path.join(OUT, "luta_energia.png"), optimize=True)


def onda():
    OW, OH = 64, 40
    frames = []
    for k in range(4):
        im = Image.new("RGBA", (OW, OH), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        def topo(x):  # sobe para a frente e quebra
            t = x / (OW - 1)
            return OH - 4 - 24 * t ** 1.7 - 2.2 * math.sin(x * 0.45 + k * 1.57)
        for x in range(OW - 10):
            y = round(topo(x))
            for yy in range(y, OH):
                f = (yy - y) / max(1, OH - y)
                c = (190, 244, 250) if f < 0.08 else (92, 206, 226) if f < 0.3 else (44, 150, 204) if f < 0.65 else (26, 98, 170)
                if f > 0.12 and (x + yy * 2 + k * 3) % 13 == 0:
                    c = (150, 230, 240)
                d.point((x, yy), fill=c + (255,))
        d.ellipse([OW - 32, 2, OW - 2, 32], fill=(44, 150, 204, 255))  # a crista...
        d.ellipse([OW - 30, 4, OW - 8, 28], fill=(92, 206, 226, 255))
        d.ellipse([OW - 27, 8, OW - 6, 32], fill=(26, 98, 170, 255))
        d.ellipse([OW - 22, 10, OW + 8, 40], fill=(0, 0, 0, 0))  # ...aberta para a frente: o tubo
        d.rectangle([OW - 34, OH - 7, OW - 4, OH - 1], fill=(26, 98, 170, 255))
        rnd = random.Random(40 + k)
        for i in range(16):  # espuma na crista e no pé
            a = math.pi * (1.15 + i / 18)
            x, y, r = OW - 17 + 14 * math.cos(a), 17 + 14 * math.sin(a), rnd.choice((1, 2, 2, 3))
            d.ellipse([x - r, y - r, x + r, y + r], fill=(248, 254, 255, 255))
        for i in range(12):
            x, r = rnd.randint(0, OW - 4), rnd.choice((1, 2, 2))
            d.ellipse([x - r, OH - 4 - r, x + r, OH - 4 + r], fill=(236, 250, 255, 255))
        frames.append(im)
    tira(frames, OW, OH).save(os.path.join(OUT, "luta_onda.png"), optimize=True)


def espuma():
    frames = []
    for k in range(4):
        im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        if k < 3:
            r = [3, 5, 7][k]
            d.ellipse([8 - r, 8 - r, 7 + r, 7 + r], fill=(232, 214, 160, 255))
            d.ellipse([8 - r, 8 - r, 6 + r, 6 + r], fill=(255, 250, 232, 255))
            d.ellipse([8 - r + 1, 8 - r + 1, 8 - r + 1 + r // 2, 8 - r + 1 + r // 2], fill=(255, 255, 255, 255))
        else:
            for i in range(7):
                a = i * 0.9
                x, y = 8 + 6 * math.cos(a), 8 + 6 * math.sin(a)
                d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(255, 250, 232, 220))
        frames.append(im)
    tira(frames, 16, 16).save(os.path.join(OUT, "luta_espuma.png"), optimize=True)


def martelo():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([7, 6, 8, 14], fill=(176, 112, 60, 255))
    d.line([(7, 6), (7, 14)], fill=(214, 150, 90, 255))
    d.rectangle([3, 2, 12, 6], fill=(120, 130, 146, 255))
    d.line([(3, 2), (12, 2)], fill=(214, 222, 232, 255))
    d.line([(3, 6), (12, 6)], fill=(82, 90, 106, 255))
    d.line([(3, 2), (3, 6)], fill=(168, 178, 192, 255))
    M.outline(im).save(os.path.join(OUT, "luta_martelo.png"), optimize=True)


# ---------------------------------------------------------------- sons
RATE = 44100


def ruido(n, seed):
    rnd = random.Random(seed)
    return [rnd.random() * 2 - 1 for _ in range(n)]


def passa_baixa(x, a):
    """Filtro de um polo: a perto de 1 deixa o som mais abafado."""
    y, out = 0.0, []
    for v in x:
        y = a * y + (1 - a) * v
        out.append(y)
    return out


def tom(n, freq, fase=0.0):
    """freq pode ser número ou função do índice (para glissando)."""
    out, ph = [], fase
    for k in range(n):
        f = freq(k) if callable(freq) else freq
        ph += 2 * math.pi * f / RATE
        out.append(math.sin(ph))
    return out


def env(n, ataque, queda):
    return [min(1.0, k / max(1, ataque)) * math.exp(-k / queda) for k in range(n)]


def soma(*sinais):
    n = max(len(s) for s in sinais)
    return [sum(s[k] for s in sinais if k < len(s)) for k in range(n)]


def mult(a, b, g=1.0):
    return [a[k] * b[k] * g for k in range(min(len(a), len(b)))]


def eco(x, atrasos, cauda_s):
    """Reverb pobre: algumas cópias atrasadas e mais baixas, mais uma cauda."""
    n = len(x) + int(RATE * cauda_s)
    out = x + [0.0] * (n - len(x))
    for (t, g) in atrasos:
        d = int(RATE * t)
        for k in range(len(x)):
            if k + d < n:
                out[k + d] += x[k] * g
    return out


def grava(nome, x, vol=0.9):
    pico = max(abs(v) for v in x) or 1
    fade = int(RATE * 0.01)
    for k in range(fade):  # sem estalo no fim
        x[-1 - k] *= k / fade
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, nome + ".wav")
        with wave.open(wav, "w") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
            w.writeframes(b"".join(struct.pack("<h", int(v / pico * vol * 32000)) for v in x))
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-ac", "1", "-ar", str(RATE),
                        "-b:a", "64k", os.path.join(OUT, nome + ".mp3")], check=True)


def N(s):
    return int(RATE * s)


def sons():
    # soco: estalo de ruído claro + "tum" curtinho
    n = N(0.15)
    grava("sfx_soco", soma(mult(passa_baixa(ruido(n, 1), 0.35), env(n, 5, 900), 0.9),
                           mult(tom(n, lambda k: 180 * math.exp(-k / 1500) + 70), env(n, 10, 1800), 0.8)))
    # chute: mais grave e encorpado
    n = N(0.25)
    grava("sfx_chute", soma(mult(passa_baixa(ruido(n, 2), 0.7), env(n, 8, 2000), 1.0),
                            mult(tom(n, lambda k: 140 * math.exp(-k / 2500) + 45), env(n, 20, 4000), 1.1),
                            mult(passa_baixa(ruido(n, 3), 0.1), env(n, 2, 300), 0.4)))
    # defesa: "tic" metálico abafado (dois tons altos desafinados + ruído filtrado)
    n = N(0.15)
    grava("sfx_defesa", soma(mult(soma(tom(n, 1320), tom(n, 1870)), env(n, 3, 1100), 0.35),
                             mult(passa_baixa(ruido(n, 4), 0.85), env(n, 3, 700), 1.2),
                             mult(tom(n, 260), env(n, 5, 900), 0.4)), vol=0.75)
    # whoosh: ruído que sobe e desce, com filtro que abre e fecha
    n = N(0.15)
    r = ruido(n, 5)
    y, out = 0.0, []
    for k in range(n):
        t = k / n
        a = 0.95 - 0.6 * math.sin(math.pi * t)
        y = a * y + (1 - a) * r[k]
        out.append(y * math.sin(math.pi * t) ** 1.5)
    grava("sfx_whoosh", out, vol=0.7)
    # especial: zumbido que sobe (quadrada suave + vibrato) com chiado
    n = N(0.4)
    sobe = lambda k: 220 + 700 * (k / n) ** 1.4 + 18 * math.sin(k / 180)
    onda = [math.copysign(abs(v) ** 0.5, v) for v in tom(n, sobe)]
    oitava = tom(n, lambda k: 2 * sobe(k))
    e = [min(1, k / N(0.05)) * (1 - (k / n) ** 3) for k in range(n)]
    grava("sfx_especial", soma(mult(onda, e, 0.5), mult(oitava, e, 0.2),
                               mult(passa_baixa(ruido(n, 6), 0.5), [v * (k / n) for k, v in enumerate(e)], 0.35)), vol=0.8)
    # K.O.: pancada forte + estrondo grave, com eco
    n = N(0.55)
    golpe = soma(mult(passa_baixa(ruido(n, 7), 0.5), env(n, 5, 2500), 1.0),
                 mult(tom(n, lambda k: 120 * math.exp(-k / 6000) + 38), env(n, 30, 9000), 1.4),
                 mult(passa_baixa(ruido(n, 8), 0.97), env(n, 50, 9000), 3.0))
    cauda = eco(golpe, [(0.09, 0.45), (0.17, 0.32), (0.26, 0.22), (0.37, 0.14), (0.5, 0.08)], 0.65)
    cauda = passa_baixa(cauda, 0.3)
    grava("sfx_ko", cauda)
    # gongo do round: parciais inarmônicos com queda longa e leve batimento
    n = N(0.8)
    base = 196
    parc = [(1.0, 1.0, 9000), (1.5, 0.55, 7000), (2.0, 0.6, 6000), (2.76, 0.4, 4000), (3.6, 0.25, 2500), (5.4, 0.15, 1500)]
    sinais = [mult(tom(n, base * m + 0.7 * i), env(n, 30, q), g) for i, (m, g, q) in enumerate(parc)]
    sinais.append(mult(passa_baixa(ruido(n, 9), 0.6), env(n, 2, 400), 0.4))  # batida da baqueta
    grava("sfx_round", soma(*sinais), vol=0.85)


if __name__ == "__main__" and len(__import__("sys").argv) > 1:
    for nome in __import__("sys").argv[1:]:
        globals()[nome]()
elif __name__ == "__main__":
    torcida()
    for f in (festa, praia, mercado, churrasco, cozinha, areia):
        f()
    miniaturas()
    faisca()
    defesa()
    poeira()
    aura()
    energia()
    onda()
    espuma()
    martelo()
    sons()
    print("ok")

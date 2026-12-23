"""Rostos desenhados: transforma os retratos de fotos/ nas cabeças em pixel art do jogo.

Rodar na raiz do jogo:  python3 tools/rostos.py          (escreve src/rostos.js; precisa de Pillow e numpy)

De cada retrato saem:
  - retrato: o busto inteiro, 64 x 64 (Duelo, escalação e página dos maridos);
  - caras: a cabeça do lutador do Ringue, virada para a direita, em 5 expressões
    (normal, grito, dor, feliz, cansado).
O retrato é reduzido escolhendo a cor que mais aparece em cada quadradinho (nada de borrão); depois o
pescoço é apagado e os olhos e a boca são redesenhados à mão, com as medidas de ROSTOS.
Os bonecos do mapa (24 x 24) são desenhados à mão em src/bonecos-mundo.js, não aqui.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CORES = 22  # cores de cada retrato
K = (18, 14, 20)
BRANCO = (252, 250, 244)
BOCA = (86, 24, 34)
LINGUA = (206, 84, 84)

# caixa: recorte da cabeça no retrato (256 x 256); espelha: o retrato olha para a esquerda;
# larg: largura da cabeça do lutador; pescoco: linha -> primeira coluna que ainda é cabeça (apaga o
# pescoço), fim: última linha; nuca: onde a cabeça encaixa no pescoço do lutador.
# olho: (x, largura) do olho de perto e do de longe e a linha de cima; sob: grossura da sobrancelha.
# boca: x0, x1, y da abertura; em volta: 'pele' ou 'barba'.
ROSTOS = {
    "nego": dict(foto="mateus-lima", pele_fator=(0.94, 1.03, 1.22), cor_barba=((104, 66, 50), (76, 48, 40)),
                 barba_em=[(168, 124), (160, 150), (142, 174), (120, 184), (104, 178), (90, 160), (80, 138), (88, 138), (96, 152), (106, 164), (120, 169), (136, 164), (148, 148), (154, 128)], caixa=(54, 32, 198, 194), espelha=True, larg=28,
                 pescoco={25: 10, 26: 10, 27: 11, 28: 12}, fim=28, nuca=(11, 24),
                 perto=(9, 5), longe=(18, 4), olho=14, boca=(12, 18, 21), volta="pele", pelo=(40, 22, 20),
                 normal=[(11, 21, ["KWWWWWWWK", "KWWWWWWWK", ".KWWWWWK.", "..rrrrr.."])]),
    "bruno": dict(foto="bruno", caixa=(64, 8, 192, 146), espelha=True, larg=31,
                  pescoco={24: 7, 25: 10, 26: 11, 27: 11, 28: 12, 29: 14}, fim=29, dir={26: 19, 27: 19, 28: 19, 29: 18}, nuca=(13, 25),
                  perto=(10, 4), longe=(18, 3), olho=16, boca=(12, 17, 23), volta="pele", pelo=(48, 32, 28),
                  normal=[(10, 16, ["KKKK", "WKKW", "WhhW", "ssss"]), (18, 16, ["KKK", "KKW", "hhW", "sss"]), (12, 23, ["WWWWWK", ".WWWW."])]),
    "jureg": dict(foto="artur", caixa=(58, 8, 186, 176), espelha=True, larg=27,
                  pescoco={25: 8, 26: 8, 27: 8, 28: 9, 29: 10, 30: 12, 31: 13}, fim=31, nuca=(11, 27),
                  perto=(12, 5), longe=(21, 4), olho=15, boca=(15, 20, 24), volta="pele"),
    "castelo": dict(foto="matheus", caixa=(58, 20, 202, 190), espelha=True, larg=28,
                    pescoco={25: 8, 26: 9, 27: 11, 28: 12, 29: 12, 30: 15}, fim=30, nuca=(12, 25),
                    perto=(12, 3), longe=(20, 2), olho=16, boca=(14, 18, 24), volta="pele", pelo=(58, 38, 26),
                    normal=[(10, 13, [".hhhhh...hhhh"]), (12, 15, ["sss", "KKK", "KKW", "WKW", "sss"]), (20, 15, ["ss", "KK", "KW", "KW", "ss"])],
                    oculos=True),
    "kitcao": dict(foto="heik", caixa=(70, 0, 190, 162), espelha=True, larg=26,
                   pescoco={24: 6, 25: 7, 26: 7, 27: 8, 28: 8, 29: 9, 30: 11, 31: 12, 32: 14, 33: 16}, fim=33, nuca=(10, 27),
                   perto=(12, 4), longe=(20, 3), olho=15, boca=(16, 20, 24), volta="barba", serio=True, dir={y: 24 for y in range(10, 16)}),
    "sulei": dict(foto="joao", caixa=(34, 2, 184, 212), espelha=False, larg=26,
                  pescoco={29: 7, 30: 10, 31: 11, 32: 13, 33: 14, 34: 16}, fim=34, dir={31: 23, 32: 22, 33: 21, 34: 19}, nuca=(11, 27),
                  perto=(11, 4), longe=(19, 3), olho=16, boca=(13, 20, 24), volta="barba"),
    "braulio": dict(foto=None, caixa=(48, 0, 208, 190), espelha=True, larg=28,
                    pescoco={30: 13, 31: 15, 32: 17}, tira=[(25, 8, 9), (26, 8, 10), (27, 8, 10), (28, 7, 11), (29, 7, 12)], fim=32, nuca=(11, 26),
                    perto=(13, 4), longe=(21, 3), olho=16, boca=(18, 23, 25), volta="barba", pelo=(56, 36, 28)),
}
EXPRESSOES = ["normal", "grito", "dor", "feliz", "cansado"]


def fundo(a):
    """O fundo liso do retrato, a partir das bordas (a cor do canto de cima)."""
    h, w = a.shape[:2]
    d = np.abs(a.astype(int) - a[2, 2].astype(int)).sum(2) <= 24
    vis = np.zeros((h, w), bool)
    fila = [(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)]
    while fila:
        y, x = fila.pop()
        if y < 0 or x < 0 or y >= h or x >= w or vis[y, x] or not d[y, x]:
            continue
        vis[y, x] = True
        fila += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    return vis


def desenho_braulio():
    """O Braulio, desenhado aqui com as proporções de uma foto dele (que não fica no repositório): cabelo
    castanho penteado para trás até a nuca, por cima da orelha, barba cerrada curta, camiseta marrom de
    listras finas e corrente prateada."""
    im = Image.new("RGB", (64, 64), (30, 30, 40))
    d = ImageDraw.Draw(im)
    P, PS, PD, PL = (250, 186, 142), (224, 146, 104), (184, 104, 74), (255, 212, 172)
    C, CS, CL, CB, CB2 = (92, 60, 42), (56, 36, 28), (136, 94, 64), (120, 76, 52), (88, 54, 38)
    M, MS, B, KK, W = (78, 58, 50), (56, 40, 38), (222, 206, 178), (14, 12, 16), (250, 250, 246)

    def px(pts, c):
        for x, y in pts:
            im.putpixel((x, y), c)
    # camiseta marrom, listras finas que acompanham o corpo
    d.polygon([(3, 63), (6, 55), (12, 50), (22, 46), (40, 45), (50, 49), (57, 54), (61, 63)], fill=M, outline=KK)
    for y0 in range(47, 72, 4):
        for x in range(3, 62):
            y = y0 + round(((x - 31) / 14) ** 2 * 0.8)
            if y < 64 and im.getpixel((x, y)) == M:
                im.putpixel((x, y), B)
    d.line([(13, 57), (12, 63)], fill=KK); d.line([(51, 57), (52, 63)], fill=KK)
    # cabelo de trás (a nuca)
    d.polygon([(36, 10), (46, 14), (50, 22), (50, 30), (49, 36), (50, 40), (46, 42), (41, 43), (38, 38)], fill=CS, outline=KK)
    # pescoço, gola e corrente
    d.polygon([(24, 42), (40, 34), (41, 47), (34, 50), (26, 49)], fill=PS)
    d.line([(24, 45), (32, 45), (38, 40)], fill=PD); d.line([(25, 46), (33, 46), (39, 41)], fill=PD)
    d.line([(23, 47), (26, 50), (34, 51), (41, 48)], fill=MS, width=2)
    corr = [(22, 48), (23, 50), (24, 51), (26, 53), (28, 54), (30, 55), (32, 55), (34, 54), (36, 53), (38, 51), (40, 49), (41, 47)]
    for i, (x, y) in enumerate(corr):
        px([(x, y)], (248, 250, 255)); px([(x + 1, y)], (150, 158, 172))
    # rosto (três quartos, olhando para a esquerda)
    rosto = [(18, 8), (34, 7), (39, 18), (40, 30), (38, 37), (32, 43), (25, 46), (19, 45), (17, 42), (17, 38), (16, 36), (17, 33), (14, 31), (14, 29), (16, 25), (15, 21), (15, 18), (16, 12)]
    d.polygon(rosto, fill=P, outline=KK)
    d.line([(19, 14), (29, 13)], fill=PL); d.line([(18, 15), (25, 15)], fill=PL); d.line([(17, 16), (17, 17)], fill=PL)
    # orelha, com o cabelo por cima
    d.ellipse((38, 25, 44, 35), fill=P, outline=KK); d.line([(40, 28), (42, 28), (42, 32)], fill=PD); px([(40, 30), (41, 31), (40, 32)], PS)
    # barba cerrada curta, com a pele aparecendo no alto
    d.polygon([(39, 29), (39, 36), (33, 42), (25, 45), (20, 44), (18, 41), (18, 38), (25, 39), (29, 37), (33, 34), (36, 29)], fill=CB)
    for y in range(28, 46):
        for x in range(18, 40):
            if im.getpixel((x, y)) == CB and ((x * 5 + y * 3) % 7 in (0, 3) or y > 42):
                im.putpixel((x, y), CB2)
    d.line([(31, 34), (34, 30)], fill=PS); d.line([(28, 36), (31, 34)], fill=PS); d.line([(37, 26), (37, 30)], fill=CB2); d.line([(38, 25), (38, 31)], fill=CS)
    # bigode e boca (meio sorriso)
    d.polygon([(17, 34), (20, 32), (25, 33), (29, 35), (30, 37), (28, 37), (25, 35), (19, 35)], fill=CB2)
    d.line([(20, 33), (25, 34)], fill=CS)
    d.line([(19, 36), (27, 36)], fill=W); d.line([(20, 37), (26, 37)], fill=W); d.line([(20, 38), (25, 38)], fill=(206, 98, 86)); px([(28, 36), (27, 37), (26, 38)], (120, 50, 46))
    px([(22, 41), (23, 41), (24, 41)], CS)
    # nariz
    d.line([(21, 25), (21, 28)], fill=PS); px([(16, 31), (17, 32), (18, 31), (21, 31), (22, 30)], PD); px([(22, 29), (22, 28), (19, 31), (20, 31)], PS); px([(16, 29), (17, 28), (17, 29), (18, 27)], PL)
    # sobrancelhas grossas e olhos
    d.line([(24, 20), (27, 19), (33, 20)], fill=CS); d.line([(24, 21), (28, 20), (34, 21)], fill=CS)
    d.line([(16, 19), (20, 20)], fill=CS); d.line([(16, 20), (20, 21)], fill=CS)
    d.line([(26, 23), (32, 23)], fill=KK); d.rectangle((26, 24, 31, 26), fill=W); d.rectangle((27, 24, 29, 26), fill=(70, 42, 26)); px([(27, 24), (28, 25), (27, 25)], KK); px([(28, 24)], W)
    d.line([(17, 23), (20, 23)], fill=KK); d.rectangle((17, 24, 20, 26), fill=W); d.rectangle((17, 24, 18, 26), fill=(70, 42, 26)); px([(17, 25), (18, 25)], KK); px([(18, 24)], W)
    d.line([(27, 27), (31, 27)], fill=PS)
    # cabelo penteado para trás: sai da testa, sobe e cai por cima da orelha
    d.polygon([(15, 11), (14, 7), (17, 3), (24, 0), (33, 0), (41, 3), (47, 9), (50, 17), (51, 26), (48, 33), (44, 36), (44, 29), (42, 26), (39, 27), (37, 25), (37, 20), (35, 16), (31, 12), (25, 10), (20, 11), (17, 14)], fill=C, outline=KK)
    for pts, c in [([(17, 7), (21, 4), (28, 2), (36, 3)], CL), ([(18, 8), (24, 5), (32, 5), (39, 9), (43, 15)], CL), ([(35, 10), (39, 15), (41, 23)], CL), ([(22, 3), (30, 2)], (176, 130, 92)),
                   ([(20, 7), (26, 4), (34, 4), (41, 8), (46, 15), (47, 24)], CS), ([(25, 7), (31, 8), (36, 12), (39, 18), (40, 25)], CS), ([(44, 14), (47, 22), (46, 31)], CS), ([(45, 20), (45, 33)], CS),
                   ([(43, 12), (45, 18), (44, 24)], CL)]:
        d.line(pts, fill=c)
    d.line([(17, 45), (16, 42)], fill=KK)
    d.line([(16, 41), (16, 38), (15, 36), (16, 33), (14, 32), (13, 30), (14, 27), (15, 25), (14, 21), (14, 17), (15, 13)], fill=KK)  # perfil
    return im.resize((256, 256), 0)


def abrir(foto):
    im = Image.open(os.path.join(RAIZ, "fotos", foto + ".png")).convert("RGB") if foto else desenho_braulio()
    a = np.asarray(im)
    q = im.quantize(CORES, kmeans=2)
    pal = np.array(q.getpalette()[:CORES * 3]).reshape(-1, 3)
    return np.asarray(q), pal, fundo(a)


def ajustar(foto, r):
    """Acertos do retrato pela foto de verdade: tom da pele (pele_fator) e barba cerrada (barba_em: contorno
    em coordenadas do retrato; só pinta onde é pele)."""
    qi, pal, bg = foto
    pal, qi = pal.copy(), qi.copy()
    ehpele = np.array([c[0] > 120 and c[0] - c[2] > 55 and c[0] > c[1] > c[2] for c in pal.astype(int)])
    if r.get("barba_em"):
        m = Image.new("1", (256, 256))
        ImageDraw.Draw(m).polygon(r["barba_em"], fill=1)
        m = np.asarray(m) & ehpele[qi]
        n = len(pal)
        pal = np.vstack([pal, [r["cor_barba"][0], r["cor_barba"][1]]])
        yy, xx = np.mgrid[0:256, 0:256]
        qi = np.where(m, np.where((xx // 5 + yy // 5) % 3 == 0, n + 1, n), qi)
        ehpele = np.append(ehpele, [False, False])
    if r.get("pele_fator"):
        pal = np.where(ehpele[:, None], np.clip(pal * np.array(r["pele_fator"]), 0, 255), pal).astype(int)
    return qi, pal, bg


def reduzir(foto, caixa, larg, espelha):
    qi, pal, bg = foto
    x0, y0, x1, y1 = caixa
    p = (x1 - x0) / larg
    alt = round((y1 - y0) / p)
    out = np.zeros((alt, larg, 4), np.uint8)
    for j in range(alt):
        for i in range(larg):
            ya, xa = int(y0 + j * p), int(x0 + i * p)
            yb, xb = max(int(y0 + (j + 1) * p), ya + 1), max(int(x0 + (i + 1) * p), xa + 1)
            m = bg[ya:yb, xa:xb]
            if m.size == 0 or m.mean() >= 0.5:
                continue
            c = np.bincount(qi[ya:yb, xa:xb][~m], minlength=len(pal))
            out[j, i] = (*pal[c.argmax()], 255)
    return out[:, ::-1].copy() if espelha else out


def comum(a, caixa, filtro):
    """A cor que mais aparece numa caixa, entre as que passam no filtro."""
    x0, y0, x1, y1 = caixa
    c = {}
    for y in range(y0, y1):
        for x in range(x0, x1):
            if 0 <= y < a.shape[0] and 0 <= x < a.shape[1] and a[y, x, 3] and filtro(a[y, x, :3].astype(int)):
                k = tuple(int(v) for v in a[y, x, :3])
                c[k] = c.get(k, 0) + 1
    return max(c, key=c.get) if c else None


def escurece(c, t):
    return tuple(int(v * (1 - t)) for v in c)


def caras(nome, r, foto):
    a = reduzir(foto, r["caixa"], r["larg"], r["espelha"])
    a = a[: r["fim"] + 1]
    for y, x in r["pescoco"].items():
        if y < len(a):
            a[y, :x] = 0
    for y, x in r.get("dir", {}).items():
        a[y, x:] = 0
    for y, x0, x1 in r.get("tira", []):
        a[y, x0:x1] = 0
    nx, nw = r["perto"]
    fx, fw = r["longe"]
    oy = r["olho"]
    pele = comum(a, (nx - 2, oy - 6, fx + fw, oy + 5), lambda c: c[0] > 200 and c[0] - c[2] > 60)
    pelo = r.get("pelo") or comum(a, (0, 0, r["larg"], 14), lambda c: 25 < c.max() < 80)
    sombra = tuple(int(p * k) for p, k in zip(pele, (0.86, 0.76, 0.7)))
    bx0, bx1, by = r["boca"]
    em_volta = pele if r["volta"] == "pele" else (comum(a, (bx0 - 3, by, bx1 + 3, by + 6), lambda c: 40 < c.max() < 130) or pelo)
    saida = {}
    for e in EXPRESSOES:
        b = a.copy()

        def p(x, y, c):
            if 0 <= y < b.shape[0] and 0 <= x < b.shape[1] and b[y, x, 3]:
                b[y, x] = (*c, 255)

        def linha(x, y, s, cores):
            for i, l in enumerate(s):
                if l != ".":
                    p(x + i, y, cores[l])

        cor = {"K": K, "W": BRANCO, "h": pelo, "s": pele, "S": sombra, "m": BOCA, "r": LINGUA, "v": em_volta}
        if e != "normal" or r.get("oculos"):
            limpar_olhos(b, p, r, cor)
        if e == "normal":
            for x, y, linhas in r.get("normal", []):
                for j, s in enumerate(linhas):
                    linha(x, y + j, s, cor)
        else:
            if e == "feliz" and not r.get("serio"):  # o sorriso do retrato
                for x, y, linhas in r.get("normal", []):
                    if y >= r["boca"][2] - 1:
                        for j, s in enumerate(linhas):
                            linha(x, y + j, s, cor)
            olhos(e, p, r, cor)
            boca(e, p, r, cor)
        if r.get("oculos"):
            oculos_redondos(p)
        saida[e] = b
    return saida, dict(pele=pele, pelo=pelo)


def limpar_olhos(b, p, r, cor):
    """Apaga olhos, sobrancelhas e o que for escuro entre eles."""
    (nx, nw), (fx, fw), y = r["perto"], r["longe"], r["olho"]
    margem = 2 if r.get("oculos") else 1
    for yy in range(y - 3 - margem + 1 - (margem == 1), y + 3 + margem):
        for x in range(nx - margem, fx + fw + margem - 1):
            if x < nx + nw + 1 or x >= fx - 1 or b[yy, x, :3].max() < 190:
                p(x, yy, cor["s"])


def oculos_redondos(p):
    """Os óculos redondos do Castelo, inteiros em todas as expressões."""
    for x, y in [(12, 14), (13, 14), (14, 14), (11, 15), (15, 15), (12, 20), (13, 20), (14, 20), (11, 19), (15, 19),
                 (20, 14), (21, 14), (19, 15), (22, 15), (19, 19), (22, 19), (20, 20), (21, 20), (17, 17), (9, 16), (8, 16), (7, 16), (6, 16)]:
        p(x, y, K)
    for y in (16, 17, 18):
        for x in (10, 16, 18, 23):
            p(x, y, K)


def olhos(e, p, r, cor):
    nx, nw = r["perto"]
    fx, fw = r["longe"]
    y = r["olho"]
    s, K_, W, h = cor["s"], cor["K"], cor["W"], cor["h"]
    n1, f1 = nx + nw - 1, fx + fw - 1
    if e == "grito":  # sobrancelhas em V, olho bem aberto
        for i in range(nw + 2):
            yy = y - 3 + round(i * 2 / (nw + 1))
            p(nx - 1 + i, yy, h); p(nx - 1 + i, yy - 1, h)
        for i in range(fw + 1):
            yy = y - 1 - round(i * 2 / fw)
            p(fx - 1 + i, yy, h); p(fx - 1 + i, yy - 1, h)
        for yy in (y, y + 1, y + 2):
            for x in range(nx, n1 + 1):
                p(x, yy, W)
            for x in range(fx, f1 + 1):
                p(x, yy, W)
        for yy in (y, y + 1):
            p(n1 - 1, yy, K_); p(n1 - 2, yy, K_)
            p(fx + 1, yy, K_); p(fx, yy, K_)
        for x in range(nx, n1 + 1):
            p(x, y + 2, cor["S"])
        for x in range(fx, f1 + 1):
            p(x, y + 2, cor["S"])
    elif e == "dor":  # > <
        for i in range(nw):
            p(nx + i, y - 3 - (1 if i > nw // 2 else 0), h)
        for i in range(fw):
            p(fx + i, y - 4 + (1 if i > fw // 2 else 0), h)
        for i in range(nw):
            d = round((nw - 1 - i) * 2 / (nw - 1))
            p(nx + i, y + 1 - d, K_); p(nx + i, y + 1 + d, K_)
        for i in range(fw):
            d = round(i * 2 / (fw - 1))
            p(fx + i, y + 1 - d, K_); p(fx + i, y + 1 + d, K_)
    elif e == "feliz":  # ^ ^
        for i in range(nw + 1):
            p(nx - 1 + i, y - 3 + (1 if i in (0, nw) else 0), h)
            p(nx - 1 + i, y - 2 if i in (0, nw) else y - 3, h)
        for i in range(fw):
            p(fx + i, y - 3, h)
        for i in range(nw):
            p(nx + i, y if 0 < i < nw - 1 else y + 1, K_)
        for i in range(fw):
            p(fx + i, y if 0 < i < fw - 1 else y + 1, K_)
    elif e == "cansado":
        for i in range(nw):
            p(nx + i, y - 2 - (1 if i > nw // 2 else 0), h)
        for i in range(fw):
            p(fx + i, y - 3 + (1 if i > fw // 2 else 0), h)
        for x in range(nx, n1 + 1):
            p(x, y, cor["S"]); p(x, y + 1, K_)
        for x in range(fx, f1 + 1):
            p(x, y, cor["S"]); p(x, y + 1, K_)
        p(n1 - 1, y + 2, K_); p(nx + 1, y + 2, W); p(fx + 1, y + 2, K_)


def boca(e, p, r, cor):
    x0, x1, y = r["boca"]
    if e == "feliz" and not r.get("serio"):
        return  # o sorriso do retrato
    v, W, m, l, K_ = cor["v"], cor["W"], cor["m"], cor["r"], cor["K"]
    for yy in range(y, y + 4):  # apaga
        for x in range(x0 - 1, x1 + 2):
            p(x, yy, v)
    if e == "grito":
        for x in range(x0, x1 + 1):
            p(x, y, W); p(x, y + 1, m); p(x, y + 2, m)
        for x in range(x0 + 1, x1):
            p(x, y + 3, l if x > x0 + 1 else m)
        p(x0, y, m); p(x1, y, m)
    elif e == "dor":
        for x in range(x0, x1 + 1):
            p(x, y, m); p(x, y + 1, W if (x - x0) % 2 == 0 else (200, 196, 190)); p(x, y + 2, m)
    elif e == "feliz":
        for x in range(x0 - 1, x1 + 1):
            p(x, y, W)
        for x in range(x0, x1):
            p(x, y + 1, W); p(x, y + 2, m)
    elif e == "cansado":
        for x in range(x0 + 1, x1):
            p(x, y + 1, m); p(x, y + 2, m)


def retrato(r, foto):
    """O busto inteiro em 64 x 64, olhando para a esquerda (o jogo espelha o do Time A)."""
    return reduzir(foto, (0, 0, 256, 256), 64, not r["espelha"])


def no_retrato(r, x, y):
    """Leva um ponto da cabeça do lutador para o retrato de 64 x 64."""
    x0, y0, x1, _ = r["caixa"]
    p = (x1 - x0) / r["larg"]
    fx = x1 - (x + 0.5) * p if r["espelha"] else 256 - (x0 + (x + 0.5) * p)
    return [round(fx / 4), round((y0 + (y + 0.5) * p) / 4)]


def folha_de_teste(tudo, arq):
    z = 6
    W = Image.new("RGB", (len(tudo) * 200, 5 * 230 + 200), (120, 160, 140))
    for i, (_, d) in enumerate(tudo.items()):
        for j, e in enumerate(EXPRESSOES):
            t = Image.fromarray(d[e]); t = t.resize((t.width * z, t.height * z), 0)
            W.paste(t, (i * 200 + 4, j * 230 + 4), t)
        t = Image.fromarray(d["retrato"]).resize((192, 192), 0)
        W.paste(t, (i * 200 + 4, 5 * 230), t)
    W.save(arq)


LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"


def exportar(tudo, infos):
    """Escreve src/rostos.js: uma paleta por marido e cada desenho como linhas de letras ('.' = vazio)."""
    linhas = []
    for nome, d in tudo.items():
        pal = {}

        def texto(a):
            out = []
            for lin in a:
                s = ""
                for c in lin:
                    if not c[3]:
                        s += "."
                        continue
                    k = "%02x%02x%02x" % tuple(int(v) for v in c[:3])
                    if k not in pal:
                        pal[k] = LETRAS[len(pal)]
                    s += pal[k]
                out.append(s)
            return out
        desenhos = {e: texto(a) for e, a in d.items()}
        r = ROSTOS[nome]
        cara = ",\n".join("      %s: '%s'" % (e, "/".join(desenhos[e])) for e in EXPRESSOES)
        linhas.append("  %s: {\n    pele: '#%02x%02x%02x', pelo: '#%02x%02x%02x', nuca: [%d, %d], olhos: %s, boca: %s,\n    cores: '%s',\n    caras: {\n%s,\n    },\n    retrato: '%s',\n  }," % (
            nome, *infos[nome]["pele"], *infos[nome]["pelo"], *r["nuca"],
            no_retrato(r, (r["perto"][0] + r["longe"][0] + r["longe"][1] - 1) / 2, r["olho"] + 1), no_retrato(r, (r["boca"][0] + r["boca"][1]) / 2, r["boca"][2] + 1), " ".join(pal), cara, "/".join(desenhos["retrato"])))
    with open(os.path.join(RAIZ, "src", "rostos.js"), "w", encoding="utf-8") as f:
        f.write("""// GERADO por tools/rostos.py a partir dos retratos de fotos/: não edite à mão.
// Os rostos desenhados dos maridos. visual.rosto escolhe um deles (src/bonecos.js e src/lutadores.js
// usam). Cada desenho é uma lista de linhas separadas por '/'; cada letra é uma cor de `cores`
// (A = a primeira) e '.' é vazio. nuca: onde a cabeça encaixa no pescoço do lutador; olhos e boca:
// onde ficam no retrato (o Duelo põe óculos, brilho e comida ali).
(function (root) {
  root.Rostos = {
""" + "\n".join("  " + x.replace("\n", "\n  ") for x in linhas) + """
  };
})(typeof window !== 'undefined' ? window : globalThis);
""")


def main():
    tudo, infos = {}, {}
    for nome, r in ROSTOS.items():
        foto = ajustar(abrir(r["foto"]), r)
        tudo[nome], infos[nome] = caras(nome, r, foto)
        tudo[nome]["retrato"] = retrato(r, foto)
        print(nome, infos[nome], tudo[nome]["normal"].shape)
    exportar(tudo, infos)
    if "--teste" in sys.argv:
        folha_de_teste(tudo, sys.argv[sys.argv.index("--teste") + 1])


if __name__ == "__main__":
    main()

"""Itens dos golpes do Duelo dos Maridos (16x16).

Rodar:  python3 tools/duelo_itens.py   (gera assets/duelo_*.png)
"""
import make_assets as M

W = (255, 255, 255, 255)


def fusca(d):  # fusquinha azul
    d.chord([2, 3, 14, 14], 180, 360, fill=(60, 110, 210, 255))
    d.rectangle([1, 8, 15, 11], fill=(60, 110, 210, 255))
    d.polygon([(5, 4), (8, 4), (8, 8), (4, 8)], fill=(170, 220, 250, 255))
    d.polygon([(9, 4), (11, 4), (12, 8), (9, 8)], fill=(170, 220, 250, 255))
    for cx in (4, 12):
        d.ellipse([cx - 2, 10, cx + 2, 14], fill=(30, 30, 36, 255))
        d.point([(cx, 12)], fill=(180, 180, 190, 255))
    d.point([(14, 9)], fill=(255, 230, 120, 255))


def gravata(d):  # gravata-borboleta vermelha
    d.polygon([(1, 4), (7, 7), (7, 9), (1, 12)], fill=(220, 40, 50, 255))
    d.polygon([(15, 4), (9, 7), (9, 9), (15, 12)], fill=(220, 40, 50, 255))
    d.rectangle([6, 6, 10, 10], fill=(170, 24, 36, 255))
    d.line([(2, 6), (4, 7)], fill=(255, 120, 120, 255))


def relogio(d):  # despertador
    d.ellipse([2, 3, 14, 15], fill=(240, 200, 60, 255))
    d.ellipse([4, 5, 12, 13], fill=W)
    d.line([(8, 9), (8, 6)], fill=(30, 30, 40, 255))
    d.line([(8, 9), (10, 10)], fill=(30, 30, 40, 255))
    d.ellipse([1, 1, 5, 5], fill=(220, 60, 60, 255))
    d.ellipse([11, 1, 15, 5], fill=(220, 60, 60, 255))


def chocolate(d):  # barra mordida
    d.rectangle([3, 2, 13, 14], fill=(96, 52, 30, 255))
    for x in (3, 8):
        for y in (2, 6, 10):
            d.rectangle([x + 1, y + 1, x + 3, y + 2], fill=(130, 74, 44, 255))
    d.rectangle([3, 9, 13, 14], fill=(210, 40, 60, 255))  # embalagem
    d.line([(4, 11), (12, 11)], fill=(255, 220, 120, 255))
    d.ellipse([10, 0, 15, 4], fill=(0, 0, 0, 0))  # mordida


def notebook(d):
    d.rectangle([3, 2, 13, 10], fill=(60, 64, 76, 255))
    d.rectangle([4, 3, 12, 9], fill=(120, 200, 255, 255))
    d.line([(5, 5), (9, 5)], fill=W)
    d.line([(5, 7), (11, 7)], fill=W)
    d.polygon([(1, 11), (15, 11), (14, 14), (2, 14)], fill=(150, 156, 170, 255))


def panela(d):
    d.rectangle([3, 6, 12, 13], fill=(170, 176, 190, 255))
    d.rectangle([2, 5, 13, 6], fill=(120, 126, 140, 255))
    d.line([(13, 8), (15, 7)], fill=(40, 40, 46, 255), width=2)
    d.line([(4, 8), (4, 12)], fill=(220, 226, 236, 255))
    d.point([(6, 2), (8, 3), (10, 2)], fill=(230, 230, 240, 255))  # vapor


def pipa(d):  # kite de kitesurf (arco)
    d.chord([0, 1, 16, 13], 180, 360, fill=(255, 90, 60, 255))
    d.chord([3, 4, 13, 12], 180, 360, fill=(0, 0, 0, 0))
    d.line([(2, 6), (14, 6)], fill=(255, 210, 60, 255))
    d.line([(1, 7), (8, 15)], fill=(240, 240, 240, 255))
    d.line([(15, 7), (8, 15)], fill=(240, 240, 240, 255))


def pizza(d):  # fatia
    d.polygon([(2, 2), (14, 2), (8, 15)], fill=(250, 200, 80, 255))
    d.rectangle([2, 1, 14, 3], fill=(190, 120, 50, 255))
    for x, y in [(6, 5), (10, 6), (8, 9)]:
        d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(200, 40, 40, 255))
    d.point([(5, 7), (11, 4)], fill=(80, 150, 60, 255))


def skate(d):  # skate de lado, com rodinhas
    d.polygon([(1, 7), (3, 9), (13, 9), (15, 7), (14, 10), (2, 10)], fill=(150, 96, 50, 255))
    d.rectangle([3, 8, 13, 9], fill=(40, 36, 40, 255))  # lixa
    d.line([(5, 10), (5, 11)], fill=(170, 176, 190, 255))
    d.line([(11, 10), (11, 11)], fill=(170, 176, 190, 255))
    for cx in (4, 6, 10, 12):
        d.ellipse([cx - 1, 11, cx + 1, 13], fill=(240, 220, 120, 255))


def carta(cor):  # carta de Magic, verso com moldura da cor
    def f(d):
        d.rectangle([3, 1, 12, 14], fill=(40, 30, 24, 255))
        d.rectangle([4, 2, 11, 13], fill=cor)
        d.rectangle([5, 4, 10, 8], fill=(240, 230, 200, 255))
        d.ellipse([6, 5, 9, 8], fill=cor)
        d.line([(5, 10), (10, 10)], fill=(240, 230, 200, 255))
        d.line([(5, 12), (9, 12)], fill=(240, 230, 200, 255))
    return f


def ramen(d):  # tigela com macarrão, ovo e hashi
    d.line([(9, 1), (14, 6)], fill=(200, 150, 90, 255))
    d.line([(11, 0), (15, 5)], fill=(200, 150, 90, 255))
    d.chord([1, 3, 15, 15], 0, 180, fill=(200, 40, 40, 255))
    d.rectangle([2, 8, 14, 9], fill=(250, 220, 130, 255))  # caldo
    d.line([(3, 8), (6, 7)], fill=(255, 240, 180, 255))
    d.ellipse([8, 6, 11, 9], fill=W)  # ovo
    d.point([(9, 7)], fill=(250, 170, 40, 255))
    d.line([(4, 12), (12, 12)], fill=(250, 250, 250, 255))


def oculos(d):  # óculos com reflexo
    P = (26, 24, 34, 255)
    for x in (1, 9):
        d.rectangle([x, 5, x + 5, 10], fill=(120, 190, 250, 255), outline=P)
        d.line([(x + 1, 9), (x + 3, 6)], fill=W)
        d.point([(x + 4, 6)], fill=(255, 250, 170, 255))
    d.line([(6, 6), (9, 6)], fill=P)


def camisa_neon(d):
    N, S2 = (190, 255, 60, 255), (130, 200, 30, 255)
    d.polygon([(5, 2), (10, 2), (15, 5), (13, 8), (11, 7), (11, 14), (4, 14), (4, 7), (2, 8), (0, 5)], fill=N)
    d.line([(6, 2), (7, 4), (8, 4), (9, 2)], fill=S2)
    d.line([(5, 13), (10, 13)], fill=S2)
    d.line([(6, 6), (6, 11)], fill=(236, 255, 170, 255))


def capacete(d):  # capacete de obra
    A, A2 = (250, 196, 40, 255), (206, 146, 20, 255)
    d.chord([2, 2, 13, 17], 180, 360, fill=A)
    d.rectangle([1, 10, 15, 11], fill=A2)
    d.rectangle([7, 1, 8, 9], fill=(255, 226, 120, 255))
    d.line([(4, 6), (4, 8)], fill=(255, 240, 180, 255))
    d.line([(11, 6), (12, 9)], fill=A2)


def garrafa(d):  # garrafa verde, sem marca
    V, V2 = (40, 140, 60, 255), (24, 96, 44, 255)
    d.rectangle([7, 1, 8, 5], fill=V)
    d.rectangle([7, 0, 8, 1], fill=(230, 210, 120, 255))
    d.polygon([(7, 4), (8, 4), (10, 7), (10, 14), (5, 14), (5, 7)], fill=V)
    d.line([(10, 7), (10, 14)], fill=V2)
    d.rectangle([5, 9, 10, 11], fill=(240, 240, 230, 255))
    d.line([(6, 7), (6, 8)], fill=(160, 230, 170, 255))


def prancha(d):  # prancha de surfe
    d.polygon([(8, 0), (10, 3), (11, 8), (10, 13), (8, 15), (7, 15), (5, 13), (4, 8), (5, 3), (7, 0)], fill=(252, 242, 230, 255))
    d.line([(8, 1), (7, 14)], fill=(11, 156, 142, 255), width=2)
    d.line([(10, 5), (10, 11)], fill=(214, 200, 186, 255))


def volei(d):  # bola de vôlei
    d.ellipse([1, 1, 14, 14], fill=(250, 200, 40, 255))
    d.pieslice([1, 1, 14, 14], 200, 270, fill=(50, 90, 190, 255))
    d.pieslice([1, 1, 14, 14], 20, 90, fill=(50, 90, 190, 255))
    d.arc([-4, 4, 11, 19], 270, 360, fill=W)
    d.arc([4, -4, 19, 11], 90, 180, fill=W)
    d.point([(4, 4), (5, 3)], fill=W)


if __name__ == "__main__":
    for nome, f in [("fusca", fusca), ("gravata", gravata), ("relogio", relogio), ("chocolate", chocolate),
                    ("notebook", notebook), ("panela", panela), ("pipa", pipa), ("pizza", pizza),
                    ("skate", skate), ("carta_vermelha", carta((200, 50, 40, 255))),
                    ("carta_azul", carta((50, 100, 210, 255))), ("carta_verde", carta((50, 150, 70, 255))),
                    ("ramen", ramen), ("oculos", oculos), ("camisa_neon", camisa_neon), ("capacete", capacete),
                    ("garrafa", garrafa), ("prancha", prancha), ("volei", volei)]:
        M.icon("duelo_" + nome, f)
    print("ok")

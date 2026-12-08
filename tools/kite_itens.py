"""Peças da Corrida de Kite (16x16).

Rodar:  python3 tools/kite_itens.py   (gera assets/kite_*.png)
"""
import make_assets as M


def agua_viva(d):
    d.chord([2, 1, 14, 13], 180, 360, fill=(236, 120, 220, 230))
    d.chord([4, 3, 12, 11], 180, 360, fill=(255, 190, 245, 230))
    d.point([(5, 4), (6, 3)], fill=(255, 255, 255, 255))
    for x in (4, 7, 10, 12):
        d.line([(x, 7), (x - 1, 10), (x, 13), (x - 1, 15)], fill=(200, 90, 210, 220))


def boia(d):
    d.ellipse([2, 3, 14, 15], fill=(255, 120, 30, 255))
    d.rectangle([2, 8, 14, 10], fill=(255, 255, 255, 255))
    d.line([(8, 0), (8, 4)], fill=(60, 60, 70, 255))
    d.polygon([(8, 0), (12, 1), (8, 3)], fill=(240, 40, 50, 255))
    d.point([(5, 5)], fill=(255, 210, 160, 255))


def pipa(d):  # pipa clara, pintada na cor do time no jogo
    d.chord([0, 1, 16, 14], 180, 360, fill=(250, 250, 250, 255))
    d.chord([3, 4, 13, 13], 180, 360, fill=(0, 0, 0, 0))
    d.line([(2, 6), (14, 6)], fill=(200, 200, 200, 255))


def palmeira(d):
    d.line([(8, 15), (9, 10), (8, 6)], fill=(140, 96, 52, 255), width=2)
    for (a, b) in [((8, 6), (2, 4)), ((8, 6), (14, 4)), ((8, 6), (3, 9)), ((8, 6), (13, 9)), ((8, 6), (8, 1))]:
        d.line([a, b], fill=(60, 160, 70, 255), width=2)
    d.point([(7, 7), (9, 7)], fill=(110, 70, 40, 255))


def pedra(d):  # pedra dos paredões da pista, como as do Pokémon (o contorno escuro vem do make_assets)
    d.ellipse([1, 3, 14, 14], fill=(96, 92, 106, 255))
    d.ellipse([1, 2, 14, 11], fill=(146, 142, 156, 255))
    d.ellipse([3, 3, 9, 7], fill=(186, 182, 196, 255))
    d.point([(4, 4), (5, 4), (4, 5)], fill=(236, 234, 242, 255))
    d.line([(9, 8), (11, 10), (11, 12)], fill=(78, 74, 88, 255))
    d.line([(4, 10), (6, 11)], fill=(78, 74, 88, 255))
    d.line([(3, 14), (12, 14)], fill=(220, 240, 255, 200))  # espuma na base


if __name__ == "__main__":
    for nome, f in [("agua_viva", agua_viva), ("boia", boia), ("pipa", pipa), ("palmeira", palmeira), ("pedra", pedra)]:
        M.icon("kite_" + nome, f)
    print("ok")

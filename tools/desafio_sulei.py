"""Desafio do Sulei (16x16): a caixinha de Toddynho perdida e a geladeira vazia.

Rodar:  python3 tools/desafio_sulei.py
"""
import make_assets as M


def draw_caixinha(d):
    d.line([(10, 3), (11, 0), (13, 0)], fill=(250, 250, 250, 255))  # canudo
    d.rectangle([3, 3, 11, 15], fill=(110, 58, 34, 255))
    d.polygon([(11, 3), (13, 5), (13, 14), (11, 15)], fill=(78, 40, 24, 255))  # lateral
    d.rectangle([3, 5, 11, 8], fill=(210, 40, 44, 255))  # faixa vermelha
    d.line([(4, 6), (10, 6)], fill=(255, 255, 255, 255))
    d.line([(7, 6), (7, 7)], fill=(255, 255, 255, 255))
    d.ellipse([5, 10, 9, 14], fill=(236, 176, 100, 255))  # chocolate


def draw_geladeira(d):
    d.rectangle([3, 0, 12, 15], fill=(226, 232, 240, 255), outline=(130, 144, 166, 255))
    d.line([(3, 5), (12, 5)], fill=(130, 144, 166, 255))
    d.rectangle([5, 7, 10, 13], fill=(40, 52, 78, 255))  # porta aberta: vazia
    d.line([(5, 10), (10, 10)], fill=(150, 200, 230, 255))
    d.line([(11, 2), (11, 3)], fill=(90, 100, 120, 255))


if __name__ == "__main__":
    M.icon("toddynho", draw_caixinha)
    M.icon("geladeira", draw_geladeira)
    print("ok")

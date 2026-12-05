"""Obstáculo do Matheus (16x16): pano de chão encardido no meio das roupas limpas.

Rodar:  python3 tools/obstaculo_matheus.py   (gera assets/pano.png)
"""
import make_assets as M


def draw_pano(d):
    # roupas limpas emboladas (camiseta azul e branca) com o pano de chão cinza por cima
    d.ellipse([0, 9, 15, 15], fill=(120, 170, 230, 255), outline=(70, 110, 170, 255))
    d.ellipse([1, 6, 9, 12], fill=(245, 245, 250, 255), outline=(170, 175, 190, 255))
    d.polygon([(6, 3), (13, 2), (15, 9), (8, 11)], fill=(120, 115, 105, 255))  # pano de chão
    d.line([(7, 5), (13, 4)], fill=(85, 80, 72, 255))
    d.line([(8, 8), (14, 7)], fill=(85, 80, 72, 255))
    d.point([(3, 10), (5, 8), (11, 12), (2, 13)], fill=(140, 120, 90, 255))  # manchas na roupa
    d.point([(1, 3), (4, 1), (3, 5)], fill=(220, 240, 255, 255))  # bolhas de sabão


if __name__ == "__main__":
    M.icon("pano", draw_pano)
    print("assets/pano.png")

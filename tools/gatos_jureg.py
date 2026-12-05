"""Desafio do Jureg (16x16): os três gatos e o portão.

Rodar:  python3 tools/gatos_jureg.py
"""
import make_assets as M


def gato(pelo, listra, olho, barriga=None):
    def draw(d):
        d.polygon([(3, 7), (3, 1), (7, 4)], fill=pelo)  # orelhas
        d.polygon([(12, 7), (12, 1), (8, 4)], fill=pelo)
        d.ellipse([3, 3, 12, 10], fill=pelo)  # cabeça
        d.ellipse([4, 9, 11, 15], fill=pelo)  # corpo
        d.line([(11, 14), (14, 13), (14, 8)], fill=pelo, width=2)  # rabo
        if barriga:
            d.ellipse([6, 10, 9, 14], fill=barriga)
        if listra:
            d.line([(7, 3), (7, 5)], fill=listra)
            d.line([(9, 3), (9, 4)], fill=listra)
            d.line([(4, 11), (5, 11)], fill=listra)
            d.line([(10, 12), (11, 12)], fill=listra)
            d.point([(14, 10), (3, 8), (12, 8)], fill=listra)
        d.point([(5, 6), (6, 6), (9, 6), (10, 6)], fill=olho)
        d.point([(7, 8), (8, 8)], fill=(240, 140, 160, 255))  # focinho
    return draw


def draw_portao(d):
    for x in (1, 4, 7, 10, 13):
        d.rectangle([x, 3, x + 1, 15], fill=(166, 110, 62, 255))
        d.point([(x, 2), (x + 1, 2)], fill=(206, 150, 96, 255))
    d.rectangle([0, 6, 15, 7], fill=(120, 76, 42, 255))
    d.rectangle([0, 11, 15, 12], fill=(120, 76, 42, 255))
    d.rectangle([7, 8, 8, 10], fill=(240, 200, 70, 255))  # cadeado


if __name__ == "__main__":
    M.icon("gato_preto", gato((34, 30, 40, 255), None, (250, 220, 60, 255)))
    M.icon("gato_laranja", gato((236, 142, 50, 255), (166, 82, 24, 255), (60, 140, 60, 255), (252, 226, 190, 255)))
    M.icon("gato_cinza", gato((176, 178, 190, 255), None, (60, 110, 190, 255), (250, 250, 250, 255)))
    M.icon("portao", draw_portao)
    print("ok")

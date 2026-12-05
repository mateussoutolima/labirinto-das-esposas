"""Desafio do Kitcao (16x16): as duas "ratazanas", Shiva e Buda.

Rodar:  python3 tools/cachorros_kitcao.py
"""
import make_assets as M


def cachorro(pelo, orelha, focinho):
    def draw(d):
        d.ellipse([4, 9, 11, 15], fill=pelo)  # corpo
        d.line([(11, 13), (14, 9)], fill=pelo, width=2)  # rabo
        d.ellipse([3, 2, 12, 11], fill=pelo)  # cabeça
        d.ellipse([1, 3, 4, 10], fill=orelha)  # orelhas caídas
        d.ellipse([11, 3, 14, 10], fill=orelha)
        d.ellipse([5, 7, 10, 11], fill=focinho)
        d.point([(5, 5), (6, 5), (9, 5), (10, 5)], fill=(30, 22, 20, 255))
        d.point([(7, 8), (8, 8)], fill=(30, 22, 20, 255))  # nariz
        d.point([(7, 11), (8, 11)], fill=(240, 120, 140, 255))  # língua
        d.point([(5, 15), (6, 15), (9, 15), (10, 15)], fill=focinho)  # patas
    return draw


if __name__ == "__main__":
    M.icon("shiva", cachorro((214, 150, 82, 255), (160, 100, 52, 255), (246, 222, 188, 255)))
    M.icon("buda", cachorro((236, 232, 224, 255), (120, 82, 58, 255), (255, 252, 246, 255)))
    print("ok")

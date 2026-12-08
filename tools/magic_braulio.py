"""Obstáculo do Braulio (16x16): a mesa de Magic e as três cartas que faltam no baralho.

Rodar:  python3 tools/magic_braulio.py   (gera assets/magic_mesa.png e assets/magic_carta_*.png)
"""
import make_assets as M
from duelo_itens import carta


def draw_mesa(d):
    # mesinha de jogo com o baralho incompleto e cartas viradas
    d.rectangle([1, 6, 14, 10], fill=(120, 80, 50, 255))  # tampo
    d.line([(1, 6), (14, 6)], fill=(160, 112, 72, 255))
    d.rectangle([2, 11, 3, 15], fill=(90, 58, 36, 255))  # pés
    d.rectangle([12, 11, 13, 15], fill=(90, 58, 36, 255))
    d.rectangle([3, 3, 6, 7], fill=(40, 30, 24, 255))  # baralho
    d.rectangle([4, 2, 7, 6], fill=(150, 100, 60, 255))
    d.point([(5, 4)], fill=(240, 230, 200, 255))
    for x, cor in ((9, (200, 50, 40, 255)), (11, (50, 100, 210, 255))):  # cartas na mesa
        d.rectangle([x, 4, x + 2, 7], fill=(240, 230, 200, 255))
        d.point([(x + 1, 5)], fill=cor)
    d.point([(14, 2), (15, 3)], fill=(255, 230, 120, 255))  # brilho


if __name__ == "__main__":
    M.icon("magic_mesa", draw_mesa)
    for nome, cor in (("vermelha", (200, 50, 40, 255)), ("azul", (50, 100, 210, 255)), ("verde", (50, 150, 70, 255))):
        M.icon(f"magic_carta_{nome}", carta(cor))
    print("assets/magic_mesa.png e assets/magic_carta_*.png")

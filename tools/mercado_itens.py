"""Produtos do Mercado (16x16).

Rodar:  python3 tools/mercado_itens.py   (gera assets/merc_*.png)
"""
import make_assets as M

W = (255, 255, 255, 255)
T = (0, 0, 0, 0)
ESC = (40, 36, 44, 255)


# ---------- Hortifrúti ----------

def banana(d):
    d.polygon([(2, 3), (3, 8), (6, 11), (10, 12), (13, 11), (14, 9), (11, 9), (7, 8), (5, 6), (4, 3)],
              fill=(250, 215, 40, 255))
    d.line([(4, 7), (6, 9), (10, 10)], fill=(255, 245, 150, 255))
    d.point([(5, 10), (9, 11)], fill=(220, 170, 20, 255))
    d.rectangle([2, 1, 3, 2], fill=(110, 80, 30, 255))  # cabinho
    d.point([(14, 10)], fill=(110, 80, 30, 255))


def maca(d):
    d.ellipse([2, 4, 14, 15], fill=(220, 30, 40, 255))
    d.point([(8, 4)], fill=T)
    d.line([(8, 5), (8, 2)], fill=(110, 70, 30, 255))
    d.polygon([(9, 3), (12, 1), (13, 2), (10, 4)], fill=(70, 180, 60, 255))
    d.rectangle([4, 7, 5, 8], fill=(255, 140, 140, 255))


def tomate(d):
    d.ellipse([1, 4, 15, 15], fill=(240, 60, 40, 255))
    d.polygon([(8, 3), (5, 5), (7, 6), (8, 5), (9, 6), (11, 5)], fill=(50, 160, 50, 255))
    d.line([(8, 2), (8, 4)], fill=(50, 140, 50, 255))
    d.rectangle([4, 7, 5, 8], fill=(255, 160, 140, 255))


def alface(d):
    d.ellipse([1, 3, 15, 15], fill=(90, 190, 60, 255))
    d.ellipse([4, 5, 12, 13], fill=(150, 225, 90, 255))
    d.ellipse([6, 7, 10, 11], fill=(200, 245, 140, 255))
    d.line([(8, 4), (8, 14)], fill=(220, 250, 190, 255))
    d.point([(2, 6), (14, 6), (3, 12), (13, 12)], fill=(60, 150, 40, 255))


def cenoura(d):
    d.polygon([(4, 5), (8, 3), (12, 13), (11, 14)], fill=(250, 130, 30, 255))
    d.point([(6, 6), (8, 8), (10, 11)], fill=(200, 90, 20, 255))
    d.line([(5, 4), (2, 1)], fill=(60, 170, 60, 255), width=2)
    d.line([(6, 3), (6, 1)], fill=(60, 170, 60, 255), width=2)
    d.line([(7, 3), (10, 1)], fill=(80, 190, 70, 255))


def melancia(d):
    d.chord([1, -5, 15, 13], 0, 180, fill=(50, 150, 50, 255))
    d.chord([2, -4, 14, 11], 0, 180, fill=(240, 245, 200, 255))
    d.chord([3, -3, 13, 10], 0, 180, fill=(240, 50, 70, 255))
    d.point([(5, 6), (8, 8), (11, 6), (7, 5), (9, 5)], fill=ESC)


# ---------- Padaria ----------

def pao(d):
    d.ellipse([1, 5, 15, 13], fill=(220, 150, 60, 255))
    d.ellipse([3, 6, 13, 11], fill=(240, 180, 80, 255))
    d.line([(4, 9), (12, 7)], fill=(255, 230, 170, 255), width=2)  # pestana
    d.line([(4, 12), (12, 12)], fill=(180, 110, 40, 255))


def bolo(d):  # fatia de bolo com morango
    d.polygon([(1, 7), (12, 4), (14, 7), (14, 14), (1, 14)], fill=(150, 90, 50, 255))
    d.polygon([(1, 7), (12, 4), (14, 7)], fill=(255, 190, 210, 255))
    d.line([(1, 8), (14, 8)], fill=(255, 190, 210, 255))
    d.line([(1, 11), (14, 11)], fill=(255, 230, 240, 255))
    d.ellipse([9, 1, 13, 5], fill=(230, 30, 50, 255))
    d.point([(11, 1)], fill=(60, 170, 60, 255))


def croissant(d):
    d.chord([1, 3, 15, 17], 180, 360, fill=(230, 160, 60, 255))
    d.chord([5, 9, 11, 15], 180, 360, fill=T)
    for x in (5, 8, 11):
        d.line([(x, 4), (x - 1, 8)], fill=(180, 110, 40, 255))
    d.point([(6, 5), (9, 5)], fill=(255, 220, 140, 255))


# ---------- Açougue ----------

def carne(d):
    d.ellipse([1, 3, 15, 14], fill=(255, 240, 225, 255))  # gordura
    d.ellipse([2, 4, 14, 12], fill=(200, 30, 40, 255))
    d.ellipse([8, 5, 11, 8], fill=(240, 90, 100, 255))
    d.ellipse([4, 8, 6, 10], fill=(255, 220, 210, 255))  # osso


def frango(d):  # coxa assada
    d.ellipse([1, 1, 11, 11], fill=(200, 120, 40, 255))
    d.ellipse([3, 2, 8, 6], fill=(240, 170, 80, 255))
    d.line([(9, 9), (12, 12)], fill=(250, 245, 230, 255), width=2)
    d.ellipse([11, 11, 14, 14], fill=(250, 245, 230, 255))
    d.ellipse([12, 10, 14, 12], fill=(250, 245, 230, 255))


def peixe(d):
    d.ellipse([1, 4, 12, 12], fill=(80, 150, 220, 255))
    d.polygon([(11, 8), (15, 4), (15, 12)], fill=(60, 120, 200, 255))
    d.chord([2, 8, 11, 12], 0, 180, fill=(190, 225, 250, 255))
    d.point([(4, 7)], fill=ESC)
    d.point([(5, 6)], fill=W)
    d.line([(7, 6), (8, 9)], fill=(50, 110, 190, 255))


# ---------- Laticínios ----------

def leite(d):  # caixinha branca e azul
    d.rectangle([3, 5, 12, 14], fill=W)
    d.polygon([(3, 5), (5, 2), (10, 2), (12, 5)], fill=(230, 235, 245, 255))
    d.rectangle([6, 1, 9, 2], fill=(60, 110, 220, 255))
    d.rectangle([3, 9, 12, 12], fill=(60, 110, 220, 255))
    d.ellipse([6, 9, 9, 12], fill=W)  # gota


def queijo(d):
    d.polygon([(1, 8), (14, 3), (14, 13), (1, 13)], fill=(255, 210, 50, 255))
    d.polygon([(1, 8), (14, 3), (14, 6), (1, 9)], fill=(255, 235, 120, 255))
    for x, y in [(4, 10), (9, 9), (11, 12), (12, 7)]:
        d.rectangle([x, y, x + 1, y + 1], fill=(220, 160, 20, 255))


def iogurte(d):  # copinho com tampa rosa
    d.polygon([(3, 4), (12, 4), (11, 14), (4, 14)], fill=W)
    d.rectangle([2, 2, 13, 4], fill=(240, 80, 150, 255))
    d.rectangle([4, 7, 11, 10], fill=(255, 150, 190, 255))
    d.polygon([(6, 8), (9, 8), (8, 11), (7, 11)], fill=(220, 40, 70, 255))  # morango
    d.point([(7, 7), (8, 7)], fill=(60, 170, 60, 255))


def ovos(d):  # caixa com 3 ovos
    for x, y, c in [(1, 2, (250, 240, 225, 255)), (6, 1, (235, 190, 140, 255)), (11, 2, (250, 240, 225, 255))]:
        d.ellipse([x, y, x + 3, y + 7], fill=c)
        d.point([(x + 1, y + 2)], fill=W)
        d.point([(x + 2, y + 5)], fill=(210, 170, 120, 255))
    d.polygon([(1, 8), (15, 8), (14, 14), (2, 14)], fill=(150, 200, 230, 255))  # caixa
    for x in (3, 8, 12):
        d.point([(x, 10), (x + 1, 10)], fill=(100, 150, 200, 255))
    d.line([(2, 12), (13, 12)], fill=(100, 150, 200, 255))


# ---------- Congelados ----------

def sorvete(d):  # casquinha
    d.polygon([(4, 8), (12, 8), (8, 15)], fill=(220, 160, 80, 255))
    d.line([(6, 9), (9, 13)], fill=(180, 120, 50, 255))
    d.line([(10, 9), (7, 13)], fill=(180, 120, 50, 255))
    d.ellipse([3, 4, 13, 10], fill=(255, 150, 190, 255))
    d.ellipse([5, 1, 11, 7], fill=(120, 70, 40, 255))
    d.point([(7, 2), (5, 6)], fill=W)
    d.ellipse([7, 0, 9, 2], fill=(230, 30, 50, 255))


def pizza(d):  # caixa aberta com a pizza
    d.rectangle([1, 2, 14, 6], fill=(180, 130, 80, 255))  # tampa
    d.line([(3, 4), (12, 4)], fill=(220, 50, 40, 255))
    d.rectangle([1, 7, 14, 14], fill=(210, 160, 100, 255))
    d.ellipse([2, 7, 13, 14], fill=(240, 180, 70, 255))
    d.ellipse([3, 8, 12, 13], fill=(240, 80, 50, 255))
    for x, y in [(5, 9), (9, 10), (6, 11)]:
        d.point([(x, y), (x + 1, y)], fill=(255, 230, 120, 255))
    d.point([(9, 12), (5, 9)], fill=(150, 30, 30, 255))


def lasanha(d):  # travessa com camadas
    d.rectangle([1, 5, 14, 13], fill=(200, 200, 210, 255))
    d.rectangle([2, 5, 13, 11], fill=(250, 200, 80, 255))
    d.line([(2, 7), (13, 7)], fill=(210, 60, 40, 255))
    d.line([(2, 9), (13, 9)], fill=(210, 60, 40, 255))
    d.rectangle([2, 4, 13, 5], fill=(255, 235, 140, 255))
    d.point([(4, 4), (8, 3), (11, 4)], fill=(230, 140, 40, 255))
    d.point([(1, 4), (14, 4)], fill=(160, 160, 170, 255))


# ---------- Mercearia ----------

def arroz(d):  # pacote branco e azul
    d.rectangle([3, 1, 12, 14], fill=W)
    d.rectangle([3, 5, 12, 10], fill=(40, 90, 200, 255))
    for x, y in [(5, 7), (8, 6), (10, 8), (6, 9)]:
        d.point([(x, y)], fill=W)
    d.line([(3, 1), (12, 1)], fill=(200, 200, 210, 255))
    d.point([(5, 12), (8, 13), (10, 12)], fill=(220, 220, 230, 255))


def feijao(d):  # saco transparente com feijão preto
    d.rectangle([3, 2, 12, 14], fill=(240, 235, 225, 255))  # saco transparente
    for x, y in [(4, 8), (7, 9), (10, 8), (5, 11), (8, 12), (11, 11), (4, 13), (9, 10)]:
        d.rectangle([x, y, x + 1, y + 1], fill=(60, 30, 30, 255))
        d.point([(x, y)], fill=(130, 70, 60, 255))
    d.rectangle([3, 1, 12, 2], fill=(230, 40, 40, 255))
    d.rectangle([3, 3, 12, 6], fill=(250, 200, 30, 255))  # rótulo
    d.line([(5, 4), (10, 4)], fill=(200, 40, 40, 255))


def macarrao(d):  # pacote com espaguete
    d.polygon([(3, 1), (12, 1), (13, 14), (2, 14)], fill=(40, 100, 200, 255))
    d.rectangle([4, 3, 11, 12], fill=(250, 220, 90, 255))
    for x in (5, 7, 9):
        d.line([(x, 3), (x, 12)], fill=(220, 170, 40, 255))
    d.rectangle([2, 7, 13, 8], fill=(230, 40, 40, 255))


# ---------- Matinais ----------

def cafe(d):  # pacote a vácuo vermelho
    d.rectangle([3, 2, 12, 14], fill=(200, 30, 30, 255))
    d.rectangle([3, 2, 12, 3], fill=(140, 20, 20, 255))
    d.ellipse([5, 6, 10, 12], fill=(100, 55, 30, 255))  # grão
    d.line([(7, 7), (8, 11)], fill=(60, 30, 15, 255))
    d.point([(4, 5)], fill=(255, 220, 80, 255))


def cereal(d):  # caixa com tigela
    d.rectangle([2, 1, 13, 14], fill=(250, 200, 40, 255))
    d.rectangle([3, 2, 12, 4], fill=(230, 40, 40, 255))
    d.chord([3, 6, 12, 14], 0, 180, fill=(80, 140, 230, 255))
    d.rectangle([4, 9, 11, 10], fill=W)
    for x in (5, 7, 9):
        d.point([(x, 8)], fill=(230, 140, 40, 255))


def biscoito(d):  # pacote com biscoitos redondos
    d.rectangle([1, 4, 14, 12], fill=(60, 160, 220, 255))
    d.line([(1, 3), (1, 13)], fill=(40, 110, 170, 255), width=1)
    d.line([(14, 3), (14, 13)], fill=(40, 110, 170, 255), width=1)
    for x in (3, 8):
        d.ellipse([x, 5, x + 5, 10], fill=(220, 160, 80, 255))
        d.point([(x + 2, 7), (x + 3, 8)], fill=(110, 60, 30, 255))


# ---------- Doces ----------

def chocolate(d):  # barra meio aberta
    d.rectangle([2, 2, 13, 14], fill=(100, 55, 30, 255))
    for x in (3, 8):
        for y in (3, 6):
            d.rectangle([x, y, x + 3, y + 1], fill=(140, 80, 45, 255))
    d.rectangle([2, 9, 13, 14], fill=(140, 50, 200, 255))  # embalagem
    d.line([(4, 11), (11, 11)], fill=(255, 220, 120, 255))


def salgadinho(d):  # saquinho
    d.polygon([(3, 2), (12, 2), (13, 14), (2, 14)], fill=(240, 60, 40, 255))
    d.line([(3, 2), (12, 2)], fill=(250, 200, 40, 255))
    d.line([(2, 14), (13, 14)], fill=(250, 200, 40, 255))
    d.polygon([(5, 6), (10, 5), (9, 10), (6, 10)], fill=(255, 210, 60, 255))
    d.point([(7, 7), (8, 8)], fill=(230, 150, 30, 255))


def bala(d):  # bala embrulhada
    d.ellipse([4, 5, 11, 11], fill=(240, 50, 120, 255))
    d.polygon([(4, 8), (1, 4), (1, 12)], fill=(255, 150, 200, 255))
    d.polygon([(11, 8), (14, 4), (14, 12)], fill=(255, 150, 200, 255))
    d.line([(6, 6), (9, 10)], fill=W)


# ---------- Bebidas ----------

def refrigerante(d):  # garrafa escura de rótulo vermelho
    d.rectangle([6, 1, 9, 2], fill=(230, 30, 30, 255))
    d.polygon([(6, 3), (9, 3), (11, 6), (4, 6)], fill=(60, 30, 20, 255))
    d.rectangle([4, 6, 11, 14], fill=(60, 30, 20, 255))
    d.rectangle([4, 8, 11, 11], fill=(230, 30, 30, 255))
    d.line([(5, 9), (10, 10)], fill=W)
    d.line([(5, 12), (5, 13)], fill=(120, 70, 50, 255))


def suco(d):  # caixinha laranja com canudo
    d.rectangle([3, 4, 11, 14], fill=(255, 140, 20, 255))
    d.rectangle([3, 4, 11, 5], fill=(255, 190, 90, 255))
    d.ellipse([5, 7, 10, 12], fill=(255, 200, 40, 255))  # laranja
    d.point([(7, 7)], fill=(60, 170, 60, 255))
    d.line([(9, 4), (11, 0)], fill=W)
    d.line([(11, 0), (13, 0)], fill=W)


def agua(d):  # garrafa azul-clara
    d.rectangle([6, 1, 9, 2], fill=(40, 120, 220, 255))
    d.polygon([(6, 3), (9, 3), (11, 5), (4, 5)], fill=(170, 225, 250, 255))
    d.rectangle([4, 5, 11, 14], fill=(170, 225, 250, 255))
    d.rectangle([4, 8, 11, 10], fill=(40, 120, 220, 255))
    d.line([(5, 6), (5, 13)], fill=(230, 250, 255, 255))
    d.point([(7, 12), (9, 12)], fill=(120, 190, 240, 255))


# ---------- Limpeza ----------

def detergente(d):
    d.rectangle([7, 0, 8, 2], fill=(250, 220, 40, 255))
    d.rectangle([5, 3, 10, 4], fill=(250, 220, 40, 255))
    d.rectangle([4, 5, 11, 14], fill=(70, 200, 70, 255))
    d.rectangle([5, 8, 10, 11], fill=(250, 220, 40, 255))
    d.line([(5, 6), (5, 13)], fill=(160, 240, 140, 255))
    d.point([(7, 9), (8, 10)], fill=(255, 255, 200, 255))


def sabao(d):  # caixa de sabão em pó
    d.rectangle([2, 3, 13, 14], fill=(250, 250, 250, 255))
    d.rectangle([2, 3, 13, 6], fill=(40, 110, 220, 255))
    d.ellipse([4, 7, 11, 13], fill=(250, 210, 40, 255))
    d.ellipse([6, 9, 9, 11], fill=(240, 80, 40, 255))
    for x, y in [(3, 1), (6, 0), (10, 1)]:
        d.ellipse([x, y, x + 2, y + 2], fill=(180, 230, 255, 255))


def papel(d):  # rolo de papel higiênico
    d.rectangle([3, 3, 11, 13], fill=W)
    d.ellipse([9, 3, 14, 13], fill=(240, 240, 245, 255))
    d.ellipse([10, 6, 13, 10], fill=(180, 170, 160, 255))
    d.ellipse([1, 3, 5, 13], fill=W)
    d.rectangle([2, 12, 7, 14], fill=W)  # pontinha solta
    d.line([(6, 4), (6, 12)], fill=(210, 220, 240, 255))


# ---------- Higiene ----------

def pasta(d):  # tubo de pasta de dente
    d.polygon([(1, 5), (11, 4), (11, 11), (1, 10)], fill=W)
    d.rectangle([1, 4, 2, 11], fill=(200, 200, 210, 255))
    d.rectangle([11, 6, 14, 9], fill=(40, 120, 220, 255))
    d.rectangle([4, 6, 9, 9], fill=(230, 40, 50, 255))
    d.line([(5, 8), (8, 7)], fill=W)


def shampoo(d):  # frasco roxo com tampa
    d.rectangle([5, 1, 10, 3], fill=(250, 250, 250, 255))
    d.rounded_rectangle([3, 3, 12, 14], radius=2, fill=(170, 70, 220, 255))
    d.rectangle([5, 7, 10, 11], fill=(255, 190, 240, 255))
    d.line([(4, 5), (4, 12)], fill=(210, 150, 250, 255))
    d.point([(7, 9), (8, 9)], fill=(170, 70, 220, 255))


def sabonete(d):  # barra rosa com bolhas
    d.rounded_rectangle([1, 7, 12, 14], radius=2, fill=(255, 150, 190, 255))
    d.rectangle([3, 9, 10, 12], fill=(255, 190, 215, 255))
    d.ellipse([9, 1, 14, 6], fill=(170, 225, 255, 255))
    d.ellipse([4, 2, 7, 5], fill=(170, 225, 255, 255))
    d.point([(10, 2), (5, 3)], fill=W)


# ---------- Extras ----------

def lista(d):  # papel com linhas e lápis
    d.polygon([(2, 1), (10, 1), (12, 3), (12, 14), (2, 14)], fill=W)
    d.polygon([(10, 1), (10, 3), (12, 3)], fill=(200, 200, 210, 255))  # dobra
    for y in (4, 6, 8, 10, 12):
        d.line([(4, y), (9, y)], fill=(80, 130, 220, 255))
    d.point([(3, 4), (3, 6)], fill=(60, 170, 60, 255))
    d.line([(8, 14), (14, 8)], fill=(250, 200, 40, 255), width=2)  # lápis
    d.point([(8, 15), (7, 14)], fill=ESC)
    d.point([(14, 7), (15, 8)], fill=(240, 120, 150, 255))


def celular(d):
    d.rounded_rectangle([3, 0, 12, 15], radius=2, fill=(40, 40, 50, 255))
    d.rectangle([4, 2, 11, 12], fill=(110, 220, 255, 255))
    d.rectangle([5, 4, 7, 6], fill=(255, 220, 80, 255))
    d.rectangle([8, 4, 10, 6], fill=(255, 110, 150, 255))
    d.rectangle([5, 8, 7, 10], fill=(120, 230, 120, 255))
    d.rectangle([8, 8, 10, 10], fill=W)
    d.point([(7, 14), (8, 14)], fill=(150, 150, 160, 255))


ITENS = [
    ("banana", banana), ("maca", maca), ("tomate", tomate), ("alface", alface),
    ("cenoura", cenoura), ("melancia", melancia),
    ("pao", pao), ("bolo", bolo), ("croissant", croissant),
    ("carne", carne), ("frango", frango), ("peixe", peixe),
    ("leite", leite), ("queijo", queijo), ("iogurte", iogurte), ("ovos", ovos),
    ("sorvete", sorvete), ("pizza", pizza), ("lasanha", lasanha),
    ("arroz", arroz), ("feijao", feijao), ("macarrao", macarrao),
    ("cafe", cafe), ("cereal", cereal), ("biscoito", biscoito),
    ("chocolate", chocolate), ("salgadinho", salgadinho), ("bala", bala),
    ("refrigerante", refrigerante), ("suco", suco), ("agua", agua),
    ("detergente", detergente), ("sabao", sabao), ("papel", papel),
    ("pasta", pasta), ("shampoo", shampoo), ("sabonete", sabonete),
    ("lista", lista), ("celular", celular),
]

if __name__ == "__main__":
    for nome, f in ITENS:
        M.icon("merc_" + nome, f)
    print("ok", len(ITENS))

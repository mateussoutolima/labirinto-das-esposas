"""Servidor local do jogo: serve a pasta do jogo (como `python3 -m http.server`) e deixa a página
de edição (editor/) gravar o visual de um marido direto no arquivo dele em maridos/.

Rodar na raiz do jogo:  python3 tools/servidor.py [porta]      (padrão: 8000)
Depois abra http://localhost:8000/editor/ (ou /index.html para jogar).

Só aceita conexões deste computador (127.0.0.1) e só reescreve a linha `visual: {...}` de um
arquivo maridos/NN-nome.js, com valores conferidos (cores #rrggbb e opções conhecidas).
"""
import http.server
import json
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARQUIVO = re.compile(r"^maridos/[A-Za-z0-9_-]+\.js$")
VISUAL = re.compile(r"visual:\s*\{[^{}]*\}")
COR = re.compile(r"^#[0-9a-fA-F]{6}$")
OPCOES = {
    "cabelo": {"curto", "ondulado", "cacheado", "volumoso", "liso", "medio", "raspado", "careca"},
    "barba": {"nenhuma", "bigode", "cavanhaque", "curta", "cheia"},
    "oculos": {"nenhum", "quadrado", "redondo", "escuro"},
    "chapeu": {"nenhum", "bone", "gorro", "palha", "bandana"},
    "roupa": {"camiseta", "listrada", "camisa", "terno", "moletom", "regata", "semcamisa"},
    "calca": {"comprida", "bermuda"},
    "pes": {"sapato", "tenis", "descalco"},
    "corpo": {"magro", "normal", "largo"},
    "rosto": {"pecas", "nego", "bruno", "jureg", "castelo", "kitcao", "sulei", "braulio"},
}
CORES = ["pele", "corCabelo", "corBarba", "corChapeu", "corRoupa", "corRoupa2", "corCalca"]
SIM_NAO = ["corrente", "mecha", "tatuagem"]
ORDEM = ["rosto", "pele", "cabelo", "corCabelo", "barba", "corBarba", "oculos", "chapeu", "corChapeu", "roupa",
         "corRoupa", "corRoupa2", "calca", "corCalca", "pes", "corpo", "corrente", "mecha", "tatuagem"]


def limpar(v):
    """Só passa o que o jogo conhece; qualquer outra coisa é recusada."""
    if not isinstance(v, dict):
        raise ValueError("visual precisa ser um objeto")
    out = {}
    for k in CORES:
        if k in v:
            if not isinstance(v[k], str) or not COR.fullmatch(v[k]):
                raise ValueError(f"{k}: cor inválida")
            out[k] = v[k].lower()
    for k, ok in OPCOES.items():
        if k in v:
            if not isinstance(v[k], str) or v[k] not in ok:
                raise ValueError(f"{k}: opção inválida")
            out[k] = v[k]
    for k in SIM_NAO:
        if k in v:
            if not isinstance(v[k], bool):
                raise ValueError(f"{k}: precisa ser true ou false")
            out[k] = v[k]
    return {k: out[k] for k in ORDEM if k in out}


class Servidor(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=RAIZ, **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # sempre a versão nova dos arquivos
        super().end_headers()

    def responder(self, codigo, dados):
        corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        if self.path == "/api/ping":
            return self.responder(200, {"ok": True})
        return super().do_GET()

    def do_POST(self):
        if self.path != "/api/visual":
            return self.responder(404, {"erro": "caminho desconhecido"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > 20000:
                raise ValueError("pedido grande demais")
            dados = json.loads(self.rfile.read(n).decode("utf-8"))
            arq = dados.get("arquivo", "")
            if not isinstance(arq, str) or not ARQUIVO.match(arq):
                raise ValueError("arquivo inválido")
            caminho = os.path.join(RAIZ, arq)
            if not os.path.isfile(caminho):
                raise ValueError("arquivo não existe")
            visual = limpar(dados.get("visual"))
            texto = open(caminho, encoding="utf-8").read()
            novo = "visual: " + json.dumps(visual, ensure_ascii=False, separators=(", ", ": "))
            if VISUAL.search(texto):
                texto = VISUAL.sub(lambda _: novo, texto, count=1)
            else:  # ainda sem visual: entra logo depois da linha do nome
                texto, k = re.subn(r"(\n(\s*)nome: '[^\n]*\n)", lambda m: m.group(1) + m.group(2) + novo + ",\n", texto, count=1)
                if not k:
                    raise ValueError("não achei a linha do nome no arquivo")
            open(caminho, "w", encoding="utf-8").write(texto)
            print(f"  visual gravado em {arq}")
            return self.responder(200, {"ok": True, "arquivo": arq})
        except (ValueError, json.JSONDecodeError) as e:
            return self.responder(400, {"erro": str(e)})


if __name__ == "__main__":
    porta = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"Jogo em http://localhost:{porta}/index.html  •  Maridos em http://localhost:{porta}/editor/")
    http.server.ThreadingHTTPServer(("127.0.0.1", porta), Servidor).serve_forever()

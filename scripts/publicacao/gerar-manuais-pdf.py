#!/usr/bin/env python3
"""Exporta os manuais institucionais a partir das fontes Markdown versionadas."""
from pathlib import Path
from html import escape
from urllib.parse import urljoin
import re
import markdown
from weasyprint import HTML
import fitz

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/pdf"
OUT.mkdir(parents=True, exist_ok=True)
REPO = "https://github.com/maiconcarlospng/Site-GPENSC-Teste/blob/main/"
REVISAO = "15/12/2026"

MANUAIS = [
    ("manual-edicao.pdf", "Manual de edição", "Para professoras, colaboradores e equipe editorial",
     ["docs/COMO-EDITAR.md", "docs/ORGANIZACAO-EDITORIAL.md", "docs/CHECKLIST-DOCUMENTO-GPENSC.md"]),
    ("manual-administracao.pdf", "Manual de administração", "Operação, manutenção e referência técnica",
     ["docs/MANUAL_ADMINISTRACAO_GPENSC.md", "docs/operacao-do-painel.md", "docs/estrutura.md", "docs/publicacao.md",
      "docs/referencia-tecnica.md", "docs/instagram-curadoria-reversivel.md", "admin-access-worker/README.md"]),
    ("manual-portabilidade.pdf", "Manual de portabilidade", "Transferência institucional, continuidade e aceite",
     ["docs/portabilidade.md", "docs/HOMOLOGACAO.md"]),
]

CSS = """
@page {
  size: A4; margin: 21mm 19mm 20mm;
  @top-left { content: "GPENSC · UFOP"; color: #1F4D2B; font-size: 9pt; font-weight: bold; }
  @top-right { content: string(manual); color: #52645A; font-size: 8pt; }
  @bottom-left { content: "Documentação institucional · Revisão 15/12/2026"; font-size: 8pt; color: #52645A; }
  @bottom-right { content: counter(page) " / " counter(pages); font-size: 8pt; color: #52645A; }
}
@page :first { @top-left { content: none; } @top-right { content: none; } }
* { box-sizing: border-box; }
body { font: 10.5pt/1.5 "DejaVu Sans", sans-serif; color: #26352B; }
.cover { break-after: page; padding-top: 27mm; }
.cover img { width: 30mm; height: auto; max-height: 30mm; }
.cover h1 { font-size: 29pt; line-height: 1.16; margin: 14mm 0 5mm; color: #1F4D2B; string-set: manual content(); }
.cover .kicker { font-size: 10pt; font-weight: bold; color: #1F4D2B; letter-spacing: .6pt; }
.cover .subtitle { font-size: 15pt; color: #52645A; margin-bottom: 9mm; }
.cover .institution { padding-top: 4mm; border-top: 2pt solid #5F9A3E; }
.cover .date { margin: 7mm 0 0; font-size: 10pt; }
.cover .note { margin-top: 6mm; font-size: 9pt; color: #52645A; }
h1, h2, h3, h4 { color: #1F4D2B; line-height: 1.23; break-after: avoid; }
h1 { font-size: 20pt; margin: 0 0 5mm; }
h2 { font-size: 15pt; margin: 7mm 0 3mm; }
h3 { font-size: 12pt; margin: 5mm 0 2mm; }
h4 { font-size: 11pt; }
p { margin: 0 0 3mm; orphans: 3; widows: 3; overflow-wrap: anywhere; }
a { color: #235E37; text-decoration: underline; overflow-wrap: anywhere; }
ul, ol { padding-left: 6mm; margin-top: 1mm; margin-bottom: 3mm; }
li { margin-bottom: 1.1mm; overflow-wrap: anywhere; }
table { width: 100%; border-collapse: collapse; font-size: 9pt; margin: 3mm 0 5mm; table-layout: fixed; }
thead { display: table-header-group; }
th { background: #1F4D2B; color: white; text-align: left; font-weight: bold; }
td, th { padding: 2.4mm; vertical-align: top; border: .5pt solid #CFD9CD; overflow-wrap: anywhere; }
tr { break-inside: avoid; }
tbody tr:nth-child(even) { background: #F3F6F1; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.5pt; overflow-wrap: anywhere; }
pre { font: 8.5pt/1.4 "DejaVu Sans Mono", monospace; white-space: pre-wrap; overflow-wrap: anywhere; padding: 3mm; background: #F1F4F0; border-left: 2pt solid #5F9A3E; }
blockquote { border-left: 2pt solid #5F9A3E; padding-left: 4mm; margin: 3mm 0; color: #52645A; }
img { max-width: 100%; }
.source { break-before: page; }
.source-ref { font-size: 8.5pt; color: #52645A; margin-bottom: 5mm; }
.toc { break-after: page; }
.toc li { padding: 2mm 0; }
.toc a { display: block; text-decoration: none; }
.toc a::after { content: leader(".") target-counter(attr(href), page); }
"""

def source_html(name, i):
    source = (ROOT / name).read_text(encoding="utf-8")
    html = markdown.markdown(source, extensions=["tables", "fenced_code", "sane_lists"])
    # Os links relativos das fontes apontam para os arquivos originais no GitHub.
    def rewrite(m):
        url = m.group(2)
        if url.startswith("#"):
            return m.group(1) + urljoin(REPO + name, url) + m.group(3)
        if not re.match(r"^[A-Za-z][A-Za-z0-9+.-]*:", url):
            url = urljoin(REPO + name, url)
        return m.group(1) + escape(url, quote=True) + m.group(3)
    html = re.sub(r'(href=")([^"]+)(")', rewrite, html)
    return f'<section class="source" id="sec{i}"><p class="source-ref">Fonte: <a href="{REPO+name}">{escape(name)}</a></p>{html}</section>'

def main():
    for filename, title, subtitle, sources in MANUAIS:
        logo = ROOT / "img/logo_gpensc.png"
        cover_logo = f'<img src="{logo.as_uri()}" alt="GPENSC">' if logo.exists() else ""
        toc = []
        for i, name in enumerate(sources):
            first = (ROOT/name).read_text(encoding="utf-8").splitlines()[0].lstrip("# ").strip()
            toc.append(f'<li><a href="#sec{i}">{escape(first)}</a></li>')
        body = f'''<section class="cover">{cover_logo}
        <p class="kicker">DOCUMENTAÇÃO INSTITUCIONAL</p>
        <h1>{escape(title)}</h1><p class="subtitle">{escape(subtitle)}</p>
        <div class="institution"><strong>GPENSC</strong><br>Grupo de Pesquisa e Ensino em Nutrição e Saúde Coletiva<br>Escola de Nutrição · Universidade Federal de Ouro Preto</div>
        <p class="date">Revisão documental · {REVISAO}</p>
        <p class="note">Versão derivada das fontes Markdown do repositório. Os endereços atuais são do ambiente de desenvolvimento; a transferência institucional depende de aceite. Não contém credenciais.</p>
        </section><section class="toc"><h1>Sumário</h1><ol>{"".join(toc)}</ol></section>'''
        body += "".join(source_html(name, i) for i, name in enumerate(sources))
        page = f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>{escape(title)} · GPENSC</title><style>{CSS}</style></head><body>{body}</body></html>'
        dest = OUT / filename
        HTML(string=page, base_url=str(ROOT)).write_pdf(dest)
        with fitz.open(dest) as pdf:
            assert len(pdf) >= 3, filename
            assert all(p.get_text().strip() for p in pdf), f"Página sem texto: {filename}"
            for p in pdf:
                for b in p.get_text("blocks"):
                    if b[6] == 0 and (b[0] < -1 or b[1] < -1 or b[2] > p.rect.width+1 or b[3] > p.rect.height+1):
                        raise ValueError(f"Texto fora da página {p.number+1} em {filename}: {b[:4]}")
            print(f"{filename}: {len(pdf)} páginas; {dest.stat().st_size} bytes")
            preview = ROOT / "_pdf-previews"
            preview.mkdir(exist_ok=True)
            for n in sorted({0, min(2,len(pdf)-1), len(pdf)-1}):
                pdf[n].get_pixmap(matrix=fitz.Matrix(1.2,1.2), alpha=False).save(preview/f"{dest.stem}-{n+1:02d}.png")

if __name__ == "__main__":
    main()

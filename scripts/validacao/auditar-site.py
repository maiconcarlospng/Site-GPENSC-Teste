#!/usr/bin/env python3
"""Revisão estática do site GPENSC: páginas, links e recursos locais.

Não substitui testes de interface em navegador.
"""
from __future__ import annotations

from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import json
import sys
import yaml

ROOT = Path(__file__).resolve().parents[2]
PARTIALS = ROOT / "partials"
PAGES = sorted(ROOT.glob("*.qmd")) + sorted(PARTIALS.rglob("*.qmd"))
APP = ROOT / "admin" / "app.html"
QUARTO = ROOT / "_quarto.yml"
REDIRECTS = json.loads((ROOT / "scripts/publicacao/redirecionamentos.json").read_text(encoding="utf-8"))

HTML_LOCAL = re.compile(r"""(?:href|src)\s*=\s*["']([^"']+)["']""", re.IGNORECASE)
MARKDOWN_LINK = re.compile(r"""\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)""")
QUARTO_INCLUDE = re.compile(r"\{\{<\s+include\s+([^\s>]+)\s+>\}\}")
SKIP = ("#", "mailto:", "tel:", "https:", "http:", "//", "data:",
        "javascript:", "{{", "$")
errors: list[str] = []


def resolve_link(source: Path, value: str) -> Path | None:
    raw = value.strip()
    if not raw or raw.startswith(SKIP):
        return None
    try:
        parsed = urlsplit(raw)
    except ValueError:
        return None
    if parsed.scheme or not parsed.path:
        return None
    path = unquote(parsed.path)
    base = ROOT if source.is_relative_to(PARTIALS) else source.parent
    target = ROOT / path.lstrip("/") if path.startswith("/") else base / path
    if target.suffix.lower() == ".html":
        qmd = target.with_suffix(".qmd")
        if qmd.is_file():
            return qmd
        if target.parent.resolve() == ROOT.resolve() and target.name in REDIRECTS:
            return ROOT / urlsplit(REDIRECTS[target.name]["target"]).path.replace(".html", ".qmd")
    return target


def check(path: Path, text: str) -> int:
    refs = list(HTML_LOCAL.findall(text))
    if path.suffix.lower() == ".qmd":
        refs += MARKDOWN_LINK.findall(text) + QUARTO_INCLUDE.findall(text)
    found = set()
    for raw in refs:
        if raw in found:
            continue
        found.add(raw)
        target = resolve_link(path, raw)
        if target is None:
            continue
        try:
            target.resolve().relative_to(ROOT.resolve())
        except ValueError:
            errors.append(f"{path.relative_to(ROOT)}: caminho fora do repositório: {raw}")
            continue
        if not target.is_file() and not target.is_dir():
            errors.append(f"{path.relative_to(ROOT)}: referência não encontrada: {raw}")
    return len(found)


def check_repeated_page_title(path: Path, content: str) -> None:
    """Evita repetir como H2 o mesmo título H1 gerado pelo Quarto."""
    if path.parent != ROOT:
        return
    match = re.match(r"\A---[ \t]*\n(.*?)\n---[ \t]*\n", content, flags=re.S)
    if not match:
        return
    try:
        metadata = yaml.safe_load(match.group(1)) or {}
    except yaml.YAMLError:
        return  # O validador de configuração já identifica YAML inválido.
    title = str(metadata.get("title") or "").strip().casefold()
    if not title:
        return
    body = content[match.end():]
    for heading in re.findall(r"^##[ \t]+([^\n]+)$", body, flags=re.M):
        normalized = re.sub(r"[ \t]*\{[^}]*\}[ \t]*$", "", heading).strip().casefold()
        if normalized == title:
            errors.append(
                f"{path.name}: título repetido como subtítulo H2: {heading}. "
                "Preserve o H1 e transfira a âncora para o início do conteúdo."
            )


def main() -> None:
    home = (ROOT / "index.qmd").read_text(encoding="utf-8")
    for route in ("linhas", "projetos", "teses", "publicacoes", "arvore"):
        if not re.search(rf'href\s*=\s*"{route}\.html"', home):
            errors.append(f"index.qmd: atalho de pesquisa ausente para {route}.html")
    for old, route in REDIRECTS.items():
        if (ROOT / old).with_suffix(".qmd").exists():
            errors.append(f"Página redundante ainda presente: {old}")
        for dest in (route["target"], *route.get("anchors", {}).values()):
            if not (ROOT / urlsplit(dest).path).with_suffix(".qmd").is_file():
                errors.append(f"Redirecionamento sem destino: {old} -> {dest}")
    checked = 0
    for path in PAGES:
        content = path.read_text(encoding="utf-8")
        if path.parent == ROOT and not content.startswith("---\n"):
            errors.append(f"{path.name}: metadados YAML ausentes na abertura.")
        check_repeated_page_title(path, content)
        checked += check(path, content)
    config = yaml.safe_load(QUARTO.read_text(encoding="utf-8"))
    css = config.get("format", {}).get("html", {}).get("css", [])
    for filename in css:
        if not (ROOT / str(filename)).is_file():
            errors.append(f"_quarto.yml: CSS inexistente: {filename}")
    for key in ("include-after-body", "include-in-header"):
        name = config.get("format", {}).get("html", {}).get(key)
        if name and not (ROOT / name).is_file():
            errors.append(f"_quarto.yml: {key} inexistente: {name}")
        elif name:
            checked += check(ROOT / name, (ROOT / name).read_text(encoding="utf-8"))
    navbar = config["website"]["navbar"]
    for section in navbar.get("right", []):
        for item in section.get("menu", [section]):
            href = item.get("href", "")
            target = resolve_link(QUARTO, href)
            if target and not target.is_file():
                errors.append(f"_quarto.yml: destino do menu ausente: {href}")
    checked += check(APP, APP.read_text(encoding="utf-8"))
    for required in ("admin/app.js", "admin/app-melhorias.css",
                     "js/copa-3d.js", "js/vendor/three-160.module.min.js",
                     "js/galeria-sobre.js", "js/acervos-publicos.js",
                     "styles.css", "js/arvore.js"):
        if not (ROOT / required).is_file():
            errors.append(f"Arquivo obrigatório ausente: {required}")
    if errors:
        print("\n".join("ERRO " + m for m in errors), file=sys.stderr)
        raise SystemExit(f"Auditoria reprovada com {len(errors)} problema(s).")
    print(f"Auditoria estática aprovada: {len(PAGES)} páginas, "
          f"{checked} referências locais candidatas e {len(css)} arquivos CSS.")


if __name__ == "__main__":
    main()

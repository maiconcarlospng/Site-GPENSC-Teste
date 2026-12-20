"""Finalize the published Quarto HTML, article routes and search metadata."""
import argparse
import hashlib
import json
from copy import deepcopy
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree as ET

from lxml import html
import yaml


ARTICLE_ID = re.compile(r"(?:noticia-[a-z0-9-]{1,160}|registro-[A-Za-z0-9_-]+)\Z")
NEWS_PAGE = re.compile(r"noticias-categoria-\d+-pagina-\d+\.html\Z")
ARTICLE_LINK = re.compile(r"^\.?/?noticia\.html#(.+)$")
SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"


def compact(text):
    return " ".join(text.split())


def element(tag, text=None, **attrs):
    node = html.Element(tag, **attrs)
    node.text = text
    return node


def parse(path):
    return html.parse(str(path), parser=html.HTMLParser(encoding="utf-8")).getroot()


def write(path, doc):
    path.write_bytes(html.tostring(doc, encoding="utf-8", doctype="<!DOCTYPE html>"))


def update_meta(doc, key, value, *, attribute="name"):
    head = doc.find("head")
    for old in head.xpath(f"./meta[@{attribute}=$key]", key=key):
        head.remove(old)
    head.append(element("meta", content=value, **{attribute: key}))


def metadata(doc, name, site_url, description, *, kind="website"):
    head = doc.find("head")
    title = compact(head.findtext("title") or "GPENSC")
    canonical = site_url if name == "index.html" else urljoin(site_url, name)
    for old in head.xpath('./link[@rel="canonical"]'):
        head.remove(old)
    head.append(element("link", rel="canonical", href=canonical))
    update_meta(doc, "description", description)
    for key, value in (
        ("og:title", title), ("og:description", description),
        ("og:url", canonical), ("og:type", kind), ("og:locale", "pt_BR"),
    ):
        update_meta(doc, key, value, attribute="property")
    return canonical


def switch_title(doc, title):
    doc.find("head/title").text = re.sub(r"(?:\s*\|\s*GPENSC)+$", "", title, flags=re.I) + " | GPENSC"


def rewrite_article_links(doc, routable):
    for link in doc.xpath('//a[contains(@href,"noticia.html#")]'):
        match = ARTICLE_LINK.fullmatch(link.get("href"))
        if match and match[1] in routable:
            link.set("href", match[1] + ".html")


def split_articles(doc, site_url):
    for preview in doc.xpath('//script[@id="gp-noticia-preview"]'):
        preview.drop_tree()
    articles = doc.find_class("noticia-detalhe-item")
    routes = {}
    for article in articles:
        article_id = article.get("id", "")
        if not ARTICLE_ID.fullmatch(article_id) or article_id in routes:
            raise ValueError(f"Identificador de notícia inválido ou duplicado: {article_id!r}")
        routes[article_id] = article
        article.getparent().remove(article)
    old_title = doc.xpath('//*[@id="quarto-content"]/header[.//h1]')
    if old_title:
        old_title[0].drop_tree()
    document_content = doc.get_element_by_id("quarto-content")
    document_content.set("role", "main")
    for article_id, article in routes.items():
        page = deepcopy(doc)
        placeholder = page.get_element_by_id("noticia-detalhe-vazio")
        article.attrib.pop("style", None)
        article.attrib.pop("id", None)
        placeholder.getparent().replace(placeholder, article)
        title = compact(article.findtext("h1"))
        description = compact(article.get("data-gp-resumo", "") or title)[:160]
        article.attrib.pop("data-gp-resumo", None)
        name = article_id + ".html"
        switch_title(page, title)
        canonical = metadata(page, name, site_url, description, kind="article")
        yield name, page, canonical
    # Hashes are not sent to the web server. Preserve incoming bookmarks client-side.
    script = element("script", r"""
(() => {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  if (/^(noticia-[a-z0-9-]{1,160}|registro-[A-Za-z0-9_-]+)$/.test(id)) {
    window.addEventListener('load', () => location.replace('./' + id + '.html'), {once: true});
  }
})();
""")
    script.set("id", "gp-legacy-news-redirect")
    doc.find("body").append(script)
    update_meta(doc, "robots", "noindex,follow")


def category_url(category, page):
    return f"noticias-categoria-{category}-pagina-{page}.html"


def paginator(category, current, count):
    nav = element("nav", **{"class": "gp-noticias-paginacao", "aria-label": "Páginas de notícias"})
    group = element("div", **{"class": "gp-noticias-paginacao-botoes"})
    nav.append(group)

    def link(label, page, current_page=False):
        href = "noticias.html#noticias-categoria-" + str(category) if page == 1 else category_url(category, page)
        attrs = {"class": "gp-noticias-pagina-btn", "href": href}
        if current_page:
            attrs.update({"aria-current": "page", "class": "gp-noticias-pagina-btn is-current"})
        group.append(element("a", label, **attrs))

    if current > 1:
        link("‹ Anterior", current - 1)
    numbers = sorted({1, count, current, *(i for i in (current - 1, current + 1) if 1 <= i <= count)})
    previous = 0
    for number in numbers:
        if number - previous > 1:
            group.append(element("span", "…", **{"aria-hidden": "true"}))
        link(str(number), number, current_page=number == current)
        previous = number
    if current < count:
        link("Próxima ›", current + 1)
    nav.append(element("p", f"Página {current} de {count}", **{"class": "gp-noticias-paginacao-status"}))
    return nav


def configure_page(doc, config):
    """Use os campos do painel no rodapé comum antes de gerar páginas derivadas."""
    for node in doc.xpath('//*[@id="gp-institutional-footer"]//div[@class="gp-footer-base"]/span'):
        if config.get("copyright"):
            node.text = config["copyright"]
    for node in doc.find_class("gp-footer-logos"):
        if config.get("titulo_vinculos"):
            node.set("aria-label", config["titulo_vinculos"])
    for node in doc.xpath('//*[@id="gp-institutional-footer"]//a[@data-gp-link]'):
        key = node.attrib.pop("data-gp-link")
        url = str(config.get(key) or "").strip()
        if urlsplit(url).scheme in ("http", "https") and urlsplit(url).hostname:
            node.set("href", url)
    for node in doc.xpath('//*[@data-gp-text]'):
        value = config.get(node.attrib.pop("data-gp-text"))
        if value and str(value).strip():
            node.text = str(value)


def write_news_index(doc, directory, config, videos):
    """Índice leve e separado do HTML, sem imagens nem duplicar páginas públicas."""
    entries = []
    for card in doc.xpath('//*[@data-gp-index="1"]'):
        links = card.find_class("nt-titulo-link")
        if links:
            link = links[0]
            summaries = card.find_class("nt-resumo")
            entries.append({
                "title": compact(link.text_content()),
                "href": link.get("href"),
                "source": card.attrib.pop("data-gp-source", "").strip().rstrip("/"),
                "category": card.get("data-gp-categoria", ""),
                "date": card.get("data-gp-dia", ""),
                "summary": compact(summaries[0].text_content()) if summaries else "",
                "content": compact(card.get("data-gp-conteudo", "")),
            })
        for key in ("data-gp-index", "data-gp-categoria", "data-gp-dia", "data-gp-conteudo"):
            card.attrib.pop(key, None)
    by_url = {x.pop("source"): x for x in entries}
    if config.get("mostrar_videos", True) and config.get("mostrar_noticias", True):
        for video in videos:
            url = str(video.get("url") or "").strip()
            if not re.match(r"^https?://[^/\s]+", url) or not video.get("titulo"):
                continue
            item = by_url.get(url.rstrip("/"))
            info = {"title": str(video["titulo"]), "summary": str(video.get("descricao") or ""),
                    "date": str(video.get("data") or "")[:10], "image": str(video.get("imagem") or "")}
            if item is None:
                item = {**info, "href": url, "category": "Vídeos", "videoOnly": True}
                entries.append(item)
            item["video"] = info
    entries.sort(key=lambda x: x["date"], reverse=True)
    (directory / "indice-noticias.json").write_text(
        json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    print(f"Índice de busca de notícias: {len(entries)} registros.")


def split_news_list(doc, site_url):
    groups = doc.find_class("gp-noticias-paginadas")
    batch = []
    for category, group in enumerate(groups, 1):
        heading = group.getprevious()
        heading_id = f"noticias-categoria-{category}"
        heading.set("id", heading_id)
        label = compact(heading.text or heading.text_content()).split("(")[0].strip()
        pages = group.find_class("gp-noticias-pagina")
        replacement = element("div")
        replacement.extend((deepcopy(pages[0]), paginator(category, 1, len(pages))))
        group.getparent().replace(group, replacement)
        batch.append((category, heading_id, label, pages))

    for category, heading_id, label, pages in batch:
        for number in range(2, len(pages) + 1):
            page = deepcopy(doc)
            main = page.get_element_by_id("quarto-document-content")
            title_header = main.xpath('./header[.//h1]')[0]
            for child in list(main):
                if child is not title_header:
                    main.remove(child)
            title = f"Notícias de {label} · Página {number}"
            title_header.find(".//h1").text = title
            main.append(element("a", "Ver todas as categorias", href="noticias.html#" + heading_id))
            main.append(deepcopy(pages[number - 1]))
            main.append(paginator(category, number, len(pages)))
            name = category_url(category, number)
            switch_title(page, title)
            canonical = metadata(page, name, site_url, f"Notícias do GPENSC na categoria {label}. Página {number}.")
            yield name, page, canonical


def excludes_indexing(doc):
    return any("noindex" in value.lower() for value in doc.xpath('//meta[@name="robots"]/@content'))


def publish_redirects(directory, site_url, aliases=None):
    """Manter URLs antigas sem renderizar páginas duplicadas no Quarto."""
    routes = json.loads(Path(__file__).with_name("redirecionamentos.json").read_text(encoding="utf-8"))
    routes.update(aliases or {})
    for name, route in routes.items():
        default = route["target"]
        anchors = route.get("anchors", {})
        for target in (default, *anchors.values()):
            target_file = urlsplit(target).path
            if not (directory / target_file).is_file():
                raise FileNotFoundError(f"Redirecionamento {name}: destino ausente {target}")
        doc = html.Element("html", lang="pt-BR")
        head = element("head")
        head.extend((
            element("meta", charset="utf-8"),
            element("meta", name="viewport", content="width=device-width, initial-scale=1"),
            element("meta", name="robots", content="noindex,follow"),
            element("title", "Página transferida | GPENSC"),
            element("link", rel="canonical", href=urljoin(site_url, default)),
        ))
        if not anchors:
            head.append(element("meta", **{"http-equiv": "refresh", "content": "0; url=" + default}))
        body = element("body")
        body.append(element("h1", "Página transferida"))
        body.append(element("a", "Acessar o conteúdo atual", href=default))
        for target in dict.fromkeys(anchors.values()):
            if target != default:
                body.append(element("p"))
                body[-1].append(element("a", "Acessar seção: " + target.split(".html")[0].replace("-", " "), href=target))
        destinations = json.dumps(anchors, ensure_ascii=True)
        fallback = json.dumps(default, ensure_ascii=True)
        body.append(element("script", "location.replace((" + destinations + ")[location.hash.toLowerCase()] || " + fallback + ");"))
        doc.extend((head, body))
        write(directory / name, doc)
    print(f"Redirecionamentos publicados: {len(routes)}.")


def build(directory, site_url, site_description):
    for required in ("index.html", "noticias.html", "noticia.html"):
        if not (directory / required).is_file():
            raise FileNotFoundError(f"Renderize o projeto Quarto antes de finalizar {required}.")
    if not site_url.endswith("/") or urlsplit(site_url).scheme != "https":
        raise ValueError("website.site-url deve ser o endereço HTTPS da raiz pública do site, com barra final.")

    data = Path(__file__).resolve().parents[2] / "data"
    config = {}
    for path in sorted((data / "configuracoes").glob("*.yml")):
        config.update(yaml.safe_load(path.read_text(encoding="utf-8")) or {})
    videos = yaml.safe_load((data / "videos.yml").read_text(encoding="utf-8")).get("itens") or []
    # Os registros editoriais não são recursos do site público.
    (directory / "data" / "planejamento.yml").unlink(missing_ok=True)
    files = sorted(directory.glob("*.html"))
    detail = parse(directory / "noticia.html")
    if detail.xpath('//script[@id="gp-legacy-news-redirect"]'):
        raise RuntimeError("Renderize novamente o Quarto antes de finalizar um diretório já processado.")
    configure_page(detail, config)
    aliases = {}
    for article in detail.find_class("noticia-detalhe-item"):
        old = article.attrib.pop("data-id-legado", "")
        new = article.get("id")
        if old != new and ARTICLE_ID.fullmatch(old):
            aliases.setdefault(old + ".html", {"target": new + ".html"})
    article_pages = list(split_articles(detail, site_url))
    article_names = {name for name, _, _ in article_pages}
    routable = {name.removesuffix(".html") for name in article_names}
    locations = []
    for path in files:
        if path.name in article_names or NEWS_PAGE.fullmatch(path.name):
            continue
        doc = detail if path.name == "noticia.html" else parse(path)
        configure_page(doc, config)
        rewrite_article_links(doc, routable)
        if path.name == "teses.html" and doc.find_class("gp-thesis-hero"):
            for header in doc.xpath('//header[@id="title-block-header"][.//h1]'):
                header.drop_tree()
        if path.name == "index.html":
            doc.get_element_by_id("quarto-content").set("role", "main")
        if path.name == "noticias.html":
            write_news_index(doc, directory, config, videos)
            for name, page, canonical in split_news_list(doc, site_url):
                write(directory / name, page)
                locations.append(canonical)
        if not doc.xpath('//meta[translate(@http-equiv,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="refresh"]') and not excludes_indexing(doc):
            title = compact(doc.findtext("head/title") or "")
            lead = doc.xpath('string(//*[contains(@class,"gp-illustrated-lead")]/p)')
            description = compact(lead or (site_description if path.name == "index.html" else f"{title}. {site_description}"))
            locations.append(metadata(doc, path.name, site_url, description[:160]))
        write(path, doc)
    for name, page, canonical in article_pages:
        rewrite_article_links(page, routable)
        write(directory / name, page)
        locations.append(canonical)
    publish_redirects(directory, site_url, {k: v for k, v in aliases.items() if k not in article_names})
    ET.register_namespace("", SITEMAP_NS)
    urlset = ET.Element(f"{{{SITEMAP_NS}}}urlset")
    for location in sorted(set(locations)):
        entry = ET.SubElement(urlset, f"{{{SITEMAP_NS}}}url")
        ET.SubElement(entry, f"{{{SITEMAP_NS}}}loc").text = location
    ET.ElementTree(urlset).write(directory / "sitemap.xml", encoding="utf-8", xml_declaration=True)
    print(f"Publicação finalizada: {len(article_pages)} notícias individuais, {len(locations)} URLs no sitemap.")


def bundle_panel(directory):
    """Mantém a ordem do CSS local e o caminho relativo de fontes e imagens."""
    panel = directory / "admin" / "app.html"
    if not panel.exists():
        return
    page = panel.read_text(encoding="utf-8")
    links = list(re.finditer(r'<link rel="stylesheet" href="([\w-]+\.css)(?:\?[^"]*)?">', page))
    if len(links) < 2:
        return
    blocks = []
    for link in links:
        name = link[1]
        css = (panel.parent / name).read_text(encoding="utf-8")
        if blocks and re.search(r"@import\s", css):
            return  # CSS com importação precisa manter sua folha própria.
        blocks.append(f"/* {name} */\n{css}\n")
    data = "\n".join(blocks).encode("utf-8")
    version = hashlib.sha256(data).hexdigest()[:16]
    (panel.parent / "painel.css").write_bytes(data)
    for i, link in reversed(list(enumerate(links))):
        tag = '' if i else f'<link rel="stylesheet" href="painel.css?v={version}">'
        page = page[:link.start()] + tag + page[link.end():]
    panel.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("directory", nargs="?", type=Path, default=Path("_site"))
    args = cli.parse_args()
    project = Path(__file__).resolve().parents[2]
    website = yaml.safe_load((project / "_quarto.yml").read_text(encoding="utf-8"))["website"]
    build(args.directory, website["site-url"], website["description"])
    bundle_panel(args.directory)

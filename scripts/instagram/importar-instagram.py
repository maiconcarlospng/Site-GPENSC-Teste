"""Importa a janela recente do perfil público; dados externos nunca são executados."""
import datetime as dt
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

import yaml

PROFILE = "gpenscufop"
NEWS = Path("data/noticias.yml")
GALLERIES = Path("data/instagram/carrosseis-recentes.json")
CODE = re.compile(r"instagram\.com/(?:p|reels?|tv)/([\w-]+)")


def known_codes():
    known = set()
    for path in Path("data").glob("*.yml"):
        known.update(CODE.findall(path.read_text()))
    for path in Path("data/instagram").glob("registros-*.json"):
        known.update(row["id"] for row in json.loads(path.read_text()))
    return known


# A redação é conservadora: extrai informações da legenda, sem gerar fatos.
CTA = re.compile(r"^(?:arraste|deslize|clique|confira|acesse|saiba mais|não perca|não deixe de|salve|compartilhe|marque|curta|vem conferir|gostou|link na bio|inscreva-se)(?:\b|!)", re.I)
GREETING = re.compile(r"^(?:olá|oi)[, ]+(?:pessoal|gente|pesquisadores)[!.,\s]*", re.I)
TOPICS = [
    ("Multimídia", r"\b(?:podcast|episódio|gpensc no ar)\b"),
    ("Internacionalização", r"\b(?:doutorado sanduíche|intercâmbio|mobilidade internacional|estágio no exterior)\b"),
    ("Extensão", r"\b(?:projeto de extensão|atividade extensionista|ação de extensão|vi no rótulo)\b"),
    ("Ensino", r"\b(?:curso|workshop|oficina|aula aberta|minicurso|capacitação)\b"),
    ("Pesquisa", r"\b(?:artigo|estudo|pesquisa|defesa|qualificação|dissertação|tese)\b"),
    ("Divulgação científica", r"\b(?:divulgação científica|ciência para a sociedade)\b"),
]

def terms(text):
    stop = {"sobre", "para", "como", "pelo", "pela", "hoje", "mais", "gpensc", "neste", "nossa", "nosso", "uma", "que", "dos", "das", "com", "por"}
    return {w for w in re.findall(r"[^\W\d_]{3,}", text.casefold()) if w not in stop}

def plain_line(line):
    line = re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200D]", "", line)
    line = re.sub(r"(?<!\w)#[\w]+", "", line)
    line = re.sub(r"\s*\(@[\w.]+\)", "", line)
    return re.sub(r"[ \t]+", " ", line).strip()

def split_sentences(text):
    # Evita separar abreviações comuns, decimais e endereços.
    dot = "\uE000"
    protected = re.sub(r"\b(?:Prof|Profa|Dr|Dra|Drs|Dras|Sr|Sra|n|p|ex|etc)\.", lambda m: m[0][:-1]+dot, text, flags=re.I)
    protected = re.sub(r"(?<=\d)\.(?=\d)", dot, protected)
    return [x.replace(dot, ".").strip() for x in re.split(r"\n+|(?<=[.!?])\s+(?=[A-ZÀ-Ú“])", protected) if x.strip()]

def factual_cta(line):
    # Preserve convites que também tragam datas, links, locais ou instruções.
    return bool(re.search(r"https?://|[\d@]|\b(?:inscriç|prazo|local|horário|gratuit|vagas|certific|via|pelo|pela)\w*", line, re.I))

def body_text(caption):
    lines = []
    for raw in caption.splitlines():
        line = plain_line(raw)
        line = GREETING.sub("", line).strip()
        if not line:
            continue
        parts = split_sentences(line)
        kept = [p for p in parts if not (CTA.match(p) and not factual_cta(p))]
        if kept:
            lines.append(" ".join(kept))
    return "\n\n".join(lines)

def clean_excerpt(value):
    value = re.sub(r"https?://\S+|(?<!\w)@[\w.]+", "", value)
    return re.sub(r"\s+", " ", value).strip(" \t:;,-–—")

def editorial(caption, date):
    original = caption.strip()
    body = body_text(original)
    source = body or original
    clean = clean_excerpt(source)
    category = next((label for label, pattern in TOPICS if re.search(pattern, clean, re.I)), "Institucional")
    sentences = [clean_excerpt(s) for s in split_sentences(source)]
    sentences = [s for s in sentences if s and len(terms(s)) >= 2 and not CTA.match(s)]
    # Preferir títulos completos e explícitos, nunca cortar uma frase no meio.
    candidates = []
    # Regex case-insensitive somente para o tipo de defesa, não para o nome.
    defense = re.search(r"(?i:\b(defesa de (?:mestrado|doutorado)|qualificação de (?:mestrado|doutorado))\s+(?:da|do|de)\s+(?:(?:alun[oa]|mestrand[oa]|doutorand[oa])\s+)?)([A-ZÀ-Ú][a-zà-ÿ]+(?: (?:d[aeo]s? |e )?[A-ZÀ-Ú][a-zà-ÿ]+){1,5})", source)
    if defense:
        candidates.append((110, defense[1].capitalize()+" de "+defense[2]))
    for line in source.splitlines():
        line = clean_excerpt(line)
        m = re.match(r"^(?:curso gratuito|curso|oficina|workshop|minicurso|palestra|seminário|podcast(?: [^:|]{2,35})?)\s*[:|–—]\s*(.{5,85})$", line, re.I)
        if m:
            candidates.append((105, line))
    for m in re.finditer(r'(?:intitulad[oa]|com o tema|sobre o tema)\s*[:“" ]+([^”"\n]{6,85})[”"]', source, re.I):
        candidates.append((95, m[1]))
    for i, sentence in enumerate(sentences):
        candidates.append((65-min(i,20)+min(len(terms(sentence)),10), sentence))
    valid = []
    for score, title in candidates:
        title = clean_excerpt(title).strip(" .!?")
        if not 12 <= len(title) <= 100 or len(terms(title)) < 2:
            continue
        if CTA.match(title) or re.search(r"^(?:quem somos|lembram|destes|desses|no dia |momentos gpensc|novo episódio$|data:|local:|horário:|essa |este |ele |ela |sobre o curso:)|\b(?:link na bio|vocês|hoje é dia)\b", title, re.I):
            continue
        if re.search(r"\b(?:de|do|da|dos|das|e|em|para|com|sobre|que|por|o|a|os|as|um|uma)$", title, re.I):
            continue
        valid.append((score, title[0].upper()+title[1:]))
    title = max(valid, default=(0, ""))[1]
    if not title:
        label = {"Multimídia":"Publicação de multimídia", "Ensino":"Atividade de ensino", "Pesquisa":"Atividade de pesquisa", "Extensão":"Atividade de extensão", "Internacionalização":"Registro de internacionalização", "Divulgação científica":"Divulgação científica"}.get(category, "Publicação do GPENSC")
        title = f"{label} — {date.split('-')[2]}/{date.split('-')[1]}/{date.split('-')[0]}"
    keywords = terms(title)
    choices = []
    for i, sentence in enumerate(sentences):
        if len(sentence) > 360 or len(sentence) < 25 or sentence.casefold().rstrip(".!?") == title.casefold():
            continue
        extra = terms(sentence)-keywords
        if len(extra)<2:
            continue
        score = min(len(extra),12) + 4*bool(re.search(r"\b(?:UFOP|universidade|professora?|estudo|pesquisa|participou|realizou|ministrante)\b", sentence, re.I)) + 2*bool(re.search(r"\d", sentence)) - i*.2
        choices.append((score, sentence))
    if choices:
        summary = max(choices)[1]
    elif sentences and len(sentences[0]) <= 360:
        summary = sentences[0]
    else:
        summary = "Confira as informações na publicação original do GPENSC."
    summary = summary.strip()
    if summary and summary[-1] not in ".!?":
        summary += "."
    return title, summary, body or original or summary, category


def remote_cover(row):
    """Usa o link HTTPS original; não baixa nem grava imagens no repositório."""
    url = row.get("displayUrl") or ""
    host = urlsplit(url)
    if host.scheme != "https" or not (host.hostname or "").endswith((".cdninstagram.com", ".fbcdn.net")):
        return ""
    return url


def carousel_images(row):
    """Preserva a ordem das imagens do carrossel e valida os hosts de mídia."""
    images = row.get("images") or [
        child.get("displayUrl") for child in (row.get("childPosts") or [])
        if child.get("type") == "Image"
    ]
    valid = []
    for image in images:
        if not isinstance(image, str):
            continue
        host = urlsplit(image)
        if host.scheme == "https" and (host.hostname or "").endswith((".cdninstagram.com", ".fbcdn.net")):
            valid.append(image)
    return valid if len(valid) > 1 else []


def refresh_carousels(rows):
    """Atualiza links recentes sem substituir títulos/resumos já revisados."""
    gallery = json.loads(GALLERIES.read_text(encoding="utf-8")) if GALLERIES.exists() else {}
    if not isinstance(gallery, dict):
        gallery = {}
    before = dict(gallery)
    for row in rows:
        code = row.get("shortCode") or ""
        if row.get("ownerUsername", "").lower() != PROFILE or not re.fullmatch(r"[A-Za-z0-9_-]+", code):
            continue
        images = carousel_images(row)
        if images:
            gallery[code] = images
    if gallery != before or not GALLERIES.exists():
        GALLERIES.parent.mkdir(parents=True, exist_ok=True)
        GALLERIES.write_text(json.dumps(gallery, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(gallery)} carrosséis recentes com links de mídia atualizados.")


def refresh_existing_covers(rows):
    """Renova apenas URLs externas já cadastradas, preservando toda a curadoria."""
    current_urls = {
        row.get("shortCode"): remote_cover(row)
        for row in rows
        if row.get("ownerUsername", "").lower() == PROFILE and remote_cover(row)
    }
    if not current_urls:
        return
    blocks = re.split(r"(?=^  - data: )", NEWS.read_text(), flags=re.M)
    changed = 0
    for i, block in enumerate(blocks):
        post = re.search(r'(?m)^    url:\s*"https://www\.instagram\.com/(?:p|reels?|tv)/([\w-]+)/"', block)
        image = re.search(r'(?m)^    imagem:\s*"([^"]*)"', block)
        if not post or not image:
            continue
        code = post.group(1)
        next_url = current_urls.get(code)
        if not next_url or not image.group(1).startswith("https://") or next_url == image.group(1):
            continue
        blocks[i] = block[:image.start(1)] + next_url + block[image.end(1):]
        changed += 1
    if changed:
        NEWS.write_text("".join(blocks))
    print(f"{changed} capa(s) remota(s) com links renovados.")


def integrate(rows):
    known = known_codes()
    if not isinstance(rows, list) or not rows:
        raise ValueError("Coleta vazia. Confira o perfil e o histórico no Apify.")
    additions = []
    refresh_carousels(rows)
    refresh_existing_covers(rows)
    for row in rows:
        if row.get("error"):
            raise ValueError("O Apify informou erro na coleta.")
        code = row["shortCode"]
        if row.get("ownerUsername", "").lower() != PROFILE or code in known:
            continue
        if not re.fullmatch(r"[A-Za-z0-9_-]+", code):
            raise ValueError("Código de post inválido")
        date = dt.datetime.fromisoformat(row["timestamp"].replace("Z", "+00:00")).astimezone(ZoneInfo("America/Sao_Paulo")).date().isoformat()
        caption = row.get("caption") or ""
        title, summary, body, category = editorial(caption, date)
        additions.append(dict(data=date, categoria=category, titulo=title, resumo=summary, conteudo=body, url=f"https://www.instagram.com/p/{code}/", imagem=remote_cover(row), legenda_instagram=caption, metodo_importacao="extracao-editorial-v2", revisao_importacao="Pendente"))
        print(f"::notice::Nova notícia importada para conferência editorial: https://www.instagram.com/p/{code}/")
        known.add(code)
    if additions:
        source = NEWS.read_text().rstrip() + "\n"
        for item in additions:
            for i, (key, value) in enumerate(item.items()):
                source += ("  - " if i == 0 else "    ") + key + ": " + json.dumps(value, ensure_ascii=False) + "\n"
        yaml.safe_load(source)
        NEWS.write_text(source)
    print(f"{len(additions)} novos registros.")


if __name__ == "__main__":
    request = Request("https://api.apify.com/v2/acts/apify~instagram-scraper/run-sync-get-dataset-items", data=json.dumps({"directUrls": ["https://www.instagram.com/" + PROFILE + "/"], "resultsType": "posts", "resultsLimit": int(os.getenv("POST_LIMIT", "50"))}).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + os.environ["APIFY_TOKEN"]})
    with urlopen(request, timeout=330) as response:
        integrate(json.load(response))

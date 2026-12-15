"""Verifica URLs externas cadastradas em YAML. Não altera o conteúdo do site."""
import concurrent.futures
import datetime as dt
import ipaddress
import json
import pathlib
import re
import socket
import urllib.error
import urllib.parse
import urllib.request
import yaml

ROOT = pathlib.Path("data")
URL = re.compile(r"https?://[^\s<>\x22\x27]+", re.I)

def collect():
    links = {}
    def walk(value, source):
        if isinstance(value, dict):
            for k, v in value.items():
                walk(v, f"{source}.{k}")
        elif isinstance(value, list):
            for i, v in enumerate(value, 1):
                walk(v, f"{source}[{i}]")
        elif isinstance(value, str):
            for url in URL.findall(value):
                url = url.rstrip(".,;!)]}")
                # Não consultar URLs de login, credenciais ou tokens.
                parsed = urllib.parse.urlsplit(url)
                if parsed.username or parsed.password or re.search(r"(?:token|secret|password|access_key|signature|api_key)=", parsed.query, re.I):
                    continue
                links.setdefault(url, set()).add(source)
    for p in sorted(ROOT.rglob("*.yml")):
        walk(yaml.safe_load(p.read_text(encoding="utf-8")), p.as_posix())
    return links

def public(url):
    p = urllib.parse.urlsplit(url)
    if p.scheme not in ("http", "https") or not p.hostname or p.username or p.password:
        raise ValueError("URL não pública")
    if p.port not in (None, 80, 443):
        raise ValueError("Porta não permitida")
    if re.search(r"(?:token|secret|password|access_key|signature|api_key)=", p.query, re.I):
        raise ValueError("Parâmetro reservado")
    addresses = socket.getaddrinfo(p.hostname, p.port or (443 if p.scheme == "https" else 80), type=socket.SOCK_STREAM)
    if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
        raise ValueError("Destino não público")

class Redirect(urllib.request.HTTPRedirectHandler):
    max_redirections = 5
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        public(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def check(item):
    url, sources = item
    result = {"url": url, "sources": sorted(sources), "status": "revisar"}
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), Redirect())
    try:
        public(url)
        for method in ("HEAD", "GET"):
            try:
                headers = {"User-Agent": "GPENSC-Link-Audit/1.0 (institutional link maintenance)"}
                if method == "GET":
                    headers["Range"] = "bytes=0-1023"
                req = urllib.request.Request(url, headers=headers, method=method)
                with opener.open(req, timeout=12) as response:
                    code = response.status
                    result.update(code=code, status="ok" if 200 <= code < 300 else "revisar")
                    return result
            except urllib.error.HTTPError as e:
                code = e.code
                e.close()
                if method == "HEAD" and code in (400, 403, 404, 405, 410, 501):
                    continue
                result.update(code=code, status="quebrado" if code in (404, 410) else "revisar")
                return result
    except Exception as e:
        result["detail"] = type(e).__name__
    return result

def main():
    links = collect()
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(check, sorted(links.items())))
    report = {"checked_at": dt.datetime.now(dt.timezone.utc).isoformat(), "links": results}
    pathlib.Path("relatorio-links.json").write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(results)} URLs verificadas; nenhuma exclusão ou edição automática.")

if __name__ == "__main__":
    main()

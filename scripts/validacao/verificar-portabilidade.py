"""Inventário de referências pessoais e consistência das configurações."""
import argparse
import re
from pathlib import Path
from urllib.parse import urlsplit
import yaml

ROOT = Path(__file__).resolve().parents[2]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def check(strict):
    config = yaml.safe_load(read("admin/config.yml"))
    backend = config["backend"]
    site = yaml.safe_load(read("_quarto.yml"))["website"]["site-url"]
    url = urlsplit(site)
    origin = f"{url.scheme}://{url.netloc}"
    errors = []
    for key in ("site_url", "display_url"):
        if config.get(key, "").rstrip("/") != site.rstrip("/"):
            errors.append("admin/config.yml: " + key)
    for path, key, expected in [
        ("admin/app.js", "REPO", backend["repo"]),
        ("admin/app.js", "WORKER", backend["base_url"]),
        ("admin-access-worker/worker.js", "REPO", backend["repo"]),
        ("admin-access-worker/wrangler.toml", "ALLOWED_ORIGIN", origin),
    ]:
        found = re.search(rf"""^\s*(?:const\s+)?{key}\s*=\s*['"]([^'"]+)""", read(path), re.M)
        if not found or found[1].rstrip("/") != expected.rstrip("/"):
            errors.append(path + ": " + key)
    if not errors:
        print("Configuração principal coerente.")
    for error in errors:
        print("Divergência:", error)
    legacy = re.compile(r"maiconcarlospng|site-gpensc-teste|maicon-carlos\.workers\.dev", re.I)
    count = 0
    for path in sorted(ROOT.rglob("*")):
        rel = path.relative_to(ROOT)
        if rel.parts[0] in {".git", "_site", ".quarto", "node_modules", "_mobile_site", "mobile-qa", "mobile-report"} or path == Path(__file__).resolve():
            continue
        if path.suffix.lower() not in {".yml",".yaml",".js",".cjs",".mjs",".html",".qmd",".css",".scss",".r",".py",".toml",".json",".md",".sh",".svg"}:
            continue
        if not path.is_file() or path.is_symlink():
            continue
        for number, line in enumerate(read(rel).splitlines(), 1):
            if legacy.search(line):
                guide = rel.parts[0] == "docs" or path.suffix == ".md"
                print("Manual" if guide else "Revisar", f"{rel}:{number}")
                count += int(not guide)
    print("Linhas fora dos manuais a classificar:", count)
    return int(bool(errors or (strict and count)))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--estrito", action="store_true", help="Falhar também com referências antigas fora dos manuais")
    raise SystemExit(check(cli.parse_args().estrito))

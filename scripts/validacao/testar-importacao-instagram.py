"""Testes locais de extração; não acessam Instagram ou Apify."""
import importlib.util
from pathlib import Path
spec = importlib.util.spec_from_file_location("importer", Path(__file__).resolve().parents[1] / "instagram" / "importar-instagram.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
day = "2026-12-14"
title, summary, body, category = mod.editorial("📚 Curso gratuito: Análise Espacial Introdutória\nMinistrante: Prof. Dr. Fernando Oliveira, da UFOP.\nArraste para o lado!\nInscreva-se até 20/12 em https://example.org/form", day)
assert title == "Curso gratuito: Análise Espacial Introdutória", title
assert category == "Ensino"
assert "Fernando Oliveira" in body
assert "Prof. Dr." in body
assert "20/12" in body
assert "https://example.org/form" in body
assert "Arraste para o lado" not in body
assert "Fernando Oliveira" in summary, summary
title, summary, body, category = mod.editorial("🎙️ Podcast Rádio UFOP | Desnutrição Oculta\nA Profa. Dra. Adriana Meireles participou do episódio.", day)
assert "Desnutrição Oculta" in title
assert "Adriana Meireles" in summary
assert category == "Multimídia"
title, _, _, category = mod.editorial("A defesa de mestrado da aluna Maria Silva aconteceu na UFOP.\nO estudo avaliou o consumo de alimentos.", day)
assert title == "Defesa de mestrado de Maria Silva", title
assert category == "Pesquisa"
title, _, _, _ = mod.editorial("O grupo realizou uma atividade " + "com informações detalhadas " * 20, day)
assert len(title) <= 100
assert title.endswith("14/12/2026"), title
title, summary, _, category = mod.editorial("", day)
assert "GPENSC" in title and "14/12/2026" in title
assert "publicação original" in summary
assert category == "Institucional"
print("Importação editorial: testes de extração aprovados.")

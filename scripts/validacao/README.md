# Testes do site e do painel

Execute na raiz do repositório. Os arquivos de conteúdo continuam em `data/`. As rotinas de teste não precisam de credenciais de edição.

## Antes de publicar

O [fluxo de publicação](../../.github/workflows/publish.yml) instala as dependências, gera o inventário de mídias e executa as verificações. Para repetir os testes locais, use Python com PyYAML e Node.js 22.

```sh
python3 scripts/validacao/validar-painel.py
python3 scripts/validacao/auditar-site.py
python3 scripts/validacao/validar-acervo-instagram.py
python3 scripts/validacao/testar-importacao-instagram.py
node scripts/validacao/testar-maintenance.js
node scripts/validacao/testar-lote.js
```

A auditoria estática confere as páginas, os atalhos de pesquisa da página inicial, o menu, as inclusões, os redirecionamentos e os recursos das árvores 2D e 3D. Os testes do painel simulam o envio, a recuperação de rascunhos e conflitos de edição.

## Testes de navegador

O [fluxo móvel](../../.github/workflows/auditar-mobile.yml) pode ser iniciado manualmente no GitHub Actions. Para reproduzi-lo localmente, instale as dependências em uma cópia de trabalho.

```sh
npm install --no-save --no-package-lock playwright js-yaml@4.1.0
npx playwright install --with-deps chromium webkit
node scripts/validacao/auditar-painel-mobile.cjs
```

O painel inicia seu próprio servidor e usa Chromium em 320, 390, 430 e 980 px. O relatório fica em `mobile-qa/`.

Para o site, sirva a raiz do HTML compilado. No exemplo, `_site/` contém a saída finalizada da publicação. Também é possível servir uma cópia de `render-published` no lugar de `_site/`.

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory _site
```

Em outro terminal, na raiz do projeto, execute os dois navegadores.

```sh
BROWSER=chromium node scripts/validacao/auditar-site-mobile.mjs
BROWSER=webkit node scripts/validacao/auditar-site-mobile.mjs
```

O teste percorre 320, 360, 375, 390 e 430 px. Ele verifica a abertura das páginas HTML, o menu, as tabelas, a agenda, os títulos dos podcasts, as listas expansíveis e a árvore. Quando o modo 3D está disponível, o teste alterna entre as duas vistas. A entrada do painel é verificada sem enviar credenciais. Os resultados ficam em `mobile-report/`.

## Outras rotinas

- `auditar-links-externos.py` consulta endereços externos. A execução periódica é independente da publicação.
- `verificar-portabilidade.py` aponta referências que precisam de revisão na transferência de infraestrutura. Use `--estrito` ao validar o destino.
- `../monitoramento/acesso.mjs` verifica os serviços de entrada sem enviar códigos.

Veja também os [critérios de homologação](../../docs/HOMOLOGACAO.md).

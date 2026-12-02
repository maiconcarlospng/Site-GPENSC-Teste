# Mapa do repositório

[Índice da documentação](README.md)

| Área | Localização | O que contém |
| --- | --- | --- |
| Páginas públicas | [Raiz](../) | Arquivos `.qmd` com os nomes das URLs publicadas. `index.qmd` abre a página inicial. |
| Configuração do site | [`_quarto.yml`](../_quarto.yml) e [`_variables.yml`](../_variables.yml) | Menu, tema, variáveis, idiomas, recursos e composição da página. |
| Componentes Quarto | [`partials/`](../partials/) | Trechos reutilizados, agrupados abaixo por assunto. |
| Geração de conteúdo | [`R/`](../R/) | Leitura dos YAML, filtros e geração de cartões e listagens. |
| Estilos e interações | [`styles.css`](../styles.css), [`custom.scss`](../custom.scss) e [`js/`](../js/) | Tema, responsividade e funcionalidades do navegador. As folhas adicionais estão listadas no Quarto. |
| Painel administrativo | [`admin/`](../admin/) | Interface principal, editor Sveltia, formulários, fila, edição em lote, mídia, planilhas e manutenção. |
| Cadastros | [`data/`](../data/) | Notícias, eventos, equipe e demais registros, com configuração institucional em `data/configuracoes/`. |
| Mídias | [`img/`](../img/) | Imagens, materiais e outros arquivos públicos referenciados pelo site e pelo painel. |
| Rotinas Python e Node | [`scripts/`](../scripts/) | Validação, processamento de saída e importação de mídia. |
| Automação | [`.github/workflows/`](../.github/workflows/) | Workflows de publicação do Quarto, auditoria mobile e sincronização do Instagram. |
| Serviços de acesso e métricas | [`admin-access-worker/`](../admin-access-worker/) e [`analytics-worker/`](../analytics-worker/) | Código e configuração de deploy dos Workers do Cloudflare. |
| Documentação | [`docs/`](README.md) | Mapas, manuais, operação, publicação e transferência institucional. |

## Rotas públicas

| Entrada | Páginas |
| --- | --- |
| Página inicial | `index.qmd` |
| Menu principal | `grupo.qmd`, `historia.qmd`, `parcerias.qmd`, `linhas.qmd`, `arvore.qmd`, `extensao.qmd`, `ensino.qmd`, `biblioteca.qmd`, `multimidia.qmd` (Podcasts), `noticias.qmd`, `agenda.qmd` e `contato.qmd` |
| Rodapé | `pesquisa.qmd`, além das rotas de grupo, agenda, contato e painel |
| Links internos e painel | `projetos.qmd`, `publicacoes.qmd`, `teses.qmd`, `conteudos.qmd`, `ciencia-sociedade.qmd`, `resultados.qmd` e `metodos.qmd` |
| Notícias e URLs antigas | `noticia.qmd` é o modelo de detalhes. A finalização gera detalhes e paginação, registros do Instagram, sitemap e os [redirecionamentos de compatibilidade](../scripts/publicacao/redirecionamentos.json). |

`_quarto.yml` lista as 22 páginas renderizadas. Os componentes em `partials/` entram por inclusão. Os protótipos foram reunidos em [docs/arquivo/](arquivo/).

## Componentes das páginas

| Pasta | Conteúdo |
| --- | --- |
| [`partials/institucional/`](../partials/institucional/) | Quem somos, história, contato e parcerias |
| [`partials/academico/`](../partials/academico/) | Ensino, extensão e projetos |
| [`partials/agenda/`](../partials/agenda/) | Calendário, dados de eventos e listagens da agenda |
| [`partials/comunicacao/`](../partials/comunicacao/) | Notícias, podcasts, episódios e atalho do Instagram |
| [`partials/acervo/`](../partials/acervo/) | Materiais educativos e livros |
| [`partials/impacto/`](../partials/impacto/) | Resultados e impacto social |

## Rotinas de manutenção

| Pasta | Conteúdo |
| --- | --- |
| [`scripts/validacao/`](../scripts/validacao/) | Auditoria de rotas e inclusões Quarto, verificação de YAML e testes locais do painel. |
| [`scripts/publicacao/`](../scripts/publicacao/) | Inventário de mídias e finalização das notícias e do sitemap após o Quarto. |
| [`scripts/instagram/`](../scripts/instagram/) | Importação do Instagram e arquivamento de capas em compilação. |

A branch `main` guarda os arquivos usados para editar e compilar. O Quarto gera `_site/` localmente. O GitHub Actions sincroniza a saída em `render-published` e publica no GitHub Pages. O Render usa a branch gerada quando está conectado ao repositório.

Para editar conteúdo ou layout, escolha o arquivo na `main` e consulte o [pipeline de publicação](publicacao.md).

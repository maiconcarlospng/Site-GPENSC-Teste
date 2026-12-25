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
| Automação | [GitHub Actions](../.github/workflows/) | Publicação, sincronização do Instagram, links externos, testes móveis e geração de manuais. |
| Serviço de acesso | [`admin-access-worker/`](../admin-access-worker/) | Código e configuração de deploy do Worker de acesso da Cloudflare. |
| Documentação | [`docs/`](README.md) | Mapas, manuais, operação, publicação e transferência institucional. |

## Componentes das páginas

| Pasta | Conteúdo |
| --- | --- |
| [`partials/institucional/`](../partials/institucional/) | Quem somos, história, contato e parcerias |
| [`partials/academico/`](../partials/academico/) | Ensino, extensão e projetos |
| [`partials/agenda/`](../partials/agenda/) | Calendário, dados de eventos e listagens da agenda |
| [`partials/comunicacao/`](../partials/comunicacao/) | Notícias, podcasts, episódios e componentes de comunicação |
| [`partials/acervo/`](../partials/acervo/) | Materiais educativos e livros |
| [`partials/impacto/`](../partials/impacto/) | Resultados e impacto social |

## Navegação e compatibilidade

A navegação ativa está em [`_quarto.yml`](../_quarto.yml). Há também páginas acessadas pelo rodapé, por links internos e pelo painel. Consulte [`scripts/publicacao/redirecionamentos.json`](../scripts/publicacao/redirecionamentos.json) para os endereços mantidos por compatibilidade.

## Rotinas de manutenção

| Pasta | Conteúdo |
| --- | --- |
| [`scripts/validacao/`](../scripts/validacao/README.md) | Testes estáticos e de navegador do site e do painel, fila, importação, links externos e portabilidade. |
| [`scripts/publicacao/`](../scripts/publicacao/) | Inventário de mídias e finalização das notícias e do sitemap após o Quarto. |
| [`scripts/instagram/`](../scripts/instagram/) | Importação do Instagram e arquivamento de capas em compilação. |

A branch `main` guarda os arquivos usados para editar e compilar. O Quarto gera `_site/` localmente. O GitHub Actions sincroniza a saída em `render-published` e publica no GitHub Pages. O Render usa a branch gerada quando está conectado ao repositório.

Para editar conteúdo ou layout, escolha o arquivo na `main` e consulte o [pipeline de publicação](publicacao.md).

O Worker OAuth usa um repositório separado, identificado no [manual de administração](MANUAL_ADMINISTRACAO_GPENSC.md). O painel principal é `admin/app.html`; o editor Sveltia alternativo é `admin/cms.html`. `admin/maintenance.js` implementa gestão editorial e manutenção técnica; `admin/lote-edicoes.js` controla a fila. A galeria da home usa `js/galeria-home.js`, `site-density.css` e estilos específicos em `index.qmd`. `partials/institucional/sobre.qmd` e `js/equipe-progressiva.css` controlam perfis e e-mail expansível. A branch `editorial-auditoria` contém o relatório de links, não a fonte do site. O [guia de validação](../scripts/validacao/README.md) separa os testes móveis do site e do painel. Os PDFs de entrega ficam em `docs/pdf/` e são derivados das fontes Markdown. Consulte [HOMOLOGACAO.md](HOMOLOGACAO.md).

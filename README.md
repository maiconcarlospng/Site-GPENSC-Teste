<p align="center">
  <img src="img/logo_gpensc.png" alt="Marca institucional do GPENSC" width="120">
</p>

<h1 align="center">GPENSC · Site institucional</h1>

<p align="center">
  <strong>Grupo de Pesquisa e Ensino em Nutrição e Saúde Coletiva</strong><br>
  Escola de Nutrição · Universidade Federal de Ouro Preto
</p>

<p align="center">
  <a href="https://maiconcarlospng.github.io/Site-GPENSC-Teste/"><strong>Acessar o site</strong></a>
  &nbsp;·&nbsp;
  <a href="https://maiconcarlospng.github.io/Site-GPENSC-Teste/admin/"><strong>Abrir o painel</strong></a>
  &nbsp;·&nbsp;
  <a href="docs/COMO-EDITAR.md"><strong>Manual de edição</strong></a>
</p>

<p align="center">
  <img alt="Quarto" src="https://img.shields.io/badge/Quarto-site-1F4D2B?style=flat-square">
  <img alt="R" src="https://img.shields.io/badge/R-componentes-5F9A3E?style=flat-square">
  <img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub%20Pages-publica%C3%A7%C3%A3o-D9731F?style=flat-square">
</p>

## Comece aqui

| Se você quer | Abra |
| --- | --- |
| Editar o conteúdo e entender os formulários | [Manual de edição](docs/COMO-EDITAR.md) |
| Encontrar uma pasta, página, script ou configuração | [Mapa do repositório](docs/estrutura.md) |
| Gerenciar acessos, rascunhos e publicações no painel | [Operação do painel](docs/operacao-do-painel.md) |
| Entender o pipeline ou verificar uma atualização | [Validação, compilação e publicação](docs/publicacao.md) |
| Rodar o site localmente e consultar o código | [Referência técnica](docs/referencia-tecnica.md) |
| Transferir o site, contas e serviços para o grupo | [Portabilidade institucional](docs/portabilidade.md) |

[Índice completo da documentação](docs/README.md)

## Arquitetura e funcionamento

O GPENSC usa Quarto e R para transformar arquivos YAML, páginas `.qmd` e componentes em um site estático. O painel em `/admin/` gera rascunhos e envia as edições revisadas ao GitHub. O GitHub Actions executa as verificações e publica o resultado no GitHub Pages.

### Como o código cria uma página

O Quarto renderiza as páginas listadas em `_quarto.yml` e inclui os componentes em `partials/`. O [mapa do repositório](docs/estrutura.md) registra as rotas do menu, as páginas secundárias e os redirecionamentos. O R lê os registros de `data/`. O HTML, as mídias, os estilos e o painel compilados vão para `_site/`. A etapa de finalização gera as páginas individuais de notícias e o sitemap. [Ver o fluxo de geração](docs/publicacao.md#como-o-código-cria-uma-página)

### O que acontece ao clicar em Publicar no painel?

O painel confirma o envio ao GitHub. O commit em `main` inicia a validação e a compilação. O conteúdo novo aparece no site após o deploy bem-sucedido. [Ver o fluxograma](docs/publicacao.md#o-que-acontece-ao-clicar-em-publicar-no-painel) · [Acompanhar no GitHub Actions](https://github.com/maiconcarlospng/Site-GPENSC-Teste/actions)

## Portabilidade futura para a conta do GPENSC

O repositório ainda está na conta de desenvolvimento. O plano documenta os backups, a transferência do GitHub e a configuração institucional de OAuth, Pages, Render, Instagram e Umami. [Abrir o plano de portabilidade](docs/portabilidade.md)

## Licença e uso

Este repositório foi desenvolvido como ambiente de trabalho para o GPENSC. Antes de definir uma licença pública ou permitir reutilização, o grupo deve decidir quem detém os direitos do código, dos textos, das fotografias, dos logotipos e dos demais materiais. A disponibilidade pública do repositório não significa que todas as imagens e marcas possam ser reutilizadas livremente.

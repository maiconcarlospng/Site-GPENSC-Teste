# Arquitetura e desenvolvimento do site

[Voltar ao índice da documentação](README.md)

## Arquitetura e funcionamento

O site público é estático. O navegador recebe arquivos HTML, CSS, JavaScript, imagens e dados públicos; não existe um servidor R executando a cada visita. R e Quarto são usados durante a compilação, no GitHub Actions ou no computador de desenvolvimento.

O caminho da edição à publicação está no [fluxo de publicação](publicacao.md).

| Tecnologia/serviço | Função |
|---|---|
| **Quarto** | Compila páginas `.qmd`, navegação, tema e recursos do site. |
| **R** | Lê os YAML e produz cartões, listagens, galeria, agenda e componentes. |
| **YAML em `data/`** | Armazena notícias, eventos, equipe, projetos, publicações e demais conteúdos. |
| **Painel próprio (`admin/app.*`)** | Interface principal para resumo, edição, configuração, galeria e planilhas. |
| **Sveltia CMS (`admin/cms.html`)** | Editor alternativo, mantido para acesso às funções do CMS. |
| **Cloudflare Worker de autenticação** | Intermedeia o OAuth do GitHub; não deve expor Client Secret. |
| **Cloudflare Worker de acesso** | Valida o código de colaboradores e faz proxy restrito para a API do repositório, sem entregar o token GitHub ao navegador. |
| **Cloudflare Web Analytics** | Recebe os eventos de navegação do site e fornece estatísticas de acesso. |
| **GitHub Actions** | Valida, compila e publica o site. |
| **GitHub Pages** | Hospeda a versão estática publicada. |

**Regra importante:** salvar no painel não altera diretamente o HTML já publicado. O painel cria um commit no repositório. A mudança pública só aparece depois que a execução do GitHub Actions publicar com sucesso.


### Organização das páginas públicas

A navegação principal é dividida entre **O GPENSC**, **Pesquisa**, **Extensão**, **Ensino**, **Divulgação científica**, **Notícias**, **Agenda** e **Contato**. Quem somos, história e parcerias estão em O GPENSC. Linhas de pesquisa e Árvore do Conhecimento estão em Pesquisa.

A página inicial apresenta o grupo, a galeria institucional, atalhos de pesquisa e a Árvore do Conhecimento. O bloco de notícias mostra até quatro registros reais, com cartões em desktop e uma notícia em destaque seguida de lista compacta no celular. A home também mostra as atividades do mês. Na Agenda, o calendário permite navegar por mês, e a lista expansível de atividades anteriores mostra até cinco eventos recentes. O índice de pesquisa está em `pesquisa.qmd`. Materiais e podcasts são publicados em `biblioteca.qmd` e `multimidia.qmd`.

As páginas de projetos mantêm sua identidade própria; os destaques de Extensão não devem ser repetidos na tabela de outros projetos. Se não houver projetos adicionais ou coordenadas de parcerias, essas seções não exibem um segundo aviso vazio. O conteúdo segue editável pelos dados YAML e pelo painel administrativo.

## Mapa dos principais arquivos

| Caminho | Responsabilidade |
|---|---|
| `index.qmd` | Página inicial, apresentação, pesquisas, notícias e chamada da agenda. |
| `agenda.qmd` | Agenda completa, próximos eventos e anteriores. |
| Outros arquivos `*.qmd` | Páginas públicas: Quem somos, notícias, pesquisa, ensino, publicações, contato etc. |
| `R/helpers.R` | Leitura dos dados YAML e funções R reutilizadas. |
| `data/*.yml` | Registros e conteúdos públicos. |
| `data/configuracoes/*.yml` | Textos e controles institucionais editáveis. |
| `analytics.html` | Script do Cloudflare Web Analytics incluído no cabeçalho do site. |
| `admin-access-worker/worker.js` | Validação do código de acesso, sessão temporária e proxy GitHub restrito. |
| `admin-access-worker/README.md` | Publicação do acesso por código e configuração segura dos Secrets. |
| `admin/index.html` | Redireciona `/admin/` para o painel próprio. |
| `admin/app.html`, `admin/app.js`, `admin/app.css` | Painel principal personalizado. |
| `admin/cms.html` | Entrada alternativa do Sveltia CMS. |
| `admin/config.yml` | Backend, 15 coleções de conteúdo, 11 configurações e campos/widgets. |
| `admin/galeria-multipla.js` | Widget de galeria para o Sveltia. |
| `admin/excel-button.js`, `admin/planilhas.js` | Recursos relacionados a planilhas/importação e exportação. |
| `_quarto.yml` | Recursos, navegação, estilos, inclusão do rastreador e rodapé. |
| `_variables.yml` | Variáveis gerais legadas e compatibilidade. |
| `styles.css` | Folha principal consolidada do site, carregada diretamente pelo Quarto. |
| `custom.scss` | Paleta e tipografia do tema Quarto/Bootstrap. |
| `lupa.html` | Seletor PT/EN/ES e carregamento de scripts de galeria, notícias e carrosséis. |
| `.github/workflows/publish.yml` | Validação, compilação e publicação. |
| `README.md` | Documentação de arquitetura, operação e migração. |
| `COMO-EDITAR.md` | Guia complementar de edição. |

A identidade visual do site está consolidada em `styles.css`. Não crie novos arquivos CSS com sufixos de versão: atualize as folhas existentes.

### Onde alterar cada parte

| Alteração desejada | Arquivos para consultar |
|---|---|
| Conteúdo de notícias, eventos, equipe etc. | Painel e YAML correspondente em `data/`. |
| Campos e coleções do CMS | `admin/config.yml`. |
| Formulários e funções do painel próprio | `admin/app.js` e `admin/app.css`. |
| Login do painel | `admin/app.js`, `admin/config.yml` e Worker OAuth. A entrada por código usa `admin-access-worker/`. |
| Como os dados são lidos ou apresentados | `R/helpers.R` e página `.qmd` relacionada. |
| Estrutura da página inicial | `index.qmd`. |
| Menu, recursos e rodapé | `_quarto.yml`. |
| Estilos da home e agenda | `styles.css`, `home-refinamentos.css` e `js/agenda-mensal.css`. |
| Rastreamento e relatórios de acesso | `analytics.html` e o painel Cloudflare Web Analytics. |
| Compilação e publicação | `.github/workflows/publish.yml`. |

## Desenvolvimento local

### Requisitos

- Git;
- R;
- Quarto CLI;
- RStudio (opcional, recomendado);
- pacotes R utilizados pelo projeto.

Instale R em https://cran.r-project.org, RStudio em https://posit.co/download/rstudio-desktop e Quarto em https://quarto.org/docs/get-started/.

No console do R:

```r
install.packages(c(
  "readr", "dplyr", "htmltools", "DT", "plotly",
  "yaml", "knitr", "rmarkdown", "here", "purrr",
  "stringr", "lubridate"
))
```

### Clonar e visualizar

```bash
git clone https://github.com/maiconcarlospng/Site-GPENSC-Teste.git
cd Site-GPENSC-Teste
quarto preview
```

Para gerar o mesmo HTML preparado para publicação, compile e finalize as páginas:

```bash
python3 -m pip install lxml PyYAML
quarto render
python3 scripts/publicacao/finalizar-site.py
```

A finalização gera as páginas individuais das notícias, a paginação por categoria e o sitemap.

O resultado é gerado em `_site/`. Essa pasta é artefato de publicação; não edite os arquivos gerados como substitutos das fontes.

### Sincronizar trabalho local com o painel

Como o painel grava commits diretamente em `main`, atualize sua cópia antes de editar:

```bash
git pull --rebase
git status
```

Depois de alterar:

```bash
git add .
git commit -m "Descreva a alteração"
git pull --rebase
git push
```

Revise cuidadosamente `git status`. Não inclua tokens, chaves, segredos, arquivos temporários ou dados pessoais que não devam ser publicados.

## Cuidados de manutenção e segurança

- Não edite manualmente o HTML dentro de `_site/`; altere as fontes Quarto/R/CSS/YAML.
- Ao criar um campo no CMS, atualize `admin/config.yml`, a leitura correspondente em `R/helpers.R` e a apresentação da página.
- Ao adicionar um novo CSS ao `_quarto.yml`, adicione-o também ao filtro de caminhos e às chaves de cache do workflow, e à lista de CSS validada quando aplicável.
- Preserve os campos e a estrutura já usados pelos dados YAML.
- Não altere IDs de linhas de pesquisa já referenciados por projetos/publicações.
- Confira o comportamento de desktop e celular.
- Teste a galeria, upload de imagens, importação/exportação e formulários depois de alterações no painel.
- Não publique Client Secrets, API keys, tokens do GitHub ou credenciais do Cloudflare.
- O painel grava diretamente na branch `main`; combine permissões e revisão editorial antes de liberar o uso por uma equipe ampla.
- A publicação de fotos, nomes, Lattes, ORCID e demais dados pessoais depende das autorizações institucionais aplicáveis.

## Guia técnico dos scripts e arquivos de configuração

Esta seção explica **como o código-fonte se transforma no site publicado** e distingue configuração, dados, apresentação e automação. Ela complementa o [manual de edição](COMO-EDITAR.md): quem apenas cadastra conteúdo deve usar o painel; quem altera estrutura ou comportamento precisa entender os arquivos abaixo.

### O que é cada extensão?

| Extensão | Papel no GPENSC | Exemplo |
| --- | --- | --- |
| `.yml` / `.yaml` | Configuração ou dados estruturados, com chaves, listas e indentação | `_quarto.yml`, `data/equipe.yml` |
| `.qmd` | Página-fonte do Quarto, combinando texto, HTML e blocos executáveis | `pesquisa.qmd` |
| `.R` | Funções que leem dados e geram trechos de conteúdo na compilação | `R/helpers.R` |
| `.js` | Comportamento interativo no navegador ou scripts executados com Node | `js/arvore.js`, `admin/app.js` |
| `.css` / `.scss` | Estilos, cores, espaçamento e responsividade | `styles.css`, `custom.scss` |
| `.html` | Estruturas e entradas do painel, além de componentes HTML | `admin/app.html` |
| `.py` | Validação, auditoria, inventário e processamento de conteúdo | `scripts/validacao/validar-painel.py` |
| `.md` | Documentação em Markdown | `README.md` |

### YAML: configuração não é a mesma coisa que conteúdo

**1. `_quarto.yml` — configuração central do site.** Define `project.type: website`, quais páginas `.qmd` são renderizadas, recursos copiados para o resultado (como `img/**`, `js/**`, `admin/**` e `data/**`), idioma, título, favicon e navegação. Mudar um caminho ou nome de página aqui exige conferir a existência do arquivo correspondente. Os caminhos do menu podem apontar para arquivos `.qmd`; o Quarto converte esses destinos para HTML durante a publicação.

**2. `_variables.yml` — variáveis reutilizáveis.** Centraliza valores que podem ser referenciados nas páginas Quarto, evitando repetir textos fixos. Antes de mudar uma chave, procure onde ela é utilizada.

**3. `data/*.yml` — conteúdo editorial.** Arquivos como `data/noticias.yml`, `data/eventos.yml`, `data/linhas.yml`, `data/projetos.yml` e `data/equipe.yml` armazenam registros que as páginas leem durante a compilação. Alterar um registro não significa alterar o layout.

**4. `data/configuracoes/*.yml` — preferências institucionais.** Guardam textos e opções das seções, como identidade, parcerias, página inicial, agenda, contato e rodapé. O nome do arquivo não é necessariamente o rótulo exibido no painel.

**5. `admin/config.yml` — esquema compartilhado dos cadastros.** Descreve coleções, campos, tipos de entrada, validações e relações do painel próprio e do editor alternativo. Ele **não substitui** o código do painel próprio em `admin/app.js`. Ao criar um campo, confira também o formulário do painel principal, os leitores R e as páginas que o utilizam.

**6. `.github/workflows/publish.yml` — automação do GitHub Actions.** Apesar de também ser YAML, não é um arquivo de conteúdo: define quando e como validar, compilar e publicar o projeto.

Exemplo didático de YAML (não substituir diretamente um arquivo real por este exemplo):

```yaml
itens:
  - id: exemplo-01
    titulo: "Título de exemplo"
    ativo: true
    palavras_chave:
      - nutricao
      - saude-coletiva
```

A indentação define a hierarquia; `-` inicia um item de lista; valores entre aspas são textos; `true` é booleano. Use espaços, não tabulações. **Os nomes dos campos precisam seguir o esquema do arquivo real**: esse exemplo apenas demonstra a sintaxe.

### Como o código cria uma página

[Fluxo da geração de HTML e publicação](publicacao.md#como-o-código-cria-uma-página)

As páginas `.qmd` definem o conteúdo e invocam, quando necessário, funções de `R/` para transformar os registros YAML em componentes. O Quarto renderiza o conjunto para HTML e incorpora ou copia os recursos estáticos. O diretório `_site/` é **resultado gerado**, não a fonte preferencial para alterações permanentes. JavaScript de interações como a árvore, as galerias e o painel é executado no navegador; R não precisa ficar rodando no servidor público.

### O que acontece ao clicar em Publicar no painel?

1. O painel próprio (`admin/app.html`, `admin/app.js` e `admin/app.css`) prepara e grava mudanças no repositório GitHub, após autenticação e autorização.
2. Um commit em `main` que altera caminhos monitorados inicia o workflow `.github/workflows/publish.yml`; também existe execução manual (`workflow_dispatch`).
3. A etapa **validate-panel** gera o inventário de materiais e executa verificações em Python e Node, incluindo YAML, referências, arquivos estáticos e rotinas do Instagram.
4. A etapa **build** decide entre atualização rápida de CSS/JS estáticos e compilação completa. Na compilação completa, instala Quarto e dependências R, prepara as imagens e executa `quarto render` seguido da finalização das notícias e do sitemap.
5. O resultado de `_site/` é sincronizado na branch `render-published`, enviado como artefato e implantado no **GitHub Pages** pela etapa **deploy**.
6. Se a validação ou a compilação falhar, a nova versão não deve ser considerada publicada. Consulte a aba **Actions** para identificar o erro.

O workflow monitora os caminhos indicados no próprio `on.push.paths`. **Alterar apenas o README não está entre os gatilhos listados atualmente**, portanto uma atualização de documentação não implica reconstrução automática do site.

### Outros scripts e integrações

| Caminho | Responsabilidade |
| --- | --- |
| `R/helpers.R` | Funções e estruturas auxiliares usadas na geração de conteúdo |
| `js/arvore.js` | Interação e apresentação da Árvore do Conhecimento |
| `js/galeria-home.js` e `js/galeria-sobre.js` | Galerias independentes da home e da página institucional |
| `admin/app.js` | Interface, leitura, edição e publicação pelo painel próprio |
| `admin/config.yml` | Campos e coleções do painel próprio e do Sveltia alternativo |
| `scripts/validacao/validar-painel.py` | Validação da configuração e dos arquivos do painel |
| `scripts/validacao/auditar-site.py` | Auditoria de links, páginas e recursos |
| `scripts/publicacao/gerar-inventario-materiais.py` | Inventário de referências aos materiais do site |
| `scripts/validacao/validar-acervo-instagram.py` | Verificação de integridade do acervo Instagram |
| `scripts/instagram/arquivar-capas-instagram.py` | Preparação das capas das publicações importadas |
| `admin-access-worker/worker.js` | Serviço Cloudflare para acesso por código e operações autorizadas |

Os Workers são serviços externos: publicar o Quarto no GitHub Pages **não configura automaticamente** os Secrets, rotas, permissões ou deploys do Cloudflare. O mesmo vale para a configuração do Cloudflare Web Analytics e para o OAuth do GitHub. Na transferência para o GPENSC, revise todas as URLs, contas, credenciais e variáveis de ambiente seguindo o guia de portabilidade.

### Onde alterar cada coisa, sem quebrar o site?

- **Texto, notícia, equipe, evento ou projeto:** preferencialmente pelo painel; os dados ficam em `data/`.
- **Campos disponíveis no editor:** revise `admin/config.yml` e a implementação do painel próprio.
- **Menu, páginas, favicon ou recursos incluídos:** `_quarto.yml` e páginas `.qmd`.
- **Cores, tipografia e responsividade:** CSS/SCSS; verifique a ordem de carregamento antes de criar outra regra.
- **Galeria, árvore ou comportamento interativo:** arquivos JavaScript correspondentes, preservando a estrutura de dados e os controles de acessibilidade.
- **Publicação e validação:** `.github/workflows/publish.yml`; teste antes de mudar permissões ou etapas.

Para uma mudança estrutural, faça um commit isolado, confira as validações em **Actions**, abra o site em desktop e celular e verifique se a edição pelo painel continua funcionando. Nunca publique tokens, Client Secrets, códigos de acesso ou credenciais em arquivos versionados.

## Minissite Vi no Rótulo

A página `vi-no-rotulo.qmd` atualmente redireciona para o projeto Vi no Rótulo na página de Extensão; o antigo CSS do minissite foi descontinuado. A área de publicações é editável no painel administrativo, em **Vi no Rótulo · Minissite**, salvando em `data/vi-no-rotulo.yml`. Os conteúdos não são importados automaticamente do Instagram: somente registros cadastrados e autorizados aparecem no site. O canal oficial permanece em https://www.instagram.com/vinorotulo/.

## Componentes editoriais e ajustes da home

`admin/maintenance.js` reúne revisão periódica, calendário, busca, histórico e relatório de links; a fila fica em `admin/lote-edicoes.js`. O workflow `auditar-links.yml` executa `scripts/validacao/auditar-links-externos.py` e publica em branch própria. O importador mantém a legenda original e a situação de revisão nos registros novos. A home não exibe contadores de linhas, projetos e egressos; a galeria tem controles inferiores em `js/galeria-home.js`, `site-density.css` e `index.qmd`. Os botões de e-mail usam `details/summary` em `partials/institucional/sobre.qmd`; os endereços permanecem no HTML público.

## Estabilidade, auditoria e documentação PDF

`admin/app.js` limita leituras com AbortController, realiza atualização conjunta dos dados e SHAs, protege a navegação e compara os campos do editor para detectar mudanças. `admin/app.html` contém o aviso de descarte, regras de responsividade e áreas de toque. `admin/login.css` define o degradê e o contraste. `scripts/validacao/testar-maintenance.js` testa regressões, fila e conflito com API simulada. `scripts/validacao/auditar-mobile.cjs` e `.github/workflows/auditar-mobile.yml` executam Chromium com toque em quatro larguras sem gravações remotas. A auditoria de links é semanal, manual e também executada ao atualizar sua rotina. Consulte [HOMOLOGACAO.md](HOMOLOGACAO.md) para resultados e limitações. Os PDFs em `docs/pdf/` são derivados dos manuais Markdown, não fontes independentes.

# Como editar o site do GPENSC

> Para a edição cotidiana, comece pelo [guia das professoras e colaboradores](GUIA-DAS-PROFESSORAS.md). As instruções de código deste documento são opcionais e destinadas à manutenção técnica.


Guia para quem está começando. A regra central:

> **O conteúdo mora nos arquivos `.yml` da pasta `data/`, e você os edita pelo painel `/admin/`. O visual mora em `styles.css` e `custom.scss`. As páginas `.qmd` só juntam os dois.**

Para o trabalho cotidiano, use somente o **painel**. Os textos institucionais disponíveis em Configurações são gravados em `data/configuracoes/`; `_variables.yml` e o restante do código ficam a cargo do responsável técnico. Consulte o [README principal](../README.md) e o [guia de operação](operacao-do-painel.md).

---

## 1. Editar pelo painel (o jeito do dia a dia)

1. Abra o site do GPENSC e escolha **Admin** no rodapé.
2. Entre com sua conta GitHub autorizada ou com o código de acesso fornecido pela coordenação.
3. Abra a seção que deseja editar. As alterações no painel principal entram em uma fila de revisão.
4. Em **Revisar e publicar**, confira os rascunhos e publique o lote aprovado. O painel grava o lote na branch configurada para o site.
5. Em **Manutenção técnica → Publicações**, acompanhe a execução até o deploy. Depois, abra a página pública e confira o resultado.

O [guia de operação](operacao-do-painel.md) reúne os procedimentos de acesso, revisão e manutenção.

### Regras ao preencher

1. **Datas** sempre no formato `AAAA-MM-DD` (ex.: `2026-10-25`).
2. **Campos opcionais** podem ficar vazios: o site só mostra o link ou a foto se houver conteúdo.
3. **Imagens enviadas pelo painel** ficam na pasta `img/` e já funcionam sozinhas.
4. **Não mude o `ID`** de uma linha de pesquisa depois de criado, porque projetos e publicações usam esse código para se ligar a ela.

---

## 2. Mapa dos arquivos

| Arquivo | Para que serve | Mexo sempre? |
|---|---|---|
| `data/*.yml` | **Todo o conteúdo** (notícias, agenda, equipe, projetos, publicações, etc.). Editado pelo painel | **Sim (pelo painel)** |
| `img/` | Imagens enviadas pelo painel, logos e fotos | Sim |
| `img/galeria/`, `img/noticias/`, `img/pesquisas/`, `img/equipe/` | Pastas de imagens organizadas manualmente (cada uma pode ter um LEIA-ME.txt) | Às vezes |
| `admin/config.yml` | Define as seções e os campos do painel | Raramente |
| `_variables.yml` | Textos curtos: nome do grupo, resumo, missão, e-mail, Instagram, links | Às vezes |
| `_quarto.yml` | Menu, rodapé, tema | Raramente |
| `custom.scss` | **Cores e fontes** | Para mudar o visual |
| `styles.css` | Aparência de cartões, topo, linha do tempo etc. | Para mudar o visual |
| `*.qmd` | Uma página cada (`index.qmd` = início) | Raramente |
| `R/helpers.R` | Lê os `.yml` e define funções (`cartoes`, `tem`...) | Só para criar coisas novas |
| `lupa.html` | Seletor PT/EN/ES e carregamento de scripts de galeria, notícias e carrosséis | Quase nunca |
| `.github/workflows/publish.yml` | Receita que compila e publica o site sozinha | Quase nunca |

Os arquivos de código têm **comentários explicando cada bloco**. Em R e YAML: `#`; em SCSS: `//`; em CSS: `/* */`; em `.qmd` e HTML: `<!-- -->`.

---

## 3. Tarefas do dia a dia

| Quero... | No painel, seção | Observações |
|---|---|---|
| Colocar **fotos do grupo no topo da home** | Institucional → Galeria da página inicial | O painel controla as fotos da faixa inicial |
| Adicionar **notícia** | Notícias | Escolha uma categoria e informe título, data e resumo. A capa tem uma alternativa visual quando a imagem está ausente. O link de origem é opcional. |
| Adicionar **evento** na agenda | Agenda | `tipo` ex.: Aula aberta, Workshop, Curso |
| Registrar **defesa ou qualificação** | Pesquisa → Teses e dissertações | `nível`: Mestrado/Doutorado. `etapa`: Defesa/Qualificação. `link` (opcional) vira "Acessar" na página Teses e dissertações |
| Adicionar **episódio do GPENSC no Ar** | Divulgação científica → Podcasts | Informe o título e o link do episódio quando disponível. |
| Adicionar **linha de pesquisa** | Pesquisa → Linhas de pesquisa | O `ID` (L1, L2...) é usado em projetos e publicações |
| Adicionar **integrante** | Equipe → Integrantes e egressos | Selecione Líderes, Pesquisadores ou Colaboradores; para antigos integrantes, registre a situação Egresso. O nome direciona ao Lattes quando cadastrado, o e-mail aparece ao abrir o botão e os egressos ficam recolhidos. Sem foto, aparecem as iniciais. |
| Adicionar **livro** | Divulgação científica → Livros | |

| Adicionar **projeto** | Pesquisa → Projetos ou Extensão | `tipo` = Pesquisa ou Extensão (os de Extensão aparecem em **Extensão**) |
| Adicionar **publicação** | Pesquisa → Publicações | A referência é montada sozinha. O `DOI` vira link |
| Adicionar **logo de apoio** (UFOP, CNPq, FAPEMIG...) | Institucional → Apoio e parceiros | Use PNG com fundo transparente |

### Como os cadastros aparecem na home e na Agenda

- **Últimas notícias** exibe até quatro registros reais, em ordem decrescente de data. No computador, os cartões são distribuídos em quatro colunas nas telas largas e em duas nas intermediárias. No celular, a primeira notícia tem destaque e as demais aparecem com miniatura, título e data.
- **Consultar atividades anteriores** exibe até cinco eventos recentes. Para as demais datas, navegue pelos meses no calendário da Agenda.

### Ajustes feitos diretamente no código

| Quero... | Edite | Observações |
|---|---|---|
| Mudar **nome, resumo, missão, e-mail, Instagram** | `_variables.yml` | Aparecem nas páginas com `{{< var nome >}}` |
| Trocar uma **logo do site** | arquivo em `img/` | Mantenha o mesmo nome do arquivo |
| Mudar uma **cor** | `custom.scss` (e as variáveis `--gp-*` no topo do `styles.css`) | Troque o código `#RRGGBB` |
| Mexer no **menu** | `_quarto.yml` | Cada item = `href` + `text`; o bloco `menu:` cria o suspenso |
| Mudar **e-mail, endereço ou Instagram do rodapé** | `_quarto.yml` (bloco `page-footer`) | O rodapé não lê o `_variables.yml`: mude nos dois lugares |

> **Atenção (atalhos):** nunca escreva as chaves duplas do atalho `var` dentro de comentário em `.qmd`. O Quarto executa mesmo assim e dá erro.

> **Atenção:** use as situações e os tipos definidos no formulário. A home não exibe contagens de linhas, projetos ou egressos; os cadastros continuam disponíveis nas páginas próprias.

---

## 4. Editar no seu computador (opcional)

Só é necessário para mexer em código, visual ou páginas. Para o conteúdo, use o painel.

### Instalar (uma vez só)
1. **R**: https://cran.r-project.org
2. **RStudio** (já traz o Quarto): https://posit.co/download/rstudio-desktop, ou o Quarto avulso: https://quarto.org/docs/get-started
3. No console do R:

```r
install.packages(c("readr", "dplyr", "htmltools", "DT", "plotly", "yaml", "knitr", "rmarkdown"))
```

### Ver o site
No **Terminal** do RStudio, dentro da pasta do projeto:

```bash
quarto preview
```

O site abre no navegador e atualiza sozinho quando você salva um arquivo. Para parar: `Ctrl + C`.

### ⚠️ Antes de enviar alterações ao GitHub
O painel também faz alterações no repositório, então o seu computador pode estar desatualizado. **Sempre rode `git pull --rebase` antes de começar e antes de enviar:**

```bash
git pull --rebase
git add .
git commit -m "Descreva a alteração"
git pull --rebase
git push
```

Se aparecer `rejected ... fetch first`, é o `git pull --rebase` que resolve. Se aparecer `unstaged changes`, rode `git stash`, depois `git pull --rebase`, `git push` e, se precisar, `git stash pop`.

---

## 5. Criar uma página nova (passo a passo)

1. Crie `minhapagina.qmd`:

````markdown
---
title: "Título da página"
---

```{r}
#| echo: false
source("R/helpers.R")
```

Texto normal em Markdown. Use `##` para subtítulos.
````

2. Coloque no menu (`_quarto.yml`):

```yaml
      - href: minhapagina.qmd
        text: Minha página
```

3. Para listar dados de uma tabela nova:
   - crie `data/minha.yml`:

```yaml
itens:
  - titulo: Primeiro item
    descricao: Texto do item
```

   - em `admin/config.yml`, crie a seção do painel apontando para `data/minha.yml` (copie uma seção existente e troque os nomes);
   - em `R/helpers.R`, acrescente `minha = c("titulo", "descricao")` na lista `COLUNAS` e depois `minha <- ler("minha")`;
   - na página, mostre como cartões:

````markdown
```{r}
cartoes(minha, function(x, i)
  div(class = paste("cartao reveal", cor_de(i)),
    h4(x$titulo),
    p(x$descricao)))
```
````

Ou como tabela com busca: `datatable(minha, rownames = FALSE, filter = "top")`.

### Escolher uma URL personalizada para uma página

A URL de uma página normalmente acompanha o nome do arquivo `.qmd`. Por exemplo, `equipe.qmd` gera uma página acessada como `equipe.html`. Para escolher um endereço mais claro, você pode definir o nome do arquivo antes de publicar.

**Exemplo: criar uma página chamada “O grupo” com endereço `o-grupo.html`:**

1. Dê à página o nome `o-grupo.qmd` (use letras minúsculas, sem acentos, espaços ou caracteres especiais; separe palavras com hífen).
2. No arquivo `_quarto.yml`, atualize o item do menu para apontar ao novo nome:
   ```yaml
         - href: o-grupo.qmd
           text: O grupo
   ```
3. Procure no projeto links internos que apontem para o nome antigo e atualize-os também.
4. Salve e envie as alterações. Aguarde o GitHub Actions terminar com ✅ verde e teste o endereço publicado.

Neste projeto, o site está em um subcaminho do GitHub Pages. Assim, o endereço completo terá este formato:

```text
https://maiconcarlospng.github.io/Site-GPENSC-Teste/o-grupo.html
```

**Importante:**
- Renomear o arquivo pode quebrar links antigos que outras pessoas já salvaram ou compartilharam. Se a página já estiver publicada, atualize também os links internos e avise quem usa o endereço antigo.
- Alterar apenas o texto `text:` no menu muda o nome exibido, não a URL. É o `href:`/nome do arquivo que determina o destino.
### Opção 1 — Personalizar o endereço gratuitamente com GitHub Pages

Esta opção mantém a hospedagem gratuita e não depende da UFOP. O endereço fica vinculado ao nome de usuário ou da organização no GitHub.

Há duas possibilidades:

| Tipo | Exemplo | Como funciona |
|---|---|---|
| Site de projeto | `https://gpensc.github.io/site/` | O nome do repositório aparece no final do endereço. |
| Site principal | `https://gpensc.github.io/` | O endereço fica mais curto; o repositório precisa se chamar exatamente `gpensc.github.io`. |

Os exemplos pressupõem que o nome de usuário ou da organização `gpensc` esteja disponível no GitHub. A disponibilidade deve ser verificada antes de decidir.

#### Tutorial A — Criar uma organização do GPENSC

1. Entre no GitHub e abra https://github.com/organizations/plan. Escolha a opção gratuita disponível para criar uma organização, se ela atender às necessidades do grupo.
2. Escolha um nome para a organização, por exemplo `gpensc`, se estiver disponível. Use um e-mail institucional ou um e-mail de grupo que possa ser recuperado no futuro, quando possível.
3. Adicione pelo menos duas pessoas de confiança como administradoras/proprietárias, para que o projeto não dependa de uma única pessoa. Conceda acesso somente a quem precisa.
4. Crie o repositório do site na organização ou transfira o repositório existente por **Settings → General → Danger Zone → Transfer**. Antes de transferir, confirme quem tem acesso e registre as configurações atuais.
5. Se quiser o endereço `https://gpensc.github.io/`, o repositório do site precisa ter o nome exato `gpensc.github.io`. Se preferir manter um repositório chamado `site`, o endereço será parecido com `https://gpensc.github.io/site/`.
6. No repositório, abra **Settings → Pages** e confira se a fonte de publicação é **GitHub Actions**. O workflow deste projeto deve estar habilitado e concluir com ✅ verde.
7. Atualize as referências ao endereço antigo nos arquivos do projeto, incluindo o link de acesso ao painel em `admin/`, a documentação e quaisquer links absolutos. Confira também a configuração do Quarto para o novo caminho-base.
8. Abra o site novo e teste a página inicial, todas as páginas internas, imagens, menu, links e o painel. Confira a aba **Actions** antes de divulgar o endereço.

**Importante:** transferir o repositório ou trocar o nome da conta não garante que tudo funcione automaticamente. O endereço-base do Quarto, os caminhos dos arquivos, o CMS Sveltia e as permissões precisam ser conferidos. Não apague o repositório antigo até o novo site ter sido testado.

#### Tutorial B — Manter o repositório atual e só melhorar os caminhos das páginas

Se não quiser criar uma organização agora, você pode manter a conta atual e organizar as URLs das páginas:

1. Use nomes curtos nos arquivos `.qmd`, em minúsculas e sem acentos, espaços ou caracteres especiais (por exemplo, `equipe.qmd`).
2. Atualize os itens correspondentes em `_quarto.yml` e os links internos.
3. Para a página inicial, mantenha `index.qmd`: ela costuma abrir automaticamente quando alguém acessa a raiz do site, sem precisar escrever `index.html`.
4. Publique e aguarde o GitHub Actions concluir com ✅ verde. Teste os endereços em uma janela anônima.

Isso melhora os caminhos das páginas, mas **não remove o nome do repositório da URL** enquanto o site continuar sendo um projeto hospedado em um subcaminho.

### Opção 2 — Usar um domínio próprio independente da UFOP

Se o grupo quiser um endereço como `www.gpensc.com.br` ou `gpensc.org.br`, pode registrar um domínio independente, caso esteja disponível e o grupo cumpra os requisitos de registro. O site pode continuar hospedado no GitHub Pages; o custo normalmente é o registro e a renovação do domínio, não uma hospedagem separada.

#### Tutorial — Do registro do domínio à publicação

1. **Escolha o nome e confira a disponibilidade.** Para domínios terminados em `.br`, consulte o [Registro.br](https://registro.br/). Para outras extensões, consulte um registrador correspondente. Confira o preço vigente e as regras antes de comprar.
2. **Defina quem será o titular e responsável pela renovação.** Guarde os dados de acesso com segurança e evite que o domínio dependa de uma pessoa que possa sair do grupo sem transferir a responsabilidade.
3. **Configure o DNS no serviço onde registrou o domínio.** Para um endereço como `www.gpensc.com.br`, normalmente é necessário criar um registro **CNAME** apontando para o domínio GitHub Pages usado pelo projeto (por exemplo, `gpensc.github.io`, depois de criada a conta/organização). Para o domínio sem `www`, os registros são diferentes; siga as instruções atuais do GitHub Pages e do registrador.
4. **Configure o domínio no GitHub.** Abra o repositório do site e acesse **Settings → Pages → Custom domain**. Informe o domínio escolhido e salve. É necessário ter permissão administrativa.
5. **Garanta que o arquivo `CNAME` seja publicado.** Como este projeto usa GitHub Actions e Quarto, confira o workflow para garantir que o arquivo com o domínio seja incluído na raiz do site publicado. Não basta criar o arquivo em uma pasta que não é enviada para publicação.
6. **Aguarde a validação.** A propagação de DNS pode levar algum tempo. Quando o GitHub disponibilizar a opção, habilite **Enforce HTTPS**.
7. **Teste antes de divulgar.** Confira a página inicial, páginas internas, imagens, menu, links e painel administrativo. Se mudar a conta ou o repositório ao mesmo tempo, revise também os caminhos-base do Quarto e a configuração do Sveltia CMS.
8. **Mantenha o endereço antigo até concluir os testes.** Só depois de verificar que o domínio novo funciona corretamente, divulgue-o como endereço principal.

#### Comparação rápida

| Opção | Exemplo de endereço | Custo | Vantagem | Limitação |
|---|---|---|---|---|
| GitHub Pages gratuito, conta atual | `maiconcarlospng.github.io/Site-GPENSC-Teste/` | Gratuito | Não exige comprar domínio | O nome do repositório aparece no endereço |
| GitHub Pages gratuito, organização do grupo | `gpensc.github.io/` | Gratuito | Endereço mais curto e identidade do grupo | Exige que o nome esteja disponível e que o repositório principal seja configurado corretamente |
| Domínio próprio | `www.gpensc.com.br` | Pago, com renovação | Endereço próprio, independente da UFOP | É necessário registrar o domínio e configurar o DNS |

**Recomendação:** se o objetivo é não pagar nada e ter um endereço mais limpo, tente primeiro a organização do GPENSC e o endereço `gpensc.github.io`. Se o grupo quiser um domínio próprio, poderá fazer isso depois sem contratar outra hospedagem, mantendo o GitHub Pages, desde que a configuração seja ajustada.

### Criar um campo novo numa seção que já existe
1. Acrescente o campo em `admin/config.yml`.
2. Acrescente o nome dele na lista `COLUNAS` do `R/helpers.R`.
3. Use na página ou no cartão como `x$nome_do_campo`.

Se esquecer o passo 2, o campo aparece no painel, mas **não aparece no site**.

---

## 6. Noções rápidas

- **Markdown:** `# Título`, `**negrito**`, `*itálico*`, `[texto](https://link)`, `![descrição](img/foto.png)`.
- **Bloco de R:** começa com ` ```{r} ` e termina com ` ``` `. `echo: false` esconde o código e mostra só o resultado.
- **Caixas:** `::: {.nome}` ... `:::` cria uma `div` com a classe CSS `nome`. Várias classes: `{.faixa .reveal}`.
- **`reveal`:** classe que faz o elemento aparecer suavemente ao rolar.
- **`tem(x)`:** verdadeiro se o campo está preenchido.
- **YAML:** use 2 espaços de indentação, nunca TAB.

---

## 7. Como o site é publicado

Você não precisa publicar nada manualmente. A cada alteração (pelo painel ou por `git push`), o **GitHub Actions** compila o site e o **GitHub Pages** o publica.

Configuração feita uma vez só: em **Settings → Pages → Source**, a opção deve ser **GitHub Actions**. Se estiver em "Deploy from a branch", o site não reflete as alterações.

---

## 8. Erros comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| Editei no painel e o site **não mudou** | Compilação ainda em andamento, falhou, ou cache do navegador | Veja a aba **Actions** (✅?). Abra o site em janela anônima |
| Workflow ❌ vermelho | Erro na compilação | Clique no run → job **Compilar site (Quarto + R)** → leia as últimas linhas do erro |
| `Não encontrei o arquivo: data/xxx.yml` | Falta o arquivo da tabela | Crie `data/xxx.yml` com `itens:` (seção 5) |
| `A tabela 'xxx' não está na lista COLUNAS` | Tabela nova sem cadastro | Acrescente em `COLUNAS` no `R/helpers.R` |
| `object 'xxx' not found` / `Can't subset columns` | Nome de campo diferente ou com erro de digitação | Confira os nomes em `COLUNAS` e em `admin/config.yml` |
| `there is no package called 'xxx'` | Pacote não instalado | No computador: `install.packages("xxx")`. No Actions: acrescente em `publish.yml` |
| Imagem ou logo não aparece | Nome do arquivo diferente (maiúsculas contam!) | Confira `img/nome.png` |
| Campo novo do painel não aparece no site | Falta em `COLUNAS` | Seção 5, "Criar um campo novo" |
| Página nova não aparece no menu | Faltou incluir no `_quarto.yml` | Seção 5, passo 2 |
| Erro de YAML | Indentação errada ou TAB | Use 2 espaços |
| Número da home zerado | Valor de `situação` ou `tipo` diferente do esperado | Use `Em andamento` e `Artigo` exatamente assim |
| `git push` rejeitado (`fetch first`) | O painel fez alterações que o seu computador não tem | `git pull --rebase` e depois `git push` |
| Actions ✅, mas o site continua antigo | **Settings → Pages → Source** não está em "GitHub Actions" | Corrija a opção e rode o workflow de novo |

---

## 9. Antes de divulgar

- [ ] Trocar todos os `[preencher]` e `[EXEMPLO]` por dados reais
- [ ] Conferir e-mail, link do CNPq, Instagram e os links do PPGSN/Escola de Nutrição (não presumir dados ausentes)
- [ ] Confirmar os títulos da série "GPENSC no Ar" (foram lidos de um print de baixa resolução)
- [ ] Trocar as logos por versões em alta resolução
- [ ] Ter autorização das pessoas para fotos, Lattes e e-mail
- [ ] Fazer uma edição de teste pelo painel e confirmar que ela chega ao site

## 10. Para aprender mais

- Sites em Quarto: https://quarto.org/docs/websites
- Markdown no Quarto: https://quarto.org/docs/authoring/markdown-basics.html
- Tabelas interativas (DT): https://rstudio.github.io/DT
- Temas e cores: https://quarto.org/docs/output-formats/html-themes.html


## Configurações gerais, textos e seções

No painel, abra **Configurações** para editar os dados institucionais, missão, visão, objetivos, contatos, links, alguns títulos, textos introdutórios e rótulos de botões. Os valores iniciais foram mantidos iguais aos textos atuais para evitar mudanças visuais inesperadas.

Os controles **Ativar conteúdo da página ...** permitem mostrar o conteúdo ou substituí-lo por um aviso de seção temporariamente indisponível. Eles não apagam registros e não removem automaticamente o item correspondente do menu. Para alterar o menu, é necessário editar `_quarto.yml`.

Antes de desativar uma seção, salve e publique, depois confira o site e a aba **Actions**. Todos os controles de visibilidade começam ativados.

## Revisão editorial e produção científica

Na visão geral, expanda **Pendências editoriais**. Filtre por seção, nome ou tipo de aviso. Confira possíveis duplicatas antes de decidir se representam o mesmo registro. Perfis homônimos podem ser legítimos. O relatório não exclui cadastros. A data de edição aparece no formulário após a primeira alteração registrada pelo painel e pode incluir um rascunho ainda local.

Em **Notícias**, informe o texto alternativo da foto e use **Pré-visualizar notícia** para ler o conteúdo antes de enviá-lo à fila. A prévia usa o texto e a imagem do formulário. A aparência final depende do site. Nas galerias, descreva a foto na legenda. Fotos JPEG e PNG acima de 300 kB passam por uma tentativa de redução para até 2.200 px no lado maior. O painel só usa o resultado se for menor e mantiver o formato. Preserve o original fora do site.

Em **Projetos**, registre o objetivo na descrição, informe situação, período, financiamento e coordenação quando conhecidos. Em **Integrantes confirmados**, separe nomes por ponto e vírgula. Deixe o campo em branco enquanto não houver confirmação. Para relacionar um artigo ao projeto, selecione o projeto e a linha no formulário da publicação.

Em **Publicações**, informe o DOI e use **Consultar DOI no Crossref**. A consulta envia o DOI ao Crossref. Confira título e autoria antes de aceitar o preenchimento de campos vazios. Verifique a vinculação ao GPENSC, escolha o tipo, confira o ano e o veículo, informe os identificadores ORCID públicos e revise o resumo. Marque acesso aberto somente após confirmar o acesso integral. Cole a referência ABNT revisada para habilitar a cópia no site. Se a consulta não encontrar o registro, confira o endereço na editora e preencha os dados manualmente.

Em **Equipe**, os botões de Lattes e ORCID abrem os perfis externos para conferir a identidade. A verificação automática de formato não confirma que o currículo pertence à pessoa. Reveja o conteúdo e conclua em **Revisar e publicar**.

### Revisar perfis em lote

Na visão geral, clique em **Revisar equipe** (ou, na seção Equipe, em **Revisar perfis em lote**). A lista começa pelos perfis pendentes. Use a busca por nome e os filtros de categoria e situação. Marque os perfis individualmente ou escolha **Selecionar todos os resultados**; a seleção permanece ao mudar os filtros e o contador informa quantos selecionados estão fora do filtro. Confira foto, e-mail e Lattes dos ativos e o Lattes dos egressos. Se precisar alterar dados, use **Editar perfil**. Clique em **Registrar revisão**, confirme apenas os perfis efetivamente conferidos e finalize em **Revisar e publicar**. A data de revisão é preenchida automaticamente no rascunho; o histórico do GitHub registra a publicação aprovada. Essa data é uma declaração de revisão humana, não uma certificação automática das informações. Nenhum perfil é marcado apenas por abrir a lista.

## Central de gestão editorial

Abra **Gestão editorial** no menu. Para publicação, recuperação e acessos, use **Manutenção técnica**.

Em **Gestão editorial**:

- **Revisão de conteúdos**: escolha Equipe, Projetos, Parcerias, Materiais educativos ou uma seção institucional. Filtre pendências, selecione os itens conferidos e registre a data. O prazo padrão é de 12 meses; informe um intervalo de 1 a 60 meses para a seção e salve na fila. A contagem da equipe também respeita o prazo escolhido. Nas seções institucionais, a revisão vale para o conjunto de informações da seção. A edição e a revisão são eventos distintos; não marque perfis ou registros sem conferência.
- **Calendário editorial**: navegue pelos meses, filtre Agenda ou Planejamento e abra o registro para alterar a data ou situação. Pautas sem data ficam em uma lista separada. A visão inclui rascunhos.
- **Histórico por registro**: selecione uma seção e um registro, consulte as últimas 12 comparações entre versões publicadas e abra os campos alterados, a data e a autoria registrada pelo GitHub. A identificação usa ID/sigla ou nome/título, data e autoria; renomeações ou alterações de chaves podem impedir o pareamento. Acesso por código compartilhado identifica a conta de serviço, não a pessoa. Consulte o histórico completo do arquivo para períodos anteriores.
- **Links externos**: o fluxo `Auditoria periódica de links externos` está programado para segundas-feiras às 09h25 UTC (06h25 em Brasília), além de execução manual no GitHub Actions. A consulta verifica os endereços HTTP/HTTPS dos YAML em execução separada, sem credenciais de sites externos. O relatório é publicado na branch `editorial-auditoria` e não altera o site. HTTP 404/410 após tentativa GET são possíveis links quebrados; bloqueios, limites e falhas de rede são sinalizados para conferência humana. Não exclua referências com base apenas no relatório. O primeiro relatório só aparece depois de uma execução concluída.
- **Busca global**: busque conteúdo por texto, filtre por seção ou Arquivos e mídia. A pesquisa de arquivos usa os nomes/caminhos de `img/` e `docs/`, não o conteúdo interno de PDFs. A busca inclui o cadastro institucional e os rascunhos locais, enquanto o índice de arquivos é do repositório publicado.

Todas as alterações de dados continuam passando pela fila **Revisar e publicar**. A auditoria de links não publica revisões nem modifica dados.

## Notícias importadas do Instagram — revisão editorial

A importação automática continua usando Apify e Python, sem um modelo generativo. O método extrai títulos completos ou usa uma identificação neutra com categoria e data quando não há título confiável. Prioriza trechos informativos no resumo, remove chamadas promocionais simples e preserva informações de inscrição, datas, nomes, números e links na medida em que constam da legenda. A legenda original é armazenada separadamente, sem alterações. As notícias novas são sinalizadas como **Pendente**; a edição não é uma validação científica automática. No painel, abra Notícias e use **Comparar original e notícia**, revise o texto, clique em **Confirmar revisão do texto** e adicione à fila para publicar. O status é editorial e não impede a publicação automática da notícia importada. Registros anteriores não são reescritos; não se presume que suas legendas antigas sejam idênticas ao original. Os testes do fluxo de publicação não consultam a API do Instagram nem alteram notícias existentes.


## Organização da navegação

Na visão geral, confira primeiro as revisões e pendências; o resumo dos registros pode ser expandido quando necessário. No menu, abra os grupos de conteúdo pela seta. Use a estrela para adicionar ou retirar favoritos. A busca no menu filtra as seções; pressione Enter ou use a lupa para pesquisar registros e arquivos. O botão Continuar abre a última seção visitada. Essas preferências são locais ao navegador. Em Gestão editorial estão revisões, pendências, calendário, planejamento, histórico por registro, links externos e busca; em Manutenção técnica estão publicações, versões, backup e acessos. A divisão é organizacional, não altera permissões. Ajuda e manuais reúne a documentação; os formulários têm orientações contextuais expansíveis. No celular, o cabeçalho verde reúne Menu, busca global e aparência. A barra inferior tem Início, Menu, Revisar e Site; o menu abre em tela cheia e fecha ao selecionar uma seção. Os formulários e listas se reorganizam na largura disponível, e a Gestão editorial apresenta as ferramentas em lista. A fila de publicação continua sendo a mesma do computador. O painel usa esse layout também em telas estreitas e dispositivos de toque compatíveis.

### Galeria e contatos no site público

A galeria avança automaticamente, pausa ao posicionar o mouse sobre as fotografias ou acionar Pausar e retoma ao afastar o mouse, se a reprodução não tiver sido pausada manualmente. No celular, os gestos de deslizar não desativam permanentemente o avanço. A preferência de movimento reduzido é respeitada. Na Árvore do Conhecimento, as setas do teclado deslocam o mapa quando ele está em foco, e o botão Ver árvore inteira reenquadra os ramos visíveis. Nas notícias individuais, as imagens do carrossel são exibidas inteiras, com fundo neutro.


Na página inicial, as setas, os indicadores e o botão de pausar/retomar ficam abaixo das fotos. O enquadramento é definido no cadastro da galeria. Os botões de e-mail dos integrantes revelam o endereço sem abrir imediatamente um aplicativo de mensagens. Os endereços continuam públicos no HTML: esse comportamento é visual, não uma proteção de privacidade.

### Entrada no painel

O acesso individual utiliza uma conta GitHub autorizada; o código compartilhado é fornecido pela coordenação. O botão Mostrar/Ocultar altera apenas a visibilidade do código digitado. Durante a consulta dos cadastros, o painel apresenta um estado de carregamento separado. Em caso de erro, siga a mensagem e, quando disponível, use Tentar carregar novamente. O código não deve ser enviado por canais públicos.

### Evitar perder alterações

Ao tentar fechar um registro alterado, o editor exibe **Descartar alterações não salvas?**. Clique em **Continuar editando** para manter o formulário ou **Descartar alterações** para fechar sem gravar. Os rascunhos já na fila e o conteúdo publicado permanecem intactos. Para guardar a edição, use Adicionar à fila; depois abra Revisar e publicar para conferir antes de enviar. Aguarde a conclusão de Atualizar dados antes de abrir outro registro. Em caso de erro de rede, leia a mensagem e confira o estado da fila antes de tentar novamente.

Na engrenagem do cabeçalho estão modo escuro, modo compacto, alto contraste, fonte maior e redução de animações. As preferências são locais ao navegador. Consulte [homologação](HOMOLOGACAO.md) para o estado das verificações.

**Solução de problemas:** consulte o [guia de diagnóstico e recuperação do painel](DIAGNOSTICO-DO-PAINEL.md) para entrada por código, OAuth, permissões, falhas de carregamento, publicação e recuperação de rascunhos.

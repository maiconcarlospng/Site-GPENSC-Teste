# Operação do painel e gestão de conteúdo

[Voltar ao índice da documentação](README.md)

## Painel administrativo

### Endereços e modos

A rota `/admin/` redireciona para `admin/app.html`, que é a interface administrativa principal desenvolvida para o GPENSC.

- **Painel próprio:** `admin/app.html` + `admin/app.js` + `admin/app.css`.
- **Entrada curta:** `admin/index.html`, que redireciona para o painel próprio.
- **Editor Sveltia alternativo:** `admin/cms.html`, configurado por `admin/config.yml`.
- **Widgets e ferramentas do Sveltia:** arquivos como `galeria-multipla.js`, `excel-button.js`, `preview.js`, `dashboard.js` e seus estilos.

O painel próprio e o editor Sveltia são rotas distintas. A entrada pública `/admin/` deve continuar levando ao painel próprio, a menos que a equipe decida explicitamente alterar esse comportamento.

### Autenticação e permissões

O painel próprio usa autenticação OAuth do GitHub por meio do Worker atualmente configurado em:

`https://sveltia-cms-auth.maicon-carlos.workers.dev`

O fluxo abre a autorização do GitHub, recebe o token por comunicação entre janelas com validação de origem e janela de origem, guarda a sessão em `sessionStorage` e usa a API do GitHub para ler e gravar os arquivos. O botão de saída encerra a sessão local.

O backend atual trabalha com:

- Repositório: `maiconcarlospng/Site-GPENSC-Teste`
- Branch: `main`
- Escopo solicitado no fluxo do painel próprio: `repo`
- Worker de OAuth: `sveltia-cms-auth.maicon-carlos.workers.dev`

**Acesso não é concedido pelo layout do painel.** As permissões efetivas dependem da conta GitHub autenticada e do acesso dela ao repositório. O painel grava diretamente na branch `main`; não existe uma etapa de aprovação editorial por Pull Request configurada no fluxo principal.

No Worker de autenticação, mantenha as variáveis de runtime e segredos exigidos pela implementação OAuth, incluindo `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` e `ALLOWED_DOMAINS`. O Client Secret deve existir somente como Secret no Cloudflare. Nunca o coloque em YAML, HTML, JavaScript público, README ou commit.

### Como autorizar e remover editores do painel

**Acesso individual pelo GitHub.** A coordenação concede a permissão no repositório que publica o site. A aba **Equipe** do painel serve para cadastrar os integrantes apresentados na página pública.

1. No repositório do GPENSC, abra **Settings** e acesse as configurações de colaboradores ou equipes. Selecione **Add people** para convidar uma pessoa. Informe o usuário GitHub ou o e-mail da pessoa e envie o convite.
2. Quando o repositório estiver na organização do GPENSC, use **Settings → Collaborators and teams** no repositório institucional. Conceda **Write** à pessoa ou a uma equipe de editores. Se usar uma equipe, inclua a pessoa nela e confira se a equipe tem **Write** nesse repositório. A publicação direta depende também das regras da branch `main`.
3. Peça à pessoa para aceitar o convite, abrir a rota `/admin/` do site e escolher **Entrar com GitHub**, usando a conta convidada. Para confirmar que ela pode publicar, use uma edição real aprovada pela coordenação e confira o commit. Abrir o painel ou preparar um rascunho local só confirma parte do fluxo.
4. Para retirar o acesso individual, remova a pessoa em **Collaborators** ou da equipe que concede a permissão. Confira se outra equipe ou permissão direta ainda permite a escrita.

**Acesso por código.** A coordenação pode fornecer o código compartilhado pelo canal privado do grupo. Nesse modo não há cadastro por e-mail nem revogação individual. Se alguém que conhece o código sair, altere o segredo `ACCESS_CODE` no Worker de acesso da Cloudflare, aplique a alteração e distribua o novo código somente às pessoas autorizadas. O Worker invalida as sessões vinculadas ao código anterior. Revise também as permissões GitHub dessa pessoa se ela utilizava os dois modos.

### Recursos do painel próprio

O painel foi personalizado para uso em desktop e celular e inclui:

- **Visão geral:** revisão e pendências prioritárias, atalhos de edição, resumo de registros recolhido e histórico de adições recentes. Não há gráfico de conteúdos por área.
- **Conteúdo do site:** navegação separada das configurações institucionais.
- **Edição de registros:** criação, edição e exclusão de itens das coleções.
- **Configurações institucionais:** formulários para editar arquivos YAML de campos únicos e listas aninhadas, como os tópicos adicionais do endereço.
- **Galeria:** seleção e envio de imagens, pré-visualização, edição de legenda e ajuste do ponto focal/recorte.
- **Planilhas:** exportação e importação Excel/CSV nas coleções compatíveis, com prévia e validação antes de gravar os novos registros.
- **Atualização de dados:** recarrega os YAML do repositório.
- **Histórico:** consulta commits do GitHub para identificar adições recentes.
- **Uso móvel:** menu adaptado, navegação inferior rápida, cartões e formulários reorganizados para telas menores.

Os arquivos centrais são `admin/app.js`, `admin/app.css` e `admin/app.html`. Ao alterar o JavaScript ou CSS do painel, atualize também o parâmetro de versão desses arquivos em `admin/app.html` quando necessário, para evitar que o navegador continue usando uma versão em cache.


### Entrada por código de acesso

A tela de login oferece duas alternativas: autenticação individual com GitHub ou código compartilhado pela coordenação. O acesso por código não exige conta GitHub de cada colaborador. O navegador recebe somente uma sessão temporária assinada; o token GitHub fica como Secret no Cloudflare e o Worker restringe as operações ao repositório atual.

O código é um segredo compartilhado, não uma identidade individual. Todos os usuários desse modo escrevem usando a conta vinculada ao token de serviço e as alterações do GitHub não identificam cada colaborador separadamente. A sessão dura 8 horas; trocar o Secret `ACCESS_CODE` invalida sessões anteriores. A publicação e os Secrets necessários estão descritos em [admin-access-worker/README.md](../admin-access-worker/README.md).

## Coleções e configurações

O menu do painel próprio reúne **Conteúdos** e **Gestão**, com grupos expansíveis, Configurações centralizadas, Gestão editorial, Manutenção técnica e Ajuda e manuais.

No computador, use a navegação lateral. No celular, toque em **Menu** no cabeçalho para abrir uma seção ou acessar a fila em **Revisar e publicar**. Em **Biblioteca de mídia**, expanda **Pastas** para escolher uma pasta ou **Filtros e ordenação** para restringir a lista e definir o destino de novos arquivos.

### Cadastros de conteúdo

| Seção | Arquivo | Conteúdo |
|---|---|---|
| Notícias | `data/noticias.yml` | Notícias, datas, categorias, resumos, textos, links e imagens. |
| Agenda e eventos | `data/eventos.yml` | Aulas abertas, palestras, oficinas, workshops, participações e outros eventos. |
| Linhas de pesquisa | `data/linhas.yml` | Identificadores, nomes, descrições e palavras-chave das linhas. |
| Projetos | `data/projetos.yml` | Projetos de pesquisa e extensão, situação, coordenação, período e linha associada. |
| Publicações | `data/publicacoes.yml` | Artigos e demais produções, autores, ano, veículo, DOI e linha associada. |
| Livros | `data/livros.yml` | Livros, autores, editora, ano e endereço de acesso. |
| Defesas e bancas | `data/defesas.yml` | Qualificações e defesas, nível, etapa, autor, título, data e orientador. |
| Equipe e integrantes | `data/equipe.yml` | Nome, categoria, papel, formação, foto, Lattes e ORCID. |
| Linha do tempo · Quem somos | `data/linha_tempo.yml` | Ano, título, descrição e imagem dos acontecimentos. |
| Galeria de fotos | `data/galeria.yml` | Arquivos de imagem, legendas e informações de recorte/foco. |
| Sites recomendados | `data/sites.yml` | Nome, descrição e endereço de recursos externos. |
| Instituições parceiras | `data/apoio.yml` | Instituições de apoio, logotipos e links. |
| Parcerias registradas no CNPq | `data/parcerias.yml` | Instituições, siglas, UF, grupo de exibição, logos e sites. |

O arquivo `data/noar.yml` também existe no repositório e é usado pelo conteúdo relacionado ao GPENSC no Ar. No painel, use **Podcasts e episódios** para editar esse cadastro.

Os cadastros históricos de Disciplinas e Vídeos não alimentam páginas públicas na estrutura atual. Se algum desses rótulos aparecer no painel, use **Agenda e eventos** para as atividades de Ensino e **Podcasts e episódios** para a página Podcasts.

### Configurações institucionais

| Seção no painel | Arquivo |
|---|---|
| 01 · Identidade | `data/configuracoes/01-identidade.yml` |
| 02 · Parcerias | `data/configuracoes/02-vinculos-institucionais.yml` |
| 03 · História, missão e objetivos | `data/configuracoes/03-institucional.yml` |
| 04 · Página inicial | `data/configuracoes/04-pagina-inicial.yml` |
| 05 · Página Quem somos | `data/configuracoes/05-quem-somos.yml` |
| 06 · Pesquisa, ensino e extensão | `data/configuracoes/06-pesquisa-extensao.yml` |
| 07 · Agenda | `data/configuracoes/07-agenda.yml` |
| 08 · Contato e redes | `data/configuracoes/09-contato-redes.yml` |
| 09 · Endereço | `data/configuracoes/10-endereco.yml` |
| 10 · Visibilidade das páginas | `data/configuracoes/11-visibilidade.yml` |
| 11 · Rodapé | `data/configuracoes/12-rodape.yml` |

Os números exibidos no menu são uma sequência editorial. Alguns nomes físicos de arquivos preservam numeração anterior; não renomeie arquivos sem atualizar todas as referências no painel e no código.

### Cuidados ao cadastrar conteúdos

- Prefira datas no formato ISO `AAAA-MM-DD`, por exemplo `2026-11-20`.
- Preencha o título e os campos obrigatórios indicados pelo painel.
- Use URLs completas, iniciadas por `https://`.
- Não altere o ID de uma linha de pesquisa depois que projetos ou publicações passarem a referenciá-la.
- Confira a correspondência entre os campos de `admin/config.yml`, os vetores `COLUNAS` em `R/helpers.R` e as funções das páginas.
- Otimize as imagens antes de enviá-las e use nomes de arquivo simples.
- Publique fotos, nomes, perfis e informações pessoais somente com autorização adequada.

## Agenda e destaque automático na página inicial

A seção da página inicial foi simplificada para reduzir repetição de texto. Ela utiliza o título **“Próximos eventos”**, mostra o evento futuro mais próximo e mantém um link para a agenda completa.

### Como cadastrar

1. Entre no painel e abra **Agenda e eventos**.
2. Adicione o evento e preencha data, tipo, título, local e link (os campos opcionais podem ficar vazios).
3. Salve o registro.
4. Aguarde o GitHub Actions concluir a publicação.

### Regra de seleção

A página inicial lê `data/eventos.yml`, remove registros de demonstração, considera somente eventos cuja data seja igual ou posterior à data atual, ordena por data crescente e apresenta o primeiro. Portanto:

- Se houver vários eventos futuros, aparece o que ocorrerá primeiro.
- Eventos passados não ocupam o destaque.
- Se não houver eventos futuros, a página inicial informa que não há atividades programadas no momento, mantendo o acesso à agenda completa.
- O destaque inclui data, tipo, título e local; o link “Mais informações” aparece quando o cadastro contém uma URL.

A página `agenda.qmd` continua apresentando os próximos eventos em ordem cronológica, registros sem data em uma seção própria e eventos passados em uma área recolhível. A atualização depende da compilação do site; não é uma consulta dinâmica a cada visita.

O arquivo `styles.css` controla o cartão e os ajustes responsivos dessa chamada. A inclusão está declarada em `_quarto.yml`.

## Painel de resumo e histórico

A visão geral prioriza revisões e atalhos; o resumo de registros é expansível. Ela inclui:

- quantidade de registros reais cadastrados;
- quantidade de integrantes;
- quantidade de projetos;
- total de notícias e eventos;
- atalhos para edição, revisão de conteúdos, calendário e busca global;
- pendências editoriais e fila de alterações;
- histórico das adições mais recentes identificadas no repositório.

Os indicadores de conteúdo excluem registros reconhecidos como exemplos/demonstrações. O histórico consulta commits recentes do GitHub e tenta identificar novos itens pelas linhas adicionadas aos arquivos YAML.

**Limitação do histórico:** a quantidade de itens é estimada a partir dos trechos de diff fornecidos pelo GitHub. Alterações muito grandes, patches truncados ou reorganizações de listas podem fazer a contagem diferir do número exato de registros novos. Use o link do commit para conferir a alteração original.

## Estatísticas de acesso

Consulte as visitas e páginas mais acessadas em **Cloudflare → Web Analytics**.

## Fluxo editorial do portfólio

As sugestões do grupo sobre curadoria, atualização e divisão de responsabilidades estão organizadas em [ORGANIZACAO-EDITORIAL.md](ORGANIZACAO-EDITORIAL.md). Trata-se de uma proposta operacional, não de uma comissão já constituída.

A conferência requisito por requisito, incluindo os dados que ainda precisam ser aprovados pelo grupo, está em [CHECKLIST-DOCUMENTO-GPENSC.md](CHECKLIST-DOCUMENTO-GPENSC.md).

A Árvore do Conhecimento utiliza o explorador de ramificações em `js/arvore.js`. A seleção realça o ramo escolhido com borda, sem esmaecer os outros; os vínculos dependem de dados confirmados. A página [Ciência para a sociedade](../resultados.qmd) recebe apenas sínteses de publicações com fonte e revisão, cadastradas no painel.


### Organização atual do menu

O menu definido em `_quarto.yml` apresenta **O GPENSC**, **Pesquisa**, **Extensão**, **Ensino**, **Divulgação**, **Notícias**, **Agenda** e **Contato**. As páginas e coleções editáveis devem ser conferidas nessa configuração ao mudar a estrutura de navegação. A Árvore do Conhecimento possui navegação interativa própria.


## Revisão, calendário e conferência de notícias

A Gestão editorial reúne as funções de revisão periódica, prazos configuráveis, calendário editorial, histórico por registro, busca global e relatório de links externos. O passo a passo está no [manual de edição](COMO-EDITAR.md#central-de-gestão-editorial). As novas notícias importadas do Instagram preservam a legenda original e podem ser conferidas pelo painel; consulte [a revisão editorial do Instagram](COMO-EDITAR.md#notícias-importadas-do-instagram--revisão-editorial). As mudanças continuam passando pela fila de publicação; a revisão humana não é substituída pela automação. O relatório de links depende de uma execução concluída da auditoria semanal.


A navegação agrupa os conteúdos em seções expansíveis. Configurações do site tem uma única entrada principal; Gestão editorial e Manutenção técnica são áreas distintas. A busca global permanece acessível pelo cabeçalho. Favoritos e última seção visitada são preferências locais, não registros institucionais. A seção Ajuda e manuais contém links para os guias. Nenhuma dessas alterações muda o fluxo da fila ou as permissões do GitHub.

**Aceite após migração:** testar login individual e por código, envio de imagem, edição, fila, publicação, backup, recuperação por registro/seção e revogação de acesso. Em modo código, consultas a dados públicos do GitHub podem sofrer limites de API; não se deve ampliar o token do Worker para contornar esses limites. Os endereços e credenciais de produção devem ser conferidos no ambiente real.

## Interface e proteção das alterações (15/12/2026)

O login exibe a marca institucional, fundo verde em degradê, opções GitHub e código, visibilidade opcional do código e carregamento separado. No celular, Início, Menu, Revisar e Site ficam na barra inferior; o menu ocupa a tela e mantém o formulário se a navegação for cancelada. Antes de sair de um editor com alterações, escolha Continuar editando ou Descartar alterações; isso não remove rascunhos que já estão na fila. Durante Atualizar dados, a abertura de outros conteúdos fica bloqueada. Os arquivos e seus SHAs são substituídos em conjunto quando todas as consultas terminam. Consultas de leitura têm limite de espera; não repita publicação sem conferir o estado do repositório. Consulte [testes e pendências](HOMOLOGACAO.md).

**Solução de problemas:** consulte o [guia de diagnóstico e recuperação do painel](DIAGNOSTICO-DO-PAINEL.md) para entrada por código, OAuth, permissões, falhas de carregamento, publicação e recuperação de rascunhos.

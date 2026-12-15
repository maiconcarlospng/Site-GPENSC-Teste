# Portabilidade institucional do GPENSC

> **Para professoras e colaboradores:** consulte primeiro o [guia prático de uso do painel](GUIA-DAS-PROFESSORAS.md). Os procedimentos de infraestrutura deste manual ficam a cargo dos responsáveis técnicos.


[Voltar ao índice da documentação](README.md)

[Inventário, cópia de segurança, retorno e termo de entrega](#entrega-operacional)

## Plano de transferência para a conta do GPENSC

> **Plano de entrega próxima — migração ainda não executada.** Nenhum repositório, domínio, token ou serviço foi transferido por esta documentação. Até a migração ser aprovada e testada, os links e a configuração de produção continuam apontando para a infraestrutura de desenvolvimento.

**Objetivo:** que o próprio GPENSC seja capaz de administrar o código, editar conteúdo, publicar o site, acessar o Instagram e as métricas, renovar serviços e recuperar contas **sem depender das credenciais pessoais utilizadas na criação do protótipo**.

### Cenários de renomeação e troca de domínio (sem migração imediata)

O endereço atual é provisório. A coordenação poderá escolher **uma ou mais** das opções abaixo, em momentos diferentes:

| Cenário | O que muda | O que deve ser conferido |
| --- | --- | --- |
| **Renomear somente o repositório** | `maiconcarlospng/Site-GPENSC-Teste` passa a ter outro nome, mas continua na mesma conta | URL do Pages, caminhos com o nome antigo, `REPO` no painel e no Worker, `backend.repo` no Sveltia, links externos e Actions |
| **Transferir para a conta/organização GPENSC** | Muda o proprietário GitHub; o repositório pode manter o nome ou ser renomeado depois | Permissões de colaboradores, Pages, Actions, tokens, OAuth, Workers, links, URLs e controle institucional dos serviços |
| **Usar domínio próprio** | O público acessa um endereço institucional escolhido posteriormente | DNS, domínio personalizado no Pages, HTTPS, `CNAME` quando aplicável, URLs públicas, origens autorizadas, links absolutos, Web Analytics e OAuth |
| **Usar Pages da conta GPENSC** | O site pode usar `CONTA.github.io/REPOSITORIO/` ou `CONTA.github.io`, conforme o tipo de repositório | Caminho-base, URLs internas, links da galeria, imagens, scripts, páginas de idiomas e painel |

**Não confundir nome do repositório com domínio:** renomear o repositório não cria um domínio próprio. Um repositório comum no GitHub Pages normalmente usa `USUARIO.github.io/REPOSITORIO/`; o formato `USUARIO.github.io` é reservado ao repositório de site do usuário/organização com esse nome. Um domínio personalizado pode ser configurado separadamente.

O GitHub pode redirecionar URLs antigas de repositórios após renomeação ou transferência, mas **não se deve depender desses redirecionamentos para o site, o GitHub Pages, a API, o OAuth ou o painel**. Os endereços definitivos devem ser configurados e testados explicitamente. Se a mudança envolver a conta pessoal, também deve ser decidido quem será o proprietário institucional de cada serviço.

#### Checklist de referências antes de trocar o nome ou endereço

1. Pesquisar no repositório por `maiconcarlospng`, `Site-GPENSC-Teste`, `github.io`, `workers.dev`, `site_url`, `display_url`, `base_url`, `ALLOWED_ORIGIN`, `REPO` e URLs absolutas. **Não substituir cegamente**: distinguir endereço público, identificador GitHub, nome de Worker, identificador de analytics e exemplo histórico.
2. Revisar `_quarto.yml`, `_variables.yml`, páginas `.qmd`, scripts em `js/`, `admin/app.js`, `admin/config.yml`, `admin/cms.html`, os arquivos `wrangler.toml` e os Workers de autenticação e acesso.
3. Revisar `.github/workflows/`, Secrets e permissões do repositório; conferir também os endereços em `README.md` e `COMO-EDITAR.md`.
4. Configurar primeiro o novo endereço, autenticação e permissões; depois validar login GitHub, acesso por código, edição e publicação, galeria, árvore, navegação, imagens, idiomas, Instagram e métricas.
5. Atualizar links públicos e comunicar a mudança **somente depois dos testes**. Manter cópia de segurança e plano de retorno durante a transição.

**Importante:** o nome definitivo da conta, o nome do repositório e o domínio **ainda não foram definidos**. Não substituir as configurações atuais por nomes hipotéticos, nem desativar os serviços existentes antes de confirmar a alternativa escolhida.

### 1. Definir o destino e os responsáveis

Antes de mudar qualquer configuração:

1. A coordenação aprova a institucionalização do site e define quem responde pela administração técnica e editorial.
2. Definir um **e-mail de referência institucional**, acessível à coordenação, para convites, notificações, recuperação de conta e cobrança. Evitar depender de uma caixa pessoal.
3. Criar ou identificar a **organização GitHub** do grupo; confirmar o nome disponível. Usar contas individuais para os responsáveis, com **pelo menos dois administradores** e autenticação em dois fatores.
4. Definir se o endereço será um **GitHub Pages de projeto** (por exemplo, `ORGANIZACAO.github.io/NOME-DO-REPOSITORIO/`), um **site de organização** (que exige repositório específico para esse formato) ou um **domínio próprio**. Nenhum desses nomes de exemplo é um endereço já reservado.
5. Registrar proprietários e responsáveis por GitHub, Cloudflare, OAuth, Apify, Web Analytics, domínio e acervos de mídia. Documentar também onde ficam as credenciais, os meios de recuperação e os custos recorrentes, **fora do repositório público**.

**Critério de conclusão:** pelo menos duas pessoas designadas conseguem administrar o conjunto essencial de serviços e recuperar os acessos sem o desenvolvedor original.

### 2. Fazer inventário e cópias de segurança

**Repositório separado do OAuth:** o manual de administração identifica `maiconcarlospng/sveltia-cms-auth` como origem do código do Worker OAuth (`src/index.js` e `wrangler.toml`). Confirme acesso, titularidade e versão em execução; faça cópia verificável desse repositório também e transfira ou reproduza o código na conta institucional. A transferência do repositório do site não transfere o OAuth nem seu repositório separado.

- Guardar um backup Git com todas as branches e tags relevantes, especialmente `main` (fontes, YAML e painel) e `render-published` (saída publicada e capas de publicações históricas). Inclua `editorial-auditoria` quando existir e as branches do inventário histórico do Instagram. Conferir também as branches experimentais que a equipe deseja preservar.
- Conferir `data/`, `img/`, `admin/`, `.github/workflows/`, `R/`, `js/`, os arquivos `.qmd` e os guias antes de migrar. Imagens externas vinculadas ao Instagram podem expirar; revisar o acervo publicado e as capas arquivadas.
- Inventariar variáveis, segredos, URLs dos Workers, aplicativo OAuth, site no Web Analytics e conta Apify **sem copiar valores de segredos para o Git**.
- Anotar o estado inicial: último commit da `main`, última publicação bem-sucedida, URL pública, acesso ao painel, coleta do Instagram e disponibilidade das métricas.
- Combinar um período de transição para evitar edições simultâneas no protótipo e no destino. Não excluir ou arquivar a origem antes dos testes.

### 3. Transferir o repositório (caminho preferencial)

Para manter o histórico e a identidade do projeto:

1. Na origem, abrir **Settings → General → Danger Zone → Transfer ownership**.
2. Escolher a **organização institucional confirmada** e seguir as validações exigidas pelo GitHub; o destino deve aceitar a transferência quando solicitado.
3. Conferir no destino a `main`, `render-published`, branches adicionais, tags, histórico, imagens e permissões dos colaboradores.
4. Revisar **Settings → Actions** e **Settings → Pages**, porque as permissões e a publicação podem exigir nova autorização após a transferência.

**Alternativa quando não for possível transferir:** criar um repositório vazio no destino e copiar o histórico. O exemplo abaixo deve ser adaptado aos nomes reais e executado por alguém com autorização de escrita:

```bash
git clone --bare https://github.com/maiconcarlospng/Site-GPENSC-Teste.git
cd Site-GPENSC-Teste.git
git remote add institucional https://github.com/ORGANIZACAO/REPOSITORIO.git
git push institucional --all
git push institucional --tags
```

O comando `--all` inclui as branches locais existentes nesse clone, inclusive `render-published` quando disponível. Validar as branches e os tags recebidos antes de prosseguir. Esse procedimento **não transfere** automaticamente segredos, administradores, GitHub Pages, Workers, domínio, configurações organizacionais ou outros serviços externos.

### 4. Preparar GitHub Actions, Pages e endereço definitivo

O repositório usa `.github/workflows/publish.yml` para validar, compilar Quarto/R, atualizar a branch `render-published` e publicar o artefato no GitHub Pages.

1. Em **Settings → Actions**, habilitar os workflows autorizados e garantir a permissão de gravação necessária para o workflow que atualiza `render-published`.
2. Em **Settings → Pages**, selecionar **GitHub Actions** como origem de publicação e verificar o ambiente `github-pages` e suas regras.
3. Executar manualmente **Actions → Publicar site Quarto → Run workflow** na `main`. Conferir os jobs de validação, compilação e implantação.
4. Abrir no endereço novo: home, páginas internas, agenda, Árvore do Conhecimento, galeria, arquivos de mídia, notícias, navegação de idiomas e `/admin/`. Verificar também no celular.
5. Se houver domínio próprio, registrar a titularidade institucional e configurar DNS, domínio personalizado em Pages, certificado HTTPS e, quando aplicável, o arquivo `CNAME` na saída publicada. Não pressupor que a URL antiga continuará válida sem redirecionamentos.
6. Atualizar a comunicação externa e links internos **apenas depois** de o endereço definitivo estar funcionando.

**Atenção ao caminho:** mudar de `USUARIO.github.io/REPOSITORIO/` para um domínio raiz ou outro nome de repositório pode alterar caminhos absolutos de imagens, scripts e links. Testar essas referências na instalação final.

### 5. Reconfigurar o painel e os dois modos de login

O painel próprio está em `admin/app.html` e `admin/app.js`; o editor Sveltia alternativo está em `admin/cms.html`. Na configuração atual o painel grava na branch `main`. **A transferência GitHub não migra automaticamente os serviços de autenticação da Cloudflare.**

**Login individual com GitHub (OAuth):**

1. Colocar o aplicativo GitHub OAuth e o **Worker de autenticação** sob responsabilidade institucional (criar novos, se necessário, ou transferir formalmente a gestão quando possível).
2. Configurar na Cloudflare os segredos exigidos pelo Worker, como `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET`, e as origens/domínios permitidos. O callback deve corresponder **exatamente** à URL do Worker efetivamente publicado.
3. Atualizar `WORKER` em `admin/app.js`, `backend.base_url` em `admin/config.yml` e a referência ao serviço em `admin/cms.html`. Atualizar também as URLs permitidas no OAuth App.
4. Conceder permissões de escrita no repositório de destino apenas às contas editoras autorizadas. Validar login, logout, conta sem acesso, leitura, edição e upload.

**Entrada por código compartilhado:**

1. Publicar `admin-access-worker/worker.js` na conta Cloudflare do grupo (consulte [o guia desse Worker](../admin-access-worker/README.md)).
2. Atualizar o `REPO` em `admin-access-worker/worker.js` e o `ALLOWED_ORIGIN` em `admin-access-worker/wrangler.toml` para a **origem exata** do novo site, sem caminho.
3. Configurar na Cloudflare, como **Secrets**, `GITHUB_TOKEN` (token restrito ao repositório institucional, com permissão de conteúdo necessária), `ACCESS_CODE` e `SESSION_SECRET`. Gerar valores novos e limitar as permissões; não copiar segredos pessoais de desenvolvimento.
4. Atualizar `ACCESS_WORKER` em `admin/app.js`. Testar o código em janela privada, a criação de sessão, a gravação de dados e a revogação do código antigo.
5. Aplicar controle de tentativas no endpoint de login. O código é compartilhado: ele **não identifica individualmente** quem editou um registro; para rastreabilidade, preferir acessos GitHub individuais.

**Em ambos os modos:** atualizar `REPO` em `admin/app.js`, `backend.repo`, `site_url` e `display_url` em `admin/config.yml`. Preservar a estrutura das coleções YAML. Não liberar edição geral antes de testar permissões, erros de concorrência, importação de planilhas e publicação.

### 6. Migrar coleta do Instagram e Apify

O workflow `.github/workflows/instagram.yml` executa **Sincronizar Instagram**, atualmente agendado para `10:23 UTC` (07h23 em Brasília), além da execução manual. O importador `scripts/instagram/importar-instagram.py` consulta o perfil `@gpenscufop` pelo Apify, registra notícias e links de mídia; a rotina de publicação pode arquivar capas históricas na saída publicada.

1. Criar um workspace/conta Apify controlado pelo GPENSC e definir o responsável por créditos, custos e recuperação.
2. Cadastrar o token do Apify institucional como Secret **`APIFY_TOKEN`** em **Settings → Secrets and variables → Actions** do repositório definitivo.
3. Executar manualmente **Sincronizar Instagram → Run workflow** na `main`. Conferir logs, alterações em `data/noticias.yml` e `data/instagram/carrosseis-recentes.json`, links originais, capas e publicação.
4. Conferir o acervo anterior, inclusive o que depende de mídias externas; se necessário, salvar uma cópia dos datasets relevantes mantidos na antiga conta Apify.
5. Evitar **dois agendamentos em paralelo**: após validar o workflow institucional, desativar o agendamento do protótipo antigo. Rever o consumo de créditos e a janela de coleta (`POST_LIMIT`, normalmente 50).
6. No primeiro ciclo automático seguinte, confirmar que a rotina continua funcionando sem a conta de desenvolvimento.

A conexão Apify usada no ChatGPT não substitui o Secret do GitHub Actions; as duas integrações são independentes.

#### Recuperar publicações acumuladas durante a migração

Enquanto o Secret não estiver configurado, o workflow não coleta publicações. Isso não apaga postagens no Instagram nem os registros já cadastrados no GitHub.

1. Identificar a data e o código da última postagem efetivamente integrada ao site, comparando `data/noticias.yml` com o perfil público. Conferir também o inventário histórico em `data/instagram/registros-*.json`: o importador considera seus códigos como conhecidos, mesmo quando um registro não se tornou notícia.
2. Estimar quantas publicações foram feitas desde esse ponto e reservar créditos suficientes no Apify. A consulta diária usa 50 registros; a execução manual permite escolher uma janela maior.
3. Em **Actions → Sincronizar Instagram → Run workflow**, selecionar `main` e preencher `post_limit` com uma quantidade suficiente para alcançar a última postagem já integrada, com uma margem de sobreposição (por exemplo, 100 ou 200, conforme o volume real). O limite de segurança do formulário é 1000; a disponibilidade real depende do Apify e do perfil. Não é preciso alterar o código.
4. Após a execução, verificar o número de novos registros nos logs e conferir datas, títulos, resumos, textos, categorias e links em `data/noticias.yml`. Códigos conhecidos não são importados novamente e os textos previamente revisados não são sobrescritos.
5. Confirmar que o período de atraso foi coberto, inclusive eventuais posts omitidos pelo provedor ou presentes apenas no inventário histórico. Se houver lacunas, recuperar os registros disponíveis por coleta complementar ou cadastro editorial manual. Postagens removidas, privadas ou indisponíveis não têm recuperação garantida.
6. Conferir o deploy do site e os novos registros no painel. As próximas execuções agendadas voltam à janela padrão de 50 publicações. Se o volume ou o intervalo entre coletas aumentar, revisar esse limite e o orçamento.

A recuperação deve ser considerada concluída apenas depois da comparação com o perfil, não somente porque o workflow terminou com sucesso. As legendas são tratadas por regras editoriais; títulos sugeridos podem exigir revisão. As URLs de mídia externas podem expirar.


### 7. Migrar as métricas da Cloudflare e as mídias externas

1. Conferir em qual conta está o site cadastrado no Cloudflare Web Analytics. Se for criada uma medição na conta institucional, cadastrar o hostname definitivo e atualizar o script em `analytics.html`. O histórico da medição anterior fica na conta de origem.
2. Depois da publicação, abra o site e confirme a chegada de visitas em **Cloudflare → Web Analytics**.


**Outras integrações e conteúdos:**

- Conferir logotipos, imagens e direitos de uso, links Lattes, redes sociais, vídeos e mídias externas; arquivos no Git não concedem direitos sobre conteúdos de terceiros.
- Se o grupo assumir a administração de canais como **GPENSC no Ar**, Spotify e serviços de podcasts, a equipe precisa receber acesso editorial **nessas plataformas**. O repositório guarda apenas a integração pública.
- Se adotar domínio próprio, confirmar o titular, a renovação, os registros DNS e o acesso ao registrador em nome da equipe institucional.

### 8. Arquivos e configurações que exigem revisão

Após conhecer o destino definitivo, buscar no código por `maiconcarlospng`, `Site-GPENSC-Teste`, `maicon-carlos.workers.dev`, pela URL antiga do Pages e por caminhos absolutos. Conferir pelo menos:

| Local | Revisar na migração |
| --- | --- |
| `admin/app.js` | `REPO`, `WORKER` e `ACCESS_WORKER`. Testar `mediaFileUrl()` ao copiar, abrir e recortar uma imagem. A raiz pública é calculada um nível acima de `admin/app.html`. |
| `admin/config.yml` | `backend.repo`, `backend.base_url`, `site_url`, `display_url` |
| `admin/cms.html` | Preconnect e referência do editor ao Worker OAuth |
| `admin-access-worker/worker.js` e `wrangler.toml` | `REPO`, `ALLOWED_ORIGIN` e Secrets na Cloudflare |
| `analytics.html` | Tag pública do Cloudflare Web Analytics |
| `_quarto.yml`, arquivos `.qmd`, `js/` e estilos | Links absolutos e caminhos afetados pelo novo endereço |
| `.github/workflows/publish.yml` | Permissões, publicação, `render-published` e GitHub Pages |
| `.github/workflows/instagram.yml` e `scripts/instagram/importar-instagram.py` | Secret do Apify, rotina e destino de commits |
| `README.md`, `COMO-EDITAR.md` e demais guias | URLs, nomes, responsáveis e instruções definitivas |

### 9. Testes de aceite e desativação da infraestrutura pessoal

**Não confundir validação com homologação:** antes da mudança, confirme o último deploy aprovado; no destino, registre testes autenticados reais e autorizados para ambos os modos de acesso. Verifique que um acesso sem permissão não grava. Teste envio de imagem, revisão em lote, fila, conflitos, restauração de backup e histórico; nunca use registros fictícios como conteúdo público. Confira controles inferiores da galeria, botão expansível de e-mail, egressos recolhidos, ausência de contadores na home e destaque da árvore em desktop e celular.

A migração estará concluída **apenas depois** de a equipe testar, usando suas próprias contas:

- [ ] A organização institucional tem pelo menos dois administradores e recuperação configurada.
- [ ] O histórico Git, `main`, `render-published`, tags e imagens foram preservados.
- [ ] O novo Pages publica por Actions sem erros; links, idiomas e mídia funcionam no celular e no computador.
- [ ] O login GitHub individual e o acesso por código funcionam, com permissões apropriadas.
- [ ] É possível criar, editar e excluir um registro de teste, enviar imagem e publicar a alteração.
- [ ] O GitHub Actions confirma a atualização no endereço definitivo.
- [ ] O Apify executa a coleta manual e automática com a conta institucional.
- [ ] As visitas aparecem no Cloudflare Web Analytics da conta institucional.
- [ ] As credenciais, recuperação, pagamentos e renovações estão sob responsabilidade institucional.
- [ ] README e guias mostram endereços e responsáveis oficiais, não placeholders.
- [ ] Foram revogados os tokens e códigos antigos, removidos acessos pessoais desnecessários e desligados workflows duplicados, **somente depois dos testes**.
- [ ] O repositório antigo foi arquivado ou mantido apenas como histórico, conforme decisão da coordenação.

**Teste final de independência:** alguém da coordenação entra no painel, publica uma alteração, acompanha o deploy, consulta as métricas e confirma a coleta automática **sem utilizar nenhuma conta, token ou código pessoal do desenvolvimento**. Se algum passo falhar, registrar a pendência e manter a infraestrutura de origem disponível até corrigir.

## Checklist antes da institucionalização

- [ ] Substituir textos e registros de demonstração por conteúdo revisado.
- [ ] Conferir links, e-mail, redes sociais e endereço institucional.
- [ ] Confirmar autorização para fotos e informações pessoais.
- [ ] Revisar acessibilidade, contraste, navegação por teclado e textos alternativos.
- [ ] Testar todas as páginas e a navegação em celular e desktop.
- [ ] Testar o painel, autenticação, permissões e upload.
- [ ] Definir responsáveis por conteúdo, infraestrutura e recuperação de acesso.
- [ ] Definir domínio público definitivo.
- [ ] Concluir a portabilidade descrita acima antes de declarar a versão como institucional.

## Entrega operacional

### Registro privado de serviços

Copiar a tabela para o espaço restrito da coordenação. Preencher o nome do titular e do substituto, identificador da conta, contato de recuperação, última validação, custo efetivo, pagador e próxima renovação. Usar “sem cobrança” apenas após conferir o plano. Guardar senhas, códigos e tokens em cofre institucional, fora da planilha.

| Serviço | Responsável proposto | O que conferir | Custo e renovação |
|---|---|---|---|
| Caixa institucional | Coordenação e suplente | Acesso delegado, recuperação e recebimento de alertas | Política da UFOP |
| Organização GitHub, Actions e Pages | Dois proprietários com contas individuais | Permissões, branches, ambientes, cotas, avisos de falha e faturamento | Conferir plano e cotas |
| OAuth e Workers | Administração técnica e suplente | Aplicativo, callback, origens, variáveis, validade e rotação das chaves | Conferir plano Cloudflare |
| Domínio, DNS e HTTPS | Coordenação e TI | Titular, registros anteriores, TTL e certificado | Registrar vencimento se aplicável |
| Instagram e Apify | Comunicação e suplente | Recuperação, limite de consumo, token e coleta agendada | Conferir créditos e ciclo |
| Web Analytics | Administração técnica | Identificador do site, relatórios e autorização da equipe | Conferir plano |
| Acervo e cópias | Custódia indicada pela coordenação | Local, permissões e data de restauração testada | Conferir armazenamento |
| Publicação adicional | Administração técnica | A etapa com nome Render atualiza a branch `render-published`. Confirmar separadamente se existe serviço Render conectado e atualizar a integração, se houver. | Verificar painel e cobrança |

### Cópia verificável e ensaio de recuperação

Pausar edições, salvar rascunhos pendentes e aguardar a publicação atual. Registrar em ambiente privado o último commit aprovado, origem DNS, configurações de Pages, OAuth, Workers e nomes dos Secrets. O Git não preserva essas configurações externas, permissões, issues nem anexos externos. Se houver Git LFS, preservar também os objetos LFS. Executar em diretório privado novo com Bash e Git.

```bash
set -eu
origem=https://github.com/maiconcarlospng/Site-GPENSC-Teste.git
git clone --mirror "$origem" origem.git
git -C origem.git rev-parse refs/heads/main refs/heads/render-published > versoes.txt
git -C origem.git bundle create ../gpensc.bundle --all
git -C origem.git bundle verify ../gpensc.bundle
git clone --mirror gpensc.bundle ensaio.git
git -C ensaio.git fsck --full
git -C ensaio.git rev-parse refs/heads/main refs/heads/render-published | diff - versoes.txt
git -C ensaio.git show main:admin/app.html > /dev/null
git -C ensaio.git show render-published:index.html > /dev/null
```

Guardar o pacote e o registro de versões em dois locais controlados. Para recuperar em repositório de contingência **vazio**, definir a variável DESTINO com a URL aprovada, manter Actions suspensas durante a restauração e executar no mesmo diretório.

```bash
git -C ensaio.git push "${DESTINO:?Informe a URL do repositório vazio}" 'refs/heads/*:refs/heads/*' 'refs/tags/*:refs/tags/*'
git ls-remote "$DESTINO" refs/heads/main refs/heads/render-published
```

Comparar as duas versões, configurar a branch padrão, regras, permissões, Secrets e Pages. Reativar apenas uma rotina de coleta. Nunca sobrescrever o repositório ativo com o espelho.

### Conferência de endereços

Na raiz de uma cópia de trabalho com Python 3 e PyYAML, executar:

```bash
python scripts/validacao/verificar-portabilidade.py
python scripts/validacao/verificar-portabilidade.py --estrito
```

A validação do painel executa o primeiro comando automaticamente e bloqueia divergências de repositório, URL pública, origem e Worker OAuth. O segundo é para o destino final. Ele também falha quando encontra referências antigas fora dos manuais, inclusive registros históricos que exigem classificação. Durante o desenvolvimento esse resultado é esperado. Conferir separadamente o Worker de código, callback, serviços externos e documentação. Não substituir créditos históricos indiscriminadamente.

Testar site na raiz e em subdiretório. Copiar um endereço de mídia com espaços e acentos, abrir em janela privada, recortar uma cópia e confirmar a prévia. O painel deve ficar em `admin/` sob a mesma raiz do site. No build completo, `scripts/publicacao/finalizar-site.py` reúne as folhas locais do painel em `admin/painel.css` com versão pelo conteúdo. Editar as fontes listadas em `admin/app.html`, nunca o CSS gerado.

### Retorno em caso de falha

1. Se falharem login, publicação, carregamento das páginas ou integridade dos dados, interromper a troca. A coordenação decide o retorno e registra horário e falha. Pausar novas edições e coletas duplicadas. Preservar as alterações posteriores ao backup em cópia separada.
2. Se o erro estiver em uma alteração isolada, criar uma branch a partir da main atual, executar `git revert SHA_DA_ALTERACAO` com o identificador confirmado, revisar e integrar a correção. Evitar reescrever a branch compartilhada.
3. Se a origem ainda funcionar, restaurar as configurações anteriores de domínio, DNS, Pages, callback e origens permitidas conforme o inventário. Se a transferência já retirou a origem do ar, recuperar em destino aprovado pelo procedimento acima e configurar os serviços para esse endereço. A transferência do GitHub não garante a existência de duas cópias.
4. Revalidar HTTPS, início, notícia, galeria, painel, publicação e acesso às mídias em janela privada. Conciliar edições posteriores e reativar a coleta uma única vez. Se apenas as métricas falharem, corrigir a integração sem interromper o site.
5. Registrar evidências e comunicar o endereço válido. Manter a infraestrutura anterior disponível até o aceite, salvo credencial comprometida, que deve ser revogada imediatamente.

### Troca de administradores e termo de entrega

- [ ] Coordenação registrou data, endereço oficial, versão publicada, responsáveis titular e suplente e local do inventário privado.
- [ ] Dois responsáveis confirmaram acesso individual com segundo fator e recuperação independente. O e-mail do grupo recebe os avisos.
- [ ] Novo responsável aceitou os convites, verificou faturamento, publicou e reverteu uma edição de teste, acompanhou Actions e conferiu a coleta agendada e as métricas.
- [ ] Equipe verificou a restauração do backup e revisou pendências antes de encerrar a transição.
- [ ] Após o aceite, remover os acessos do responsável anterior, substituir chaves sob sua guarda, testar novamente e atualizar os meios de recuperação.
- [ ] Coordenação e responsável técnico registraram aceite, data, exceções, prazo de solução e próxima revisão no espaço privado. Repetir a cada mudança de equipe.


## Funcionalidades editoriais recentes e sua portabilidade

As revisões, os intervalos por seção, a identificação das notícias importadas, a legenda original e as pautas editoriais são armazenados nos arquivos YAML correspondentes. Preserve esses arquivos e o histórico Git; a busca, o calendário e o histórico individual são funções do painel e não exigem um banco de dados ou assinatura de IA adicional. Os rascunhos locais devem ser publicados ou tratados antes da troca de endereço, pois não migram automaticamente entre navegadores ou origens.

O workflow `.github/workflows/auditar-links.yml` verifica os links externos semanalmente (segunda-feira, 09h25 UTC), ou por execução manual. Preserve o script `scripts/validacao/auditar-links-externos.py` e, quando existente, a branch `editorial-auditoria` com o relatório. No destino, confirme a permissão de gravação do `GITHUB_TOKEN` do workflow para a branch de relatório, execute a auditoria manualmente e abra **Gestão editorial → Links externos**. Não é necessário criar um token externo para esse fluxo. O relatório não modifica os dados publicados.

No teste de aceite, inclua a seleção individual e em lote, a configuração de prazos, o calendário, o histórico por registro, a busca por seção e arquivo e a comparação entre legenda original e notícia importada. O tratamento das legendas continua baseado em regras Python; não há dependência de API generativa. A configuração do Apify e o controle de créditos continuam necessários. O [manual de edição](COMO-EDITAR.md) descreve essas funções em linguagem voltada à equipe editorial.


A navegação editorial, os menus expansíveis, os favoritos, a busca global e a ajuda contextual são implementados em `admin/app.js`, `admin/app.html` e `admin/maintenance.js`. As preferências de navegação são locais e não precisam ser migradas; após a troca de endereço, os colaboradores podem configurá-las novamente. No aceite, teste também os grupos, a navegação móvel, os favoritos, os atalhos e a separação entre gestão editorial e manutenção técnica.

### Registro de situação pré-entrega

Em 15/12/2026, a publicação das correções de links foi aprovada. O painel foi testado em sessão autenticada no computador e em Chromium com quatro larguras móveis e API simulada (72 verificações aprovadas). A primeira auditoria de links foi concluída: 860 URLs, 757 OK, 100 para conferir e três classificados como quebrados, posteriormente corrigidos. Os resultados, limitações e pendências estão em [HOMOLOGACAO.md](HOMOLOGACAO.md). A migração e os testes de aceite no destino ainda não foram executados. Os nomes e endereço institucionais permanecem a definir.

### Documentação de entrega

Os manuais PDF são gerados das fontes Markdown em `docs/pdf/`. Entregue-os juntamente com o repositório e o registro de homologação, sem incluir credenciais. O ensaio móvel em Chromium não substitui testes com iPhone/Safari e Android reais. O alerta de descarte protege alterações ainda não adicionadas à fila; os rascunhos locais não são automaticamente transferidos entre endereços ou navegadores.

**Solução de problemas:** consulte o [guia de diagnóstico e recuperação do painel](DIAGNOSTICO-DO-PAINEL.md) para entrada por código, OAuth, permissões, falhas de carregamento, publicação e recuperação de rascunhos.

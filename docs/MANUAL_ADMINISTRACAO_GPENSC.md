# Manual de Administração do Site do GPENSC — UFOP

> **Para professoras e colaboradores:** consulte primeiro o [guia prático de uso do painel](GUIA-DAS-PROFESSORAS.md). Os procedimentos de infraestrutura deste manual ficam a cargo dos responsáveis técnicos.


> **Objetivo:** registrar a configuração atual do site de testes, o funcionamento do painel próprio, do Sveltia alternativo, dos dois modos de acesso, a gestão de usuários, a operação atual do painel e o plano para migrar o projeto para um GitHub institucional do GPENSC.
>
> **Segurança:** este documento não contém Client Secret, tokens ou senhas. Não coloque esses valores neste repositório.

## 1. Arquitetura atual

- Quarto, R, YAML, CSS e JavaScript geram o site estático; o GitHub Actions valida e publica no GitHub Pages e sincroniza a saída em `render-published`.
- `admin/index.html` redireciona para `admin/app.html`, o painel próprio do GPENSC. Ele lê o esquema `admin/config.yml`, prepara rascunhos e grava os lotes aprovados no GitHub. O Sveltia em `admin/cms.html` é o editor alternativo, não o motor dos formulários próprios.
- Dois Workers Cloudflare sustentam a autenticação: OAuth GitHub individual e acesso por código compartilhado com sessão temporária. O token de serviço permanece no Worker.
- O Apify fornece a coleta de Instagram; Python adapta as legendas sem IA generativa. Cloudflare Web Analytics mede o tráfego. O Render pode consumir `render-published`, quando conectado.
- O fluxo de auditoria de links gera o relatório separado na branch `editorial-auditoria`, depois da primeira execução bem-sucedida.

## 2. Endereços e configuração atuais

| Componente | Ambiente de desenvolvimento |
|---|---|
| Site | https://maiconcarlospng.github.io/Site-GPENSC-Teste/ |
| Repositório | `maiconcarlospng/Site-GPENSC-Teste` |
| Branch de fontes | `main` |
| Saída compilada | `render-published` |
| Painel principal | `/admin/` → `admin/app.html` |
| Editor alternativo | `admin/cms.html` |
| Worker OAuth | https://sveltia-cms-auth.maicon-carlos.workers.dev |
| Código OAuth (repositório separado) | `maiconcarlospng/sveltia-cms-auth` — confirmar acesso e versão efetivamente publicada |
| Worker de código compartilhado | https://gpensc-admin-access.maicon-carlos.workers.dev |
| Código do Worker de acesso | `admin-access-worker/worker.js`, `wrangler.toml` |
| Esquema de conteúdo | `admin/config.yml` |

Essas referências foram revisadas no código do site em 15/12/2026. As configurações ativas das contas externas devem ser verificadas pelos administradores; não são comprovadas pela documentação.

## 3. Configuração do Sveltia CMS

A configuração também define `site_url` com o endereço público do site. Esse campo permite que o atalho do Sveltia para abrir o site publicado use a URL correta, especialmente no GitHub Pages quando o site fica em um subcaminho do domínio.

Valor atual: `https://maiconcarlospng.github.io/Site-GPENSC-Teste/`.

O arquivo `admin/config.yml` contém a configuração atual do backend:

```yaml
backend:
  name: github
  repo: maiconcarlospng/Site-GPENSC-Teste
  branch: main
  base_url: https://sveltia-cms-auth.maicon-carlos.workers.dev
```

- `name: github`: indica que o conteúdo é armazenado no GitHub.
- `repo`: proprietário e nome do repositório.
- `branch`: branch utilizada pelo CMS.
- `base_url`: endereço do Worker que intermedeia a autenticação.

Ao mudar para uma organização, substitua `repo` pelo identificador real no formato `ORGANIZACAO/REPOSITORIO`. Mantenha `base_url` somente se o Worker continuar no mesmo endereço.

Exemplo ilustrativo, não uma configuração já existente:

```yaml
backend:
  name: github
  repo: ORGANIZACAO/REPOSITORIO
  branch: main
  base_url: https://NOME-DO-WORKER.workers.dev
```

## 4. Aplicação OAuth do GitHub

Consulte o Client ID público na aplicação OAuth efetivamente usada. Não reutilize o identificador antigo para uma nova aplicação institucional.

O **Client Secret é confidencial**. Deve ficar somente no armazenamento de segredos do ambiente de execução, nunca neste manual, em `config.yml`, em JavaScript público, em URLs ou no repositório.

Configuração atual:

- Homepage URL: `https://maiconcarlospng.github.io/Site-GPENSC-Teste/`
- Authorization callback URL: `https://sveltia-cms-auth.maicon-carlos.workers.dev/callback`

A callback configurada no GitHub deve coincidir exatamente com o endereço esperado pelo Worker.

Para revisar a aplicação, entre no GitHub com a conta proprietária e abra **Settings → Developer settings → OAuth Apps**. A localização dos menus pode variar.

Ao criar uma nova aplicação OAuth para o GPENSC, será necessário configurar o Client ID e o Client Secret correspondentes no Worker, além da callback correta. Transferir o repositório não transfere automaticamente as credenciais OAuth nem as configurações do Cloudflare.

## 5. Cloudflare Workers: variáveis e segredos

O Worker atual está disponível em:

`https://sveltia-cms-auth.maicon-carlos.workers.dev`

O repositório do código é `maiconcarlospng/sveltia-cms-auth`. O arquivo `wrangler.toml` atual contém:

```toml
name = "sveltia-cms-auth"
main = "src/index.js"
compatibility_date = "2023-03-24"
```

O código do Worker espera estas variáveis:

| Nome | Tipo | Valor/finalidade |
|---|---|---|
| `GITHUB_CLIENT_ID` | Variable | Client ID da aplicação OAuth |
| `GITHUB_CLIENT_SECRET` | Secret | Client Secret correspondente; não registrar seu valor em arquivos |
| `ALLOWED_DOMAINS` | Variable | `maiconcarlospng.github.io` para o site atual |

A variável `ALLOWED_DOMAINS` participa da validação do domínio informado no fluxo de autenticação. Antes de mudar de domínio, examine como ela é lida em `src/index.js` e configure o valor compatível com o novo endereço.

### Onde configurar as variáveis

1. No painel Cloudflare, abra **Workers & Pages**.
2. Selecione `sveltia-cms-auth`.
3. Acesse as configurações do Worker.
4. Localize **Runtime variables and secrets**.
5. Selecione o ambiente **Production**.
6. Configure `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` e `ALLOWED_DOMAINS`.
7. Salve e publique/reimplante, se solicitado.

### Erro encontrado e solução

O serviço retornava:

```text
OAuth app client ID or secret is not configured.
```

As variáveis estavam em **Builds → Variables and secrets**, mas o código precisava delas durante a execução do Worker. A solução foi adicionar as três entradas também em **Runtime variables and secrets**, no ambiente **Production**.

- **Runtime variables and secrets:** valores disponíveis ao código executado pelo Worker.
- **Builds → Variables and secrets:** valores disponíveis ao processo de build/deploy; não substituem necessariamente as variáveis de execução.

Não remova variáveis de build sem confirmar se o processo de implantação as utiliza. Para esse erro, a configuração crítica é a de Runtime.

### Teste de autenticação

URL de teste atual:

https://sveltia-cms-auth.maicon-carlos.workers.dev/auth?provider=github&site_id=maiconcarlospng.github.io&scope=repo%2Cuser

O comportamento esperado é iniciar o fluxo de autenticação do GitHub sem a mensagem de variável ausente. Depois, teste também pelo painel `/admin/` e confirme que o CMS consegue acessar o repositório.

A URL de teste não deve conter Client Secret.

## 6. Como liberar acesso a integrantes

Para acesso individual, cada integrante deve usar sua própria conta GitHub. Não compartilhe contas nem senhas. O painel também oferece acesso por código, com as limitações descritas na seção 7.

Para editar conteúdo pelo CMS, a conta normalmente precisa de permissão de escrita no repositório. A permissão de leitura, sozinha, não permite gravar alterações.

### Repositório em uma conta pessoal

1. Abra o repositório do site.
2. Entre em **Settings → Collaborators** ou na seção equivalente de acesso.
3. Convide o nome de usuário GitHub do integrante.
4. Conceda a menor permissão suficiente. Para editores de conteúdo, comece avaliando a função **Write**.
5. A pessoa deve aceitar o convite.
6. Ela poderá acessar `/admin/` e fazer login com sua própria conta GitHub.

### Repositório em uma organização do GPENSC

É preferível administrar o acesso por equipes de uma organização GitHub em vez de conceder permissões individuais sem padrão.

Divisão possível:

- **Owners/administradores:** poucas pessoas responsáveis pela organização e segurança.
- **Equipe de manutenção:** pessoas que cuidam do código, configuração e publicação.
- **Equipe de conteúdo:** pessoas que editam páginas e notícias pelo CMS.

Atribua a cada equipe somente o acesso necessário. Não conceda **Admin** a todos os editores.

Organizações podem restringir aplicações OAuth. Se o login funcionar, mas o CMS não conseguir acessar o repositório, confira os convites, a permissão de escrita, as políticas da organização e as permissões efetivamente concedidas à aplicação.

### Retirar acesso

1. Remova o acesso direto ao repositório ou retire a pessoa da equipe que o concede.
2. Verifique se outra equipe ou convite ainda dá acesso.
3. Revise separadamente os acessos ao Cloudflare e à administração da aplicação OAuth.
4. Nunca peça nem transfira a senha pessoal de um integrante.

O OAuth não concede edição a qualquer usuário automaticamente. Acesso ao repositório também não concede, por si só, acesso administrativo ao Cloudflare.

## 7. Painel administrativo em produção

O painel principal possui navegação expansível no menu verde, busca global, favoritos e atalhos locais, ajuda contextual nos formulários e divisão entre Gestão editorial e Manutenção técnica. A edição entra em uma fila; o envio ao GitHub ocorre apenas após Revisar e publicar. Consulte o [manual de edição](COMO-EDITAR.md) e [operação do painel](operacao-do-painel.md). A interface própria é mantida em `admin/app.html`, `admin/app.js`, `admin/maintenance.js` e folhas CSS locais. Não altere o Sveltia esperando que isso modifique automaticamente o painel principal.

### Acesso por código

O segundo Worker usa `ALLOWED_ORIGIN` (origem exata sem caminho), `GITHUB_TOKEN` com acesso restrito ao repositório, `ACCESS_CODE` e `SESSION_SECRET`. Consulte [instruções do Worker](../admin-access-worker/README.md). O código é compartilhado, não identifica cada pessoa. A troca do código invalida as sessões anteriores; configure controle de tentativas e teste as operações autorizadas e bloqueadas.

### Configurações e tópicos de localização

Em Configurações, edite textos institucionais e listas de tópicos do endereço. Campos estruturais novos exigem revisão do esquema, do painel e do renderizador. Alterações de conteúdo não exigem programação.

## 8. Transferência para GitHub institucional do GPENSC

Use como roteiro único o [guia de portabilidade institucional](portabilidade.md), que inclui inventário, cópia verificável, transferência do repositório, reconfiguração dos dois Workers, OAuth, Pages, Actions, Apify, Web Analytics, Render, auditoria de links, testes de aceite e retorno. O repositório do OAuth é independente do site: não esqueça de transferir ou reproduzir seu código e deploy, além de confirmar o aplicativo OAuth e o callback. Não execute a troca antes de definir a conta, o domínio e os responsáveis institucionais. Não desligue a origem até a homologação.

## 9. Manutenção e resolução de problemas

### Erro: `OAuth app client ID or secret is not configured.`

Confira se `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET` estão configurados em **Runtime variables and secrets → Production**. A variável no ambiente de build, isoladamente, não basta.

### Login funciona, mas o CMS não acessa ou não grava no repositório

- Confirme que `repo` e `branch` em `admin/config.yml` estão corretos.
- Confirme que a conta autenticada tem permissão de escrita.
- Verifique convites pendentes e regras da organização.
- Confira se a aplicação OAuth tem as autorizações exigidas pelo fluxo.
- Confira logs do Worker sem registrar nem compartilhar segredos.

### O site abre, mas o painel ou os arquivos não

Confirme o URL de publicação, os caminhos relativos/base URL do Quarto, a presença da pasta `admin/` e se o GitHub Pages publicou a versão mais recente.

### Alterações no painel quebraram após uma atualização

Identifique se a falha ocorre no painel próprio (`admin/app.html`, `admin/app.js` e folhas de estilo) ou no Sveltia alternativo. Confira o cache, o commit publicado, os logs e os testes de regressão antes de alterar estilos. Reproduza problemas de responsividade com a auditoria móvel e não modifique registros reais para testar.

## 10. Checklist periódico

- [ ] Confirmar que há pelo menos duas pessoas responsáveis.
- [ ] Revisar integrantes e equipes com acesso ao repositório.
- [ ] Revisar pessoas com acesso ao Cloudflare e à aplicação OAuth.
- [ ] Verificar se as variáveis do Worker permanecem em Runtime.
- [ ] Testar periodicamente os dois logins e a gravação autorizada pelo painel próprio.
- [ ] Manter backup e registro das mudanças de configuração.
- [ ] Nunca salvar Client Secret ou tokens no repositório.
- [ ] Atualizar este manual quando URLs, contas, repositórios, domínios ou fluxos de publicação mudarem.

## 11. Homologação e estabilidade

Consulte [HOMOLOGACAO.md](HOMOLOGACAO.md). O painel protege formulários não salvos com confirmação visível, limita o tempo de consultas de leitura e impede navegação durante a atualização dos cadastros. O workflow de auditoria móvel testa 320, 390, 430 e 980 px com API simulada; não precisa de credenciais. A auditoria periódica de links publica relatório na branch `editorial-auditoria`. A disponibilidade do relatório não comprova que todo link funciona em todos os navegadores. O código de acesso não tem a mesma rastreabilidade individual que o GitHub.

**Solução de problemas:** consulte o [guia de diagnóstico e recuperação do painel](DIAGNOSTICO-DO-PAINEL.md) para entrada por código, OAuth, permissões, falhas de carregamento, publicação e recuperação de rascunhos.

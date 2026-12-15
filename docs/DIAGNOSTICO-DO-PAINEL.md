# Diagnóstico e recuperação do painel do GPENSC

**Revisão: 15/12/2026.** Guia operacional para administradores. O endereço atual é provisório. Não exponha códigos, tokens, Client Secret, cabeçalhos Authorization, respostas de autenticação nem arquivos com credenciais. Os procedimentos abaixo não alteram serviços por si só.

## 1. Entrada por código: arquitetura e configuração

O acesso por código é independente do OAuth GitHub. Em `admin/app.js`, o navegador envia o código para `ACCESS_WORKER + /token/login`. Se aceito, recebe uma sessão assinada com validade de 8 horas; depois carrega a configuração e os YAML pelo proxy `/github?path=...`. O token GitHub nunca é entregue ao navegador. O código não identifica individualmente o editor; priorize contas GitHub individuais.

### Conferir no Cloudflare após a transferência

- Worker: `gpensc-admin-access`, fonte `admin-access-worker/worker.js`, configuração `admin-access-worker/wrangler.toml`. Endereço atual: https://gpensc-admin-access.maicon-carlos.workers.dev.
- Em Workers & Pages → Worker → Settings → Variables and Secrets (ambiente de produção), cadastrar como **Secrets**: `GITHUB_TOKEN` (fine-grained, restrito ao repositório definitivo, Contents Read and write e Metadata Read-only), `ACCESS_CODE` (mínimo 24 caracteres, aleatório) e `SESSION_SECRET` (mínimo 32 caracteres, aleatório). Conferir validade, aprovação pela organização e titularidade do token.
- Variable `ALLOWED_ORIGIN`: origem exata do site, sem caminho, sem barra final. Atual: `https://maiconcarlospng.github.io`. Em domínio próprio, usar sua origem HTTPS efetiva. A URL completa do GitHub Pages de projeto não é a origem.
- Atualizar `REPO` e `BRANCH` no Worker e no painel; atualizar `ACCESS_WORKER` em `admin/app.js` para o endpoint publicado. Revisar também `admin/config.yml` e os demais caminhos do guia de portabilidade.
- Gerar novos segredos no destino, registrar somente no cofre institucional. Exemplos locais: `openssl rand -base64 32` para o código e `openssl rand -hex 32` para a chave. Nunca copiar saídas para o Git, PDF ou conversa pública. Configure e confira a regra de limitação de tentativas para POST /token/login na Cloudflare; sua existência em produção deve ser confirmada.
- Publicar o Worker, concluir o deploy do site e testar em uma janela privada, sem rascunhos pendentes. Testar código válido, código incorreto uma vez, expiração/saída e uma operação de escrita legítima e autorizada.

## 2. Entrada por código: identificar a falha

Abra DevTools → Network ou logs do Worker, observando somente URL (sem segredos), método, status e mensagem sanitizada. Se a primeira requisição POST falhar, investigue o Worker de login. Se retornar 200 mas a tela não carregar, investigue as consultas GET seguintes.

| Sintoma / status | Verificação e correção |
| --- | --- |
| Informe o código / 400 | Conferir preenchimento, digitação e formato da requisição. |
| Código inválido / 401 no POST | Código incorreto ou antigo. Confirmar com coordenação em canal privado; não repetir tentativas. Conferir ACCESS_CODE no ambiente de produção. |
| Não foi possível conectar / CORS / 403 de origem | Verificar URL do ACCESS_WORKER, HTTPS, DNS e ALLOWED_ORIGIN. O Worker rejeita origem diferente com 403 sem CORS. |
| 404 no POST | Worker/rota incorreta ou versão antiga. Conferir /token/login, deploy e cache do painel. |
| 503 no POST | Secrets ausentes ou comprimento inválido; conferir GITHUB_TOKEN, ACCESS_CODE (24+), SESSION_SECRET (32+). |
| 429 | Limite de tentativas ou serviço; respeitar intervalo e revisar a regra. Não desabilitar proteção. |
| POST 200 e GET 401 | Sessão expirada/revogada ou token GitHub inválido. Entrar novamente; se persistir, conferir token no Worker. |
| POST 200 e GET 403 | Rota, repo ou branch não autorizados; token, política da organização, permissão ou rate limit do GitHub. Não ampliar lista de rotas indiscriminadamente. |
| POST 200 e GET 404 | Verificar repositório definitivo, caminhos admin/config.yml e data/*.yml e acesso da credencial. |
| Consulta excedeu tempo de espera | Leituras têm limite de 30 s por requisição. Carga total pode demorar mais. Checar conexão e API; usar Tentar carregar novamente quando disponível. |
| Entra, mas não grava | Contents Read and write, branch main, proteção da branch, aprovação do token, conflito SHA, limite do corpo (12 MiB no Worker). |
| Envio por código interrompido | O envio é sequencial. Conferir commits que chegaram e itens ainda na fila. Não reenviar tudo sem conferir. |
| Histórico ou acessos administrativos indisponíveis | Algumas rotas administrativas não são autorizadas pelo proxy; usar GitHub individual com permissão apropriada. |

Teste de CORS sem enviar código/token (substituir os exemplos):

```bash
curl -i -X OPTIONS 'URL_DO_WORKER/token/login' \
  -H 'Origin: https://HOST_DO_SITE' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
```

Esperado: 204 e Access-Control-Allow-Origin com a origem correta. Isso não testa o código nem o token do GitHub. Para revogar acesso, trocar ACCESS_CODE invalida sessões do código anterior; trocar SESSION_SECRET invalida as assinaturas anteriores. Planejar a rotação para evitar perda de rascunhos na sessão por código.

## 3. Login individual GitHub (OAuth)

O Worker OAuth é separado (`sveltia-cms-auth`). Conferir o repositório independente e a versão publicada, o OAuth App e seu callback exato `/callback` do Worker, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` em Runtime/Production, `ALLOWED_DOMAINS` (hostname), `WORKER` no painel e `backend.base_url` no Sveltia. Permitir popup para autorização. Se aparecer "OAuth app client ID or secret is not configured.", revisar as variáveis de runtime. Se a conta não puder gravar, conferir convite aceito, acesso de escrita e regras da organização. Não conceder admin indiscriminadamente.

## 4. Edição, rascunhos e publicação

- Fechar formulário alterado mostra aviso explícito: Continuar editando ou Descartar alterações. A fila já registrada não é apagada.
- Adicionar à fila ainda não publica. Revisar e publicar envia as mudanças; a página muda após o deploy.
- Atualizar dados bloqueia novas edições enquanto consulta a API; troca conteúdo e SHA juntos. Conflito de SHA protege as mudanças de outras pessoas. Compare a versão atual, preserve o rascunho e refaça a edição sobre a base correta.
- Acesso GitHub individual usa commit único quando permitido; acesso por código usa envio sequencial. Se a resposta de escrita se perder, conferir commits/arquivos no GitHub antes de tentar novamente.
- Rascunhos são locais ao navegador, origem, conta ou sessão. Não limpar cookies/armazenamento, sair do modo código ou trocar endereço antes de publicar ou tratar a fila. Nunca colocar tokens em backup JSON.
- Se o site não atualizar: Actions → Publicar site Quarto → conferir validação, compilação e deploy. Ver o primeiro erro, corrigir e testar. Não forçar a main nem ignorar a validação.
- Se o editor ficar em branco, verificar o console e a presença de app.html, CSS, JS e bibliotecas; recarregar após publicar sem apagar rascunhos. Compare o endereço efetivo e o cache.

## 5. Problemas de conteúdo e serviços

| Sintoma | Ação |
| --- | --- |
| Fotos não aparecem | Conferir caminho em img/, vínculos, upload, extensão, permissões, acervo publicado e cache. |
| Links externos | Consultar Gestão editorial → Links externos; verificar a fonte oficial. 404/410 merecem correção; bloqueios e redirects exigem revisão manual. |
| Instagram atrasado | APIFY_TOKEN, saldo/créditos, logs e janela post_limit; comparar última postagem integrada e recuperar lacunas conforme portabilidade. |
| Métricas vazias | Cloudflare Web Analytics: hostname, tag em analytics.html e visitas após publicação. |
| Backup incompatível | Validar estrutura e comparar versão; recuperar a seção pela fila. Não restaurar toda main para corrigir um arquivo. |
| Menu, texto ou botão desalinhado | Testar navegador real, 320/390/430/980 px, fonte maior, contraste e modo escuro. Conferir regras CSS e arquivo publicado. |

## 6. Evidências e aceite

Consulte [HOMOLOGACAO.md](HOMOLOGACAO.md). Os testes de regressão e a auditoria móvel com Chromium/API simulada passaram; a auditoria de links gerou relatório e três URLs foram corrigidas. Isso não certifica as credenciais do futuro destino. Testar ambos os logins, rejeição de acesso indevido, upload, fila, gravação autorizada, recuperação controlada, iPhone/Safari, Android e aceitação pela coordenação. Preservar a origem até concluir o aceite.

[Portabilidade](portabilidade.md) · [Administração](MANUAL_ADMINISTRACAO_GPENSC.md) · [Operação](operacao-do-painel.md)

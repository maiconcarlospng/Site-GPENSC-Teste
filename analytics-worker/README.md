# Estatísticas do GPENSC no painel

O Cloudflare Web Analytics recebe os eventos pela tag em `analytics.html`. O Worker de estatísticas consulta a API GraphQL e o painel exibe visualizações, visitas, evolução diária, páginas mais acessadas e origens. Os períodos de 7, 30 e 90 dias incluem o dia atual e usam datas UTC.

## Configurar a consulta

1. Na conta Cloudflare que contém o site no **Web Analytics**, identifique o **Account ID** e o **Site Tag**. O [endpoint de informações dos sites](https://developers.cloudflare.com/api/resources/rum/subresources/site_info/) distingue `site_tag` de `site_token`. Use o `site_tag` do site certo. O token público da tag do rastreador vai em `analytics.html`.
2. Crie um [token de API de leitura de Analytics](https://developers.cloudflare.com/analytics/graphql-api/getting-started/authentication/api-token-auth/) com **Account → Account Analytics → Read**, limitado à conta do GPENSC.
3. Publique `worker.js` como Worker de módulo ES usando o editor da Cloudflare ou `npx wrangler deploy` nesta pasta.
4. Em **Workers & Pages → gpensc-analytics → Settings → Variables and Secrets**, defina:
   - `CF_ANALYTICS_API_TOKEN` como **Secret**.
   - `CF_ACCOUNT_ID` e `CF_WEB_ANALYTICS_SITE_TAG` como variáveis.
   - `ALLOWED_ORIGIN` com a origem do painel, por exemplo `https://maiconcarlospng.github.io`, sem caminho ou barra final.
5. Em `data/analytics.json`, preencha `apiUrl` com a URL base do Worker, sem `/summary`, e publique o site. O token privado fica exclusivamente como Secret no Worker.

## Validar e transferir

- Abra o site público e confira se as visitas chegam ao Cloudflare Web Analytics. Confira no painel os totais, o gráfico e os rankings nos três períodos.
- O endpoint `GET /summary?days=7|30|90` devolve somente agregados do site configurado. A origem permitida limita chamadas feitas pelo navegador. O endpoint serve métricas agregadas públicas e não usa o login do painel como autenticação.
- Na conta institucional, publique o Worker, confirme a origem do painel, configure o site e o token de consulta e teste antes de retirar o Worker antigo. Se criar uma nova medição, atualize a tag e o Site Tag. Os relatórios anteriores ficam na conta da medição original.

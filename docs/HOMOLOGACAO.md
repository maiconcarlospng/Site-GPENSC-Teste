# Como conferir uma entrega do GPENSC

Antes de aprovar uma versão, compare o commit em `main` com o que foi publicado. A execução de um teste sobre uma versão anterior não confirma a revisão em análise.

## Qual teste executar

| O que mudou | Onde verificar | O que conferir |
| --- | --- | --- |
| Páginas, dados, estilos ou painel | [Publicar site Quarto](../.github/workflows/publish.yml) | Validação, compilação e publicação no GitHub Pages. Em pull requests, a publicação é omitida. |
| Site no celular | [Testar site e painel no celular](../.github/workflows/auditar-mobile.yml), opção `site` | HTML de `render-published` em Chromium e WebKit. Confira o relatório de cada navegador e as capturas. |
| Edição pelo celular | Mesmo fluxo, opção `painel` | Formulários, menu, descarte, preferências e fila com API simulada. |
| Site e edição pelo celular | Opção `ambos` | Rode após a publicação para conferir o site compilado e o painel da revisão escolhida. |
| Serviço de entrada | Opção `autenticacao` | Redirecionamento do GitHub e resposta do serviço de código. A rotina não efetua login. |
| Endereços externos | [Auditoria periódica de links](../.github/workflows/auditar-links.yml) | Consulte o relatório da branch `editorial-auditoria`. Confira manualmente os bloqueios de terceiros antes de remover um endereço. |

## Como interpretar os resultados

No GitHub Actions, abra a execução e anote a revisão, o navegador e a página. Os relatórios móveis ficam disponíveis por 14 dias. Em caso de erro, confira a largura e a mensagem no JSON. As páginas compiladas podem mudar depois do teste.

- **Site** — `mobile-report/report-chromium.json` e `mobile-report/report-webkit.json`. O teste percorre as páginas públicas geradas a partir dos arquivos Quarto da raiz e a entrada do painel. As requisições de terceiros ficam bloqueadas.
- **Painel** — `mobile-qa/report.json`. Cada registro indica a largura, a ação, o resultado e as medições. O teste usa dados locais e bloqueia gravações remotas.
- **Execução local** — consulte o [guia dos testes](../scripts/validacao/README.md).

## Aceite institucional

A equipe responsável deve confirmar o endereço e os responsáveis pela infraestrutura, transferir os serviços, verificar os dois métodos de login no destino e testar uma edição autorizada. Também deve ensaiar a recuperação de backup, conferir a navegação em iPhone e Android reais e registrar o aceite da coordenação. Não inclua credenciais em capturas ou relatórios.

Consulte o [plano de portabilidade](portabilidade.md) e a [operação do painel](operacao-do-painel.md).

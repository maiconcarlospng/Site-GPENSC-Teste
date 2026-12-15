# Estado de homologação e manutenção

**Revisão: 15/12/2026.** Este registro distingue evidências de teste de pendências de transferência. A infraestrutura ainda pertence ao ambiente de desenvolvimento; nenhuma titularidade foi transferida.

| Verificação | Resultado e evidência |
| --- | --- |
| Site público e publicação | Validação, Quarto/R e GitHub Pages aprovados na [publicação 49521553270](https://github.com/maiconcarlospng/Site-GPENSC-Teste/actions/runs/49521553270), incluindo as correções dos três links classificados como quebrados. |
| Painel autenticado desktop | Login individual, navegação, revisão em lote, editor, busca e ordenação de notícias, fila vazia, biblioteca de mídia, central técnica e preferências visuais examinados em sessão autorizada. Testes reversíveis; nenhuma publicação de dados fictícios. |
| Proteção do editor | Confirmação de descarte dentro do formulário, com Continue editando ou Descartar alterações; detecção também por comparação dos campos. Atualização de dados bloqueia edição concorrente e só substitui conteúdo e SHA quando todas as leituras terminam. |
| Auditoria móvel | [Execução 49521809526](https://github.com/maiconcarlospng/Site-GPENSC-Teste/actions/runs/49521809526): 72 verificações aprovadas em Chromium, com toque, larguras 320, 390, 430 e 980 px. Sem rolagem horizontal, recorte dos controles medidos, erros JavaScript ou escritas remotas. API simulada com dados públicos do repositório; não equivale a teste em Safari/iPhone físico. Botões de busca do menu e de fechamento/ações do editor receberam ajuste de alvo de toque depois dessa medição. |
| Fila e recuperação | Testes isolados aprovados na validação: persistência, recuperação de rascunho, descarte, envio atômico GitHub, envio sequencial por código e rejeição de conflito de SHA. Não houve restauração ou envio fictício em produção. |
| Links externos | [Primeira auditoria 49512815120](https://github.com/maiconcarlospng/Site-GPENSC-Teste/actions/runs/49512815120): 860 URLs, 757 OK, 100 para conferência manual, 3 classificados como quebrados. Corrigidos os dois links de notícias e removido o YouTube não confirmado; Instagram/Spotify preservados. O relatório é uma fotografia da data da verificação, não é alterado retroativamente. Os 100 itens não são automaticamente links quebrados. |
| Aceite institucional | Pendente: confirmar destino e responsáveis, transferir serviços/credenciais, testar ambos os logins no destino, publicar uma alteração legítima autorizada, ensaiar backup/recuperação controlada, conferir Safari/Android e obter aceite da coordenação. |

## Como repetir os testes

- Actions → Publicar site Quarto: validação do painel, build e Pages. Os testes de regressão ficam em `scripts/validacao/`.
- Actions → Auditoria periódica de links externos: semanal (segunda-feira, 09:25 UTC), manual e ao atualizar a rotina; relatório em `editorial-auditoria`, sem alteração dos cadastros.
- Actions → Auditoria móvel do painel: manual e ao atualizar o script/workflow. Chromium usa respostas simuladas, bloqueia chamadas externas de escrita e armazena medições e capturas como artefato por 14 dias. Consulte as linhas MOBILE_QA; o sucesso do job isoladamente não substitui a leitura dos resultados individuais.
- No aceite, repita navegação, login, editores e revisão com dispositivos reais. Nunca exponha código compartilhado, tokens ou Client Secret em capturas, logs ou arquivos públicos.

Consulte [Portabilidade](portabilidade.md), [Administração](MANUAL_ADMINISTRACAO_GPENSC.md) e [Operação](operacao-do-painel.md).


### Refinamento das páginas públicas — 15/12/2026

A auditoria visual de 13 páginas motivou ajustes de navegação interna, busca de notícias por texto/categoria/ano, filtros de ensino, títulos da história, identificação de parceiros, orientações recolhíveis da árvore, ordem dos podcasts e acabamento da agenda. O índice textual de notícias é gerado por `scripts/publicacao/finalizar-site.py` na compilação; as páginas individuais e a paginação estática por categoria continuam disponíveis sem JavaScript. Não há novos campos editoriais obrigatórios nem serviços externos adicionais. A publicação e os testes de interação desta revisão devem ser confirmados no workflow e no endereço publicado; a configuração do Worker de entrada por código permanece para a portabilidade institucional.

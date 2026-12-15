# Acervo público do Instagram — importação reversível

**Perfil consultado:** @gpenscufop  
**Origem:** Apify Instagram Scraper, dataset `FOxCJXaQJFkuOIct6` (17/11/2026)  
**Situação:** arquivo histórico em revisão editorial, não cadastro institucional validado.

## Acervo histórico e publicações atuais

- A extração de 17/11/2026 registrou 655 códigos distintos. O conteúdo simplificado está em `data/instagram/registros-01.json` a `registros-07.json`. As legendas e os metadados originais foram preservados no dataset de origem e na branch `inventario-instagram-2026-11`.
- `data/instagram/pautas.yml` preserva as pautas criadas para a triagem. Use esses registros como material de referência editorial.
- O antigo endereço `acervo-instagram.html` encaminha para **Divulgação científica**. Na publicação atual, as notícias importadas são editadas em **Notícias** e os demais conteúdos são cadastrados na seção correspondente.
- Para operar a coleta agendada, executar manualmente e recuperar publicações acumuladas, veja o [guia de portabilidade](portabilidade.md#6-migrar-coleta-do-instagram-e-apify).

## Backup integral anterior

O estado do repositório anterior à inclusão do acervo foi preservado em:

`backup-pre-acervo-instagram-2026-11-17`

Apenas se for necessário eliminar também a infraestrutura da importação, compare a branch de backup com a main e reverta os commits **específicos da importação**. Não force a main para a branch antiga: isso apagaria outras mudanças realizadas depois.

## Cuidados editoriais

- As categorizações, os agrupamentos e os títulos de triagem foram criados automaticamente e podem conter erros.
- Não presumir que toda menção a estudo seja artigo publicado, que toda defesa possua todos os dados bibliográficos, ou que toda atividade seja projeto de extensão formalmente cadastrado.
- Eventos antigos pertencem ao acervo histórico: **não** adicioná-los à agenda de próximos eventos.
- Não preencher automaticamente equipe, egressos, currículo Lattes, DOI ou coordenadores com informações incompletas das postagens.
- URLs das fotos e vídeos hospedados no Instagram podem expirar; os arquivos de mídia **não foram baixados permanentemente**.
- Um registro recuperado no conjunto tem autoria externa (@tvufop); confirmar o vínculo e a pertinência na revisão.

## Importações novas e revisão

O importador atual (`scripts/instagram/importar-instagram.py`) adapta legendas com regras Python, sem IA generativa. Registra a legenda original, método de importação e situação Pendente; o painel permite comparar e confirmar a revisão. As notícias antigas não são reescritas nas novas coletas. O status pendente não bloqueia publicação automática. Na transferência, preserve a branch de inventário, os JSON históricos, os YAML, a saída `render-published` e os datasets relevantes da conta Apify.

**Conferência dos links (15/12/2026):** o relatório de auditoria externa permite localizar URLs quebradas e preservar a notícia ao substituir o endereço pela fonte correta. Duas notícias tiveram apenas seus links de conteúdo corrigidos, sem reescrever o acervo histórico. Consulte [HOMOLOGACAO.md](HOMOLOGACAO.md).

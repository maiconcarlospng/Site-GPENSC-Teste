# GPENSC · Guia visual da página inicial

## Identidade

A página apresenta o trabalho do Grupo de Pesquisa e Ensino em Nutrição e Saúde Coletiva da UFOP. Fotografias do grupo e ilustrações botânicas identificam as seções. Mantenha os títulos diretos e a sequência editorial definida em `index.qmd`.

## Cores

| Cor | Uso |
| --- | --- |
| Verde-floresta `#1F4D2B` | Títulos, texto dos atalhos e contorno de foco |
| Verde-folha `#5F9A3E` | Folhas e detalhes gráficos |
| Verde claro `#F2F6EF` | Fundo dos atalhos de pesquisa |
| Verde médio `#E2EFDE` | Realce dos atalhos ao passar o mouse |
| Verde acinzentado `#415946` | Descrição da Árvore do Conhecimento |
| Laranja `#D9731F` | Frutos e detalhes da ilustração |
| Laranja escuro `#A6480E` | Fundo do botão Explorar conexões com texto branco |

## Tipografia

Use Inter e a pilha de fontes de sistema de `--gp-fonte`. Preserve a hierarquia dos títulos de seção. Os atalhos usam peso 650, entrelinha 1,32 e tamanho fluido de 0,96 a 1,06 rem em telas largas. Até 600 px, use 14 px e permita quebra dos rótulos. A descrição da árvore usa entrelinha 1,55 e largura de leitura de até 54 caracteres tipográficos.

## Componentes

- Os quatro atalhos levam a linhas de pesquisa, projetos, teses e dissertações e publicações. Toda a área de cada atalho é clicável. Ícone e seta complementam o nome.
- O botão Explorar conexões leva a `arvore.html`. Mantenha o link independente da ilustração e com pelo menos 44 px de altura.
- No foco por teclado, use contorno de 3 px com afastamento de 4 px. Os links da agenda e os rótulos dos atalhos ficam sublinhados em foco ou sob o ponteiro.

## Composição

Alinhe as seções à grade existente. A distância entre atalhos varia de 10 a 18 px em telas largas e passa a 9 px até 600 px. Preserve a proporção 4:3 da ilustração e o espaço reservado antes do carregamento.

## Profundidade e movimento

Os atalhos têm fundo plano e cantos de 6 px. A profundidade se concentra na árvore, modelada a partir de `img/ilustracoes/arvore-home.svg`. O módulo local Three.js r160 é carregado sob interação. A cena para de renderizar quando o giro termina.

## Preservação do conteúdo

Mantenha os textos e dados institucionais nas fontes do Quarto e do painel. Não duplique notícias, fotos ou datas no JavaScript da ilustração. Evite animação contínua e efeitos que escondam links.

## Responsividade

A grade passa de quatro para duas colunas até 1099 px. Até 600 px, o ícone fica acima do rótulo. Confira as larguras de 320, 390, 768, 1280 e 1440 px. Com movimento reduzido, economia de dados sinalizada pelo navegador ou falha no carregamento do 3D, a imagem SVG deve permanecer visível.

## Revisão de alterações

Confira os atalhos com Tab e Enter, verifique a leitura de Teses e dissertações na menor tela e teste a árvore com toque e mouse. Bloqueie o módulo Three.js no teste e confirme que Explorar conexões mantém o destino. Revise a ordem das folhas em `_quarto.yml`, especialmente `home-refinamentos.css` e `site-density.css`.

Estrutura do guia adaptada de [Awesome Design MD](https://github.com/VoltAgent/awesome-design-md). As referências visuais e as medidas são do GPENSC.

## Painel administrativo

O painel prioriza a edição de conteúdo. A busca global e a criação de registros vêm antes dos atalhos. A fila de rascunhos continua em destaque quando há alterações. Pendências editoriais e totais ficam em seções independentes.

- **Hierarquia** — mantenha uma ação principal verde por contexto. Na visão geral, Novo registro abre os quatro cadastros mais frequentes. Nos editores, o botão de confirmação adiciona o registro à fila.
- **Cores** — use o fundo branco, o texto verde escuro `#172F23`, a cor de ação `#195838` e o contorno de foco `#AD4B09`. No modo escuro, o fundo dos componentes passa a `#1A2B21`, com texto `#F0F7EF` e foco `#FFD191`. Os valores ficam em `admin/painel-editorial.css`.
- **Listas** — priorize o nome ou o título quando estiver nas colunas visíveis. Exiba datas simples no formato brasileiro e mantenha a gravação original. Filtrar e ordenar preserva a associação entre cada linha e seu registro.
- **Telas menores** — use uma coluna para os atalhos e duas para as opções de criação. Mantenha controles de busca e criação com altura mínima de 44 px. Confira o teclado, o menu inferior e os temas de aparência.
- **Marca** — o efeito de volume sobre a lupa se limita à entrada, depende da interação e usa o Three.js local. A imagem estática atende a dispositivos sem suporte e às preferências de movimento reduzido.
- **Verificação** — teste a busca por nome sem acento e por data, a limpeza de resultados vazios, a abertura dos cadastros e a validação de campos obrigatórios. Use dados fictícios em ambiente isolado.

### Visão geral e listas

Padrões de navegação adaptados de [shadcn/ui](https://ui.shadcn.com/blocks/dashboard), com implementação local em HTML, CSS e JavaScript. O painel não depende de um servidor MCP para funcionar.

- Os quatro indicadores abrem o resumo, a conferência de registros com pendências, a revisão da equipe e o planejamento. Pendências conta registros sinalizados, mesmo quando um registro tem vários alertas.
- Os totais de Conteúdos excluem exemplos. A visão geral inclui rascunhos locais quando há itens na fila.
- No computador, o botão ao lado de GPENSC recolhe e reabre a barra lateral. O menu móvel permanece independente.
- As listas com mais de 20 resultados oferecem 20, 50, 100 ou todos os registros. A ordenação e o filtro se aplicam à lista completa e voltam à primeira página. A paginação não altera os arquivos ou a exportação.

# Validação, compilação e publicação

[Voltar ao índice da documentação](README.md)

## Publicação, validação e GitHub Actions

O repositório possui um workflow principal: [Publicar site Quarto](../.github/workflows/publish.yml).

### Como o código cria uma página

O Quarto combina configuração, páginas `.qmd`, componentes em `partials/` e funções R. Essas funções leem os cadastros YAML. O resultado vai para `_site/` com estilos, scripts, painel e mídias públicas.

### O que acontece ao clicar em Publicar no painel?

```mermaid
flowchart TD
    draft["Rascunho no painel"] --> review["Revisão e envio"]
    edit["Edição direta no GitHub"] --> commit["Commit em main"]
    review --> commit
    commit --> check["Validação em Python e Node"]
    check --> choice{"Somente CSS ou JS estáticos?"}
    choice -->|Sim| fast["Atualizar os arquivos estáticos"]
    choice -->|Não| full["Compilar com Quarto e R"]
    full --> finish["Gerar notícias e sitemap"]
    fast --> media["Atualizar inventário de mídias"]
    finish --> media
    media --> pages["Publicar no GitHub Pages"]
    media --> branch["Sincronizar render-published"]
    branch --> render["Render, se conectado"]
```

Um commit em `main` dispara a publicação quando altera caminhos monitorados. A execução também pode ser iniciada manualmente. Pull requests executam a validação e a compilação para revisão. O deploy roda na execução de `main`.

Na compilação completa, `scripts/publicacao/finalizar-site.py` gera as páginas individuais e a paginação de notícias, preserva os links antigos por âncora e produz o sitemap. O GitHub Actions prepara o inventário de mídias depois dessa etapa.

O workflow [Sincronizar Instagram](../.github/workflows/instagram.yml) é independente e tem agendamento próprio. A configuração definitiva do Apify e do Umami está prevista no [plano de portabilidade](portabilidade.md).

### Configuração necessária no GitHub

No repositório atual, confirme:

- **Settings → Pages → Build and deployment → Source:** GitHub Actions.
- A branch principal utilizada pelo fluxo é `main`.
- Actions tem permissão para publicar no GitHub Pages.
- O ambiente `github-pages` está disponível.

### Sobre estilos e atualização

O Quarto recompila as páginas em toda publicação, portanto novas alterações em CSS, configurações e dados não devem depender de HTML armazenado em cache. Os arquivos relevantes ainda precisam constar em `on.push.paths` no workflow para disparar uma execução automática. O navegador pode manter CSS/JS em cache; após a publicação, recarregue a página caso veja uma versão antiga.

### Investigar uma falha

1. Abra [GitHub Actions](https://github.com/maiconcarlospng/Site-GPENSC-Teste/actions).
2. Escolha a execução correspondente ao último commit.
3. Confira o job **Validar painel e conteúdo** antes do job de compilação.
4. Abra o primeiro passo que falhou e leia a mensagem completa.
5. Corrija a causa, envie novo commit e confira a nova execução.

Um status verde de validação não significa, sozinho, que a publicação terminou: o job **Publicar no GitHub Pages** também precisa concluir com sucesso.

## Solução de problemas

| Problema | O que verificar |
|---|---|
| O site não atualiza após salvar | Execução mais recente do Actions, conclusão do deploy e cache do navegador (`Ctrl + F5`). |
| Actions falha na validação | Configuração em `admin/config.yml`, arquivos YAML, campos, caminhos e CSS. |
| Actions falha na compilação | Primeiro passo com erro no job **Compilar site (Quarto + R)**; confira logs do Quarto/R. |
| Login do painel não conclui | OAuth App, callback do Worker, domínio permitido e segredos de produção no Cloudflare. No acesso por código, confira também `ACCESS_CODE`, `SESSION_SECRET`, `GITHUB_TOKEN` e a URL do Worker. |
| Painel abre em branco | Console do navegador, carregamento de `app.js`/ `app.css`, cache e mensagens de rede. |
| Não é possível salvar | Conta GitHub autenticada, permissão de escrita no repositório, branch e resposta da API. |
| Galeria não salva ou não exibe imagens | Caminhos dos arquivos, upload, campos de recorte e estrutura de `data/galeria.yml`. |
| Importação de planilha falha | Cabeçalhos das colunas, campos obrigatórios, formatos e prévia de validação. |
| Próximo evento não aparece | Data no formato `AAAA-MM-DD`, data futura e publicação concluída. |
| Umami não mostra acessos | Rastreador publicado, Website ID, domínio da propriedade e visitas posteriores à instalação. |
| Estatísticas não aparecem no painel | Worker de analytics publicado, `apiUrl`, Secrets, `ALLOWED_ORIGIN` e API do Umami. |
| Uma página não aparece no menu | Navegação em `_quarto.yml` e controles de visibilidade nas configurações. |
| `git push` é rejeitado | Outra alteração pode ter sido gravada pelo painel; faça `git pull --rebase` e resolva conflitos. |

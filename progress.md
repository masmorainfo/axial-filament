# Diário de Bordo e Progresso

**Data: 05/06/2026**
- [x] Resolvido o problema de geração de imagem repetida na API HuggingFace desabilitando o `use_cache` e injetando *seed* randômico no corpo da requisição.
- [x] Adicionado sistema de contingência/fallback para a API Unsplash. Quando o limite gratuito estoura, o sistema passa a gerar imagens via IA automaticamente.
- [x] **Correção Arquitetural Crítica:** O botão "Exportar (WebM)" estava enfileirando requisições em paralelo (`forEach` assíncrono), disparando vários Chromium e Webpack simultâneos, travando a máquina por esgotamento de memória/CPU. Substituído por `for...of` sequencial (Fila única de renderização) na camada web.
- [x] **Redirecionamento UX:** Botão "Sincronizar Teleprompter" alterado para abrir a página do Orquestrador automaticamente.
- [x] **Chroma Key Fallback:** Adicionado parâmetro `?chroma=true` na URL `/live` para gerar fundo verde, burlando o bloqueio de origens "Link" do TikTok Live Studio através do método de "Captura de Janela".
- [ ] Fase Final do VLAEG: Validar a Captura de Janela no Live Studio e mover arquitetura isolada de execução para nuvem / configurar webhooks.

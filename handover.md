# Documento de Transição de Contexto (Handover)

Este documento resume o estado atual do projeto **Axial Filament** (Sistema Inteligente de Direção Visual para Vídeos/Lives) para facilitar a retomada do desenvolvimento em uma nova sessão.

## 🎯 Objetivo Principal do Projeto
Criar um sistema que analisa roteiros, sugere inserções de overlays baseados em gatilhos emocionais na linha do tempo, e permite ao usuário disparar e controlar esses assets em tempo real via WebSockets.

## 🏛️ Arquitetura e Invariantes
- **Camada 1 (Arquitetura):** LLM fatia o texto e infere emoções sem alucinar timestamps.
- **Camada 2 (Navegação):** Motor da aplicação (Front-end Web + Backend) orquestra chamadas LLM, salva presets e envia ordens.
- **Camada 3 (Ferramentas):** OBS Studio atua como "Engine Visual". O Orquestrador se conecta localmente via WebSocket para disparar Browser Sources. A imagem final vai via Câmera Virtual.
- **Regras:** IA sugere, humano decide. Controle de densidade visual. Não-competição de tela. Presets reutilizáveis.

## ✅ O que já foi implementado e está funcionando
- **Teleprompter Inteligente O.A.C.:** Avanço guiado por voz (Web Speech API).
- **Algoritmo de Distância de Levenshtein:** Plenamente operacional no Orquestrador (`web/src/app/orquestrador/page.tsx`), garantindo avanço suave em palavras homófonas.
- **Integração de Imagens:** API HuggingFace corrigida (uso de seeds, `use_cache` desabilitado) e fallback para Unsplash quando o limite estoura.
- **Fila de Renderização:** Substituição de `forEach` assíncrono por `for...of` sequencial na exportação WebM para evitar sobrecarga de memória/CPU.
- **UX Improvements:** Botão "Sincronizar Teleprompter" redireciona para o Orquestrador.
- **Chroma Key Fallback:** Parâmetro `?chroma=true` na rota `/live` para burlar bloqueios do TikTok Live Studio via Captura de Janela.
- **Presets Avançados e DNA do Criador:** Controles individuais na timeline para Intensidade, Densidade, Fonte e Cor. Ao salvar um Preset, a aplicação persiste as preferências completas na API/Prisma. Configuração do estilo global padrão persistido na rota `/api/dna`.
- **Identidade Visual Liquid Glass (iOS 26 Style):** Todos os overlays do `render-engine` (`CinematicText`, `ImagePop`, `BRoll`, `FX`, `Particle`, `Vignette`, `WarmGlow`) foram completamente reescritos para usar a estética de vidro translúcido (`backdrop-filter: blur`), substituindo a estética antiga.

## 🚀 Próximos Passos (Onde continuar na próxima conversa)
- **Testes Práticos da Nova Estética:** Rodar a timeline com a nova estética de vidro dinâmico dentro do OBS Studio para verificar performance e visual.
- **Fase Final do VLAEG:** Validar a Captura de Janela no Live Studio.
- **Nuvem e Webhooks:** Planejar e mover a arquitetura isolada de execução para nuvem / configurar webhooks (se aplicável ao plano atual).

## 📦 Como usar este arquivo na nova conversa
Ao iniciar um novo chat com o assistente, envie o seguinte prompt inicial junto com o conteúdo (ou a referência) deste arquivo:

> "Olá! Estamos migrando nossa sessão de desenvolvimento para este novo chat. Por favor, leia o arquivo `handover.md` na raiz do projeto para pegar todo o contexto atual do projeto Axial Filament e nos prepare para continuarmos o trabalho a partir dos Próximos Passos listados."

# Descobertas e Restrições Técnicas (Findings)

1. **APIs de Imagem:** A `HuggingFace API Inference` impõe forte sistema de cache que ignora o header `x-use-cache: 0` quando o payload de entrada é idêntico. Foi descoberto que a única forma de forçar recálculo é anexar string aleatória (*seed text*) no prompt.
2. **APIs Unsplash:** Possui teto estrito na versão gratuita que estoura rapidamente e devolve falhas secas se não houver um `try/catch` envolvendo fallback arquitetural.
3. **Limitação de Renderização Local (Camada 3):** Motores baseados em React (Remotion) usando Headless Chromium consomem extrema CPU e RAM. Descoberta: O roteamento web NUNCA pode enviar arrays em lote paralelo para a API de renderização local. A fila de exportação deve ser **rigorosamente sequencial (For...of loop com await)** na Camada 2 (Navegação) antes de atingir a Camada 3 (Ferramentas).
4. **Problemas de Rede Locais:** Foi detectado que DNS de operadoras na rede IPv6 bloqueiam acessos nativos a HuggingFace. A requisição por API Node.js morre com `ECONNRESET` e `ENOTFOUND`. Solução externa ao software é necessária (VPN, Cloudflare DNS, etc).

const fs = require('fs');

const scriptText = `
Imagine você acordando amanhã e abrindo a janela do seu bangalô, de frente para o mar cristalino nas Maldivas.
A brisa quente, o sol perfeito, o azul infinito no horizonte.
Isso não é um cenário de filme ou um sonho distante.
É o exato estilo de vida que os nossos clientes da mentoria premium estão vivendo hoje.
`;

async function run() {
  console.log("Enviando script descritivo para a IA forçar um B-Roll (image_pop)...");
  try {
    const res = await fetch("http://localhost:3000/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ script_text: scriptText })
    });
    
    if (!res.ok) {
      console.error("Erro na API:", await res.text());
      return;
    }
    
    const data = await res.json();
    console.log("Timeline gerada com sucesso!");
    
    let imageCount = 0;
    // Pós-processamento: Sempre que a IA pedir 'image_pop', vamos injetar uma URL real de teste
    data.timeline.forEach(chunk => {
      if (chunk.suggested_overlay_type === 'image_pop') {
        imageCount++;
        // Injetando uma URL de uma foto linda das Maldivas no Unsplash
        chunk.customImageUrl = 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&q=80';
      }
    });
    
    console.log(`- Overlays do tipo 'image_pop' encontrados: ${imageCount}`);
    
    // Sobrescrever o JSON do teleprompter para uso direto no Orquestrador
    fs.writeFileSync('./public/exports/teleprompter.json', JSON.stringify(data, null, 2));
    console.log("✅ Salvo em public/exports/teleprompter.json com a imagem acoplada!");
    
  } catch (error) {
    console.error("Falha ao comunicar com o servidor:", error);
  }
}

run();

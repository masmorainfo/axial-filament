const fs = require('fs');

const scriptText = `
Você está prestes a descobrir algo que pouquíssimos têm acesso.
Ao longo dos anos, eu venho observando o mercado. E vi muita mediocridade.
Preste muita atenção agora.
Mas hoje, nós vamos quebrar esse padrão completamente.
Apresento a vocês a verdadeira essência do poder e do design exclusivo.
Uma obra prima intocável, desenvolvida meticulosamente apenas para a alta elite.
Isso não é apenas um simples produto no mercado.
Isso é o ápice do Luxo Máximo e da supremacia. Uma vitória absoluta para quem adquire.
`;

async function run() {
  console.log("Enviando script provocativo para a IA (Diretor de Fotografia)...");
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
    console.log("Timeline gerada com sucesso! (" + data.timeline.length + " blocos)");
    
    // Verificando se ele escolheu o 'victory' ou 'alert'
    const victoryBlocks = data.timeline.filter(t => t.suggested_overlay_type === 'victory');
    const alertBlocks = data.timeline.filter(t => t.suggested_overlay_type === 'alert');
    
    console.log(`- Overlays do tipo 'victory' encontrados: ${victoryBlocks.length}`);
    console.log(`- Overlays do tipo 'alert' encontrados: ${alertBlocks.length}`);
    
    // Sobrescrever o JSON do teleprompter para uso direto no Orquestrador
    fs.writeFileSync('./public/exports/teleprompter.json', JSON.stringify(data, null, 2));
    console.log("✅ Salvo em public/exports/teleprompter.json! O Orquestrador já pode ser carregado.");
    
  } catch (error) {
    console.error("Falha ao comunicar com o servidor:", error);
  }
}

run();

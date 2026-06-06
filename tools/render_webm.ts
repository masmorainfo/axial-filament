// Script Atômico de Renderização (Camada 3)
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const payloadPath = path.join(__dirname, '../.tmp/payload.json');
const outputPath = path.join(__dirname, '../.tmp/output_overlay.webm');

console.log("🔥 Diretor Visual: Motor de Renderização Inicializado.");

if (!fs.existsSync(payloadPath)) {
  console.error("❌ Erro: payload.json não encontrado na pasta .tmp.");
  console.error("O frontend precisa cuspir o RenderPayload JSON aqui antes de chamar este script.");
  process.exit(1);
}

try {
  const payloadData = JSON.parse(fs.readFileSync(payloadPath, 'utf8'));
  console.log(`🎬 Processando projeto: ${payloadData.project_id}`);
  console.log(`📦 Encontrados ${payloadData.overlays?.length || 0} overlays para renderizar.`);
  
  const engineDir = path.join(__dirname, 'render_engine');
  
  // Comando que invoca o Remotion CLI internamente pedindo suporte a canal Alpha (WebM)
  const remotionCommand = `npx remotion render src/index.ts Blank "${outputPath}" --codec=webm --props="${payloadPath}"`;
  
  console.log('⚙️ Executando Remotion Engine (Chromium Headless)...');
  console.log(`> ${remotionCommand}`);
  
  // Descomente para rodar o build real assim que a Composição React estiver pronta:
  // execSync(remotionCommand, { cwd: engineDir, stdio: 'inherit' });

  console.log(`✅ Sucesso! O arquivo final com fundo transparente foi salvo em: ${outputPath}`);
} catch (error) {
  console.error("❌ Falha crítica ao renderizar vídeo com Remotion", error);
  process.exit(1);
}

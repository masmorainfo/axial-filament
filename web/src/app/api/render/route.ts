import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const execAsync = promisify(exec);

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    
    const engineDir = path.resolve(process.cwd(), '../tools/render-engine');
    const tempFileName = `payload-${crypto.randomUUID()}.json`;
    const payloadPath = path.join(engineDir, tempFileName);
    const renderScriptPath = path.join(engineDir, 'render.mjs');

    // 1. Salva o arquivo temporário
    fs.writeFileSync(payloadPath, JSON.stringify(payload, null, 2), 'utf8');

    // 2. Chama o processo isolado do Node para renderizar (Camada 3 isolada)
    const { stdout, stderr } = await execAsync(`node ${renderScriptPath} ${payloadPath}`, {
      cwd: engineDir
    });

    // Remove o arquivo temporário após renderizar
    if (fs.existsSync(payloadPath)) {
      fs.unlinkSync(payloadPath);
    }

    console.log(stdout);
    
    let exportedFileName = null;
    const match = stdout.match(/__VIDEO_EXPORTED__:(.+)/);
    if (match && match[1]) {
      exportedFileName = match[1].trim();
    }
    
    if (!exportedFileName) {
      console.error("Render Output:", stdout);
      if (stderr) console.error("Render Stderr:", stderr);
      return NextResponse.json({ error: 'Erro durante a renderização no motor' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Vídeo renderizado com sucesso',
      videoUrl: exportedFileName ? `/exports/${exportedFileName}` : null
    });

  } catch (error: any) {
    console.error('Failed to start render engine:', error);
    return NextResponse.json({ error: error.message || 'Erro catastrófico no render' }, { status: 500 });
  }
}

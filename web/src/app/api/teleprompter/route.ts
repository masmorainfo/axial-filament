import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const exportDir = path.resolve(process.cwd(), 'public/exports');
const teleprompterPath = path.join(exportDir, 'teleprompter.json');

export async function POST(request: Request) {
  try {
    const { timeline } = await request.json();
    
    if (!timeline || !Array.isArray(timeline)) {
      return NextResponse.json({ error: 'Timeline inválida' }, { status: 400 });
    }

    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    // Salva o roteiro completo no arquivo para o orquestrador ler
    fs.writeFileSync(teleprompterPath, JSON.stringify({ version: "1.0", timeline }, null, 2), 'utf8');

    return NextResponse.json({ success: true, message: 'Teleprompter sincronizado com sucesso' });
  } catch (error: any) {
    console.error('Erro ao salvar teleprompter:', error);
    return NextResponse.json({ error: 'Erro ao sincronizar' }, { status: 500 });
  }
}

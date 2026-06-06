import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Arquivo temporário para servir como ponte de comunicação entre o Orquestrador e a Tela de Live
const triggerFilePath = path.resolve(process.cwd(), '.tmp', 'trigger.json');

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    if (!fs.existsSync(path.dirname(triggerFilePath))) {
      fs.mkdirSync(path.dirname(triggerFilePath), { recursive: true });
    }
    
    // Salva o comando de disparo no arquivo
    fs.writeFileSync(triggerFilePath, JSON.stringify(body), 'utf8');
    
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Payload invalido' }, { status: 400 });
  }
}

export async function GET() {
  try {
    if (fs.existsSync(triggerFilePath)) {
      const data = fs.readFileSync(triggerFilePath, 'utf8');
      
      // DELETA o arquivo logo após ler, para garantir que o vídeo toque APENAS UMA VEZ
      fs.unlinkSync(triggerFilePath); 
      
      return NextResponse.json({ trigger: JSON.parse(data) });
    }
  } catch (err) {
    console.error(err);
  }
  
  return NextResponse.json({ trigger: null });
}

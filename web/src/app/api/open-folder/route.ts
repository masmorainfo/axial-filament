import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import path from 'path';

export async function POST(request: Request) {
  try {
    const exportDir = path.resolve(process.cwd(), 'public', 'exports');
    
    // Abre a pasta no Windows Explorer
    exec(`explorer "${exportDir}"`);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

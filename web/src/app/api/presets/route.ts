import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const presets = await prisma.preset.findMany();
    return NextResponse.json(presets);
  } catch (error) {
    console.error('Failed to fetch presets:', error);
    return NextResponse.json({ error: 'Failed to load presets' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { emotionTag, overlayType, intensity } = data;

    if (!emotionTag || !overlayType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Procura se já existe um preset para esta emoção. 
    // Se existir, atualiza. Se não, cria um novo (Upsert manual ou delete/create para simplificar).
    const existing = await prisma.preset.findFirst({
      where: { emotionTag }
    });

    if (existing) {
      const updated = await prisma.preset.update({
        where: { id: existing.id },
        data: {
          overlayType,
          intensity: intensity || 5
        }
      });
      return NextResponse.json(updated);
    } else {
      const created = await prisma.preset.create({
        data: {
          emotionTag,
          overlayType,
          intensity: intensity || 5
        }
      });
      return NextResponse.json(created);
    }

  } catch (error) {
    console.error('Failed to save preset:', error);
    return NextResponse.json({ error: 'Failed to save preset' }, { status: 500 });
  }
}

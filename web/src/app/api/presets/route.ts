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
    const { 
      emotionTag, 
      overlayType, 
      intensity,
      content,
      fontFamily,
      colorPalette,
      motionPreset,
      densityWeight
    } = data;

    if (!emotionTag || !overlayType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const payload = {
      overlayType,
      intensity: intensity || 5,
      content: content || null,
      fontFamily: fontFamily || null,
      colorPalette: colorPalette || null,
      motionPreset: motionPreset || null,
      densityWeight: densityWeight || 5
    };

    const existing = await prisma.preset.findFirst({
      where: { emotionTag }
    });

    if (existing) {
      const updated = await prisma.preset.update({
        where: { id: existing.id },
        data: payload
      });
      return NextResponse.json(updated);
    } else {
      const created = await prisma.preset.create({
        data: {
          emotionTag,
          ...payload
        }
      });
      return NextResponse.json(created);
    }

  } catch (error) {
    console.error('Failed to save preset:', error);
    return NextResponse.json({ error: 'Failed to save preset' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const emotionTag = searchParams.get('emotionTag');

    if (!emotionTag) {
      return NextResponse.json({ error: 'Missing emotionTag parameter' }, { status: 400 });
    }

    const existing = await prisma.preset.findFirst({
      where: { emotionTag }
    });

    if (existing) {
      await prisma.preset.delete({
        where: { id: existing.id }
      });
      return NextResponse.json({ success: true, message: 'Preset deleted' });
    } else {
      return NextResponse.json({ error: 'Preset not found' }, { status: 404 });
    }

  } catch (error) {
    console.error('Failed to delete preset:', error);
    return NextResponse.json({ error: 'Failed to delete preset' }, { status: 500 });
  }
}

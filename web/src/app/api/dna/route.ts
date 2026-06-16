import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const dnaList = await prisma.creatorDNA.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(dnaList);
  } catch (error) {
    console.error('Failed to fetch CreatorDNA:', error);
    return NextResponse.json({ error: 'Failed to load DNA configurations' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { name, description, stylePreferences } = data;

    if (!name) {
      return NextResponse.json({ error: 'Missing required field: name' }, { status: 400 });
    }

    const payload = {
      description: description || null,
      stylePreferences: stylePreferences ? JSON.stringify(stylePreferences) : null
    };

    const existing = await prisma.creatorDNA.findUnique({
      where: { name }
    });

    if (existing) {
      const updated = await prisma.creatorDNA.update({
        where: { id: existing.id },
        data: payload
      });
      return NextResponse.json(updated);
    } else {
      const created = await prisma.creatorDNA.create({
        data: {
          name,
          ...payload
        }
      });
      return NextResponse.json(created);
    }

  } catch (error) {
    console.error('Failed to save CreatorDNA:', error);
    return NextResponse.json({ error: 'Failed to save DNA configuration' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing id parameter' }, { status: 400 });
    }

    await prisma.creatorDNA.delete({
      where: { id }
    });
    return NextResponse.json({ success: true, message: 'DNA configuration deleted' });

  } catch (error) {
    console.error('Failed to delete CreatorDNA:', error);
    return NextResponse.json({ error: 'Failed to delete DNA configuration' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { webhookUrl, emotion, videoUrl } = body;

    if (!webhookUrl) {
      return NextResponse.json({ error: 'webhookUrl é obrigatório para integração com TikFinity' }, { status: 400 });
    }

    // Como o TikFinity pode ter diferentes formatos de webhook, 
    // faremos um POST repassando os dados. Se for apenas um GET 
    // simples local (ex: http://localhost:21345/action), podemos adaptar aqui no futuro.
    // Para maior compatibilidade com webhooks comuns:
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: "play_overlay",
        emotion: emotion,
        video: videoUrl
      })
    });

    if (!response.ok) {
      throw new Error(`Erro do TikFinity HTTP: ${response.status}`);
    }

    return NextResponse.json({ success: true, message: "Enviado para o TikFinity" });
  } catch (err: any) {
    console.error("Erro no Proxy TikFinity:", err);
    return NextResponse.json({ error: 'Falha ao se comunicar com o TikFinity', details: err.message }, { status: 500 });
  }
}

const { io } = require('socket.io-client');

const socket = io('http://localhost:4000');

console.log('Conectando ao WebSocket local...');

socket.on('connect', () => {
  console.log('Conectado! Disparando sequência de teste...');
  
  const events = [
    {
      type: 'cinematic_text',
      emotion: 'narrative',
      text: 'O INÍCIO DE TUDO',
      delay: 1000
    },
    {
      type: 'alert',
      emotion: 'attention',
      text: 'x3 PONTOS ATIVOS',
      delay: 6000
    },
    {
      type: 'image_pop',
      emotion: 'showcase',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop', // Imagem de exemplo
      delay: 11000
    },
    {
      type: 'glitch',
      emotion: 'tension',
      text: 'SISTEMA COMPROMETIDO',
      delay: 16000
    },
    {
      type: 'victory',
      emotion: 'hype',
      text: 'LUXO MÁXIMO',
      delay: 21000
    }
  ];

  events.forEach((ev) => {
    setTimeout(() => {
      console.log(`Disparando: [${ev.type}] - "${ev.text || 'B-Roll'}"`);
      socket.emit('trigger_overlay', ev);
    }, ev.delay);
  });

  // Fecha o script depois do último evento
  setTimeout(() => {
    console.log('Fim da sequência de testes.');
    process.exit(0);
  }, 26000);
});

socket.on('connect_error', (err) => {
  console.error('Erro de conexão:', err.message);
});

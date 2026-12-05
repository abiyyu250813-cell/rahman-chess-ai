import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', function connection(ws) {
  console.log('Chess.com Terhubung!');
  
  ws.on('message', function message(data) {
    // Teruskan pesan FEN dari Chess.com ke Web Rahman
    wss.clients.forEach(function each(client) {
      if (client !== ws && client.readyState === 1) {
        client.send(data.toString());
      }
    });
  });
});
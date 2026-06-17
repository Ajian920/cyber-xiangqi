/**
 * CYBER XIANGQI - 局域网联机服务器
 * 运行: node server.js [端口号]
 * 默认端口: 8765
 */
const WebSocket = require('ws');
const os = require('os');

const PORT = parseInt(process.argv[2]) || 8765;

const wss = new WebSocket.Server({ port: PORT }, () => {
    console.log('');
    console.log('  ==========================================');
    console.log('   赛博棋局 CYBER XIANGQI SERVER');
    console.log('  ==========================================');
    console.log('   服务器已启动  端口: ' + PORT);

    const interfaces = os.networkInterfaces();
    for (const name in interfaces) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                console.log('   局域网地址: ws://' + iface.address + ':' + PORT);
            }
        }
    }
    console.log('   等待玩家连接中...');
    console.log('  ==========================================');
    console.log('');
});

let rooms = new Map();
let waitingPlayer = null;

function getOpponent(ws) {
    if (!ws.room || !rooms.has(ws.room)) return null;
    const room = rooms.get(ws.room);
    if (room.host === ws) return room.guest;
    if (room.guest === ws) return room.host;
    return null;
}

wss.on('connection', (ws, req) => {
    const clientIp = req.socket.remoteAddress;
    console.log('[连接] 新玩家: ' + clientIp);
    ws.isAlive = true;
    ws.room = null;

    ws.on('pong', () => { ws.isAlive = true; });

    ws.on('message', (data) => {
        let msg;
        try { msg = JSON.parse(data); } catch(e) { return; }

        switch (msg.type) {
            case 'ping':
                ws.send(JSON.stringify({ type: 'pong' }));
                break;
            case 'host': {
                const roomId = Date.now().toString(36);
                ws.room = roomId;
                ws.side = 'red';
                rooms.set(roomId, { host: ws, guest: null });
                waitingPlayer = ws;
                console.log('[房间] 创建房间: ' + roomId);
                break;
            }
            case 'join': {
                if (waitingPlayer && waitingPlayer !== ws && waitingPlayer.readyState === WebSocket.OPEN) {
                    ws.room = waitingPlayer.room;
                    ws.side = 'black';
                    const room = rooms.get(ws.room);
                    if (room) {
                        room.guest = ws;
                        waitingPlayer.send(JSON.stringify({ type: 'game_start', side: 'red' }));
                        ws.send(JSON.stringify({ type: 'game_start', side: 'black' }));
                        console.log('[对局] 房间 ' + ws.room + ' 游戏开始!');
                        waitingPlayer = null;
                    }
                }
                break;
            }
            case 'move': {
                const opponent = getOpponent(ws);
                if (opponent && opponent.readyState === WebSocket.OPEN) {
                    opponent.send(JSON.stringify({ type: 'move', from: msg.from, to: msg.to }));
                    console.log('[走棋] ' + ws.side + ': ' + msg.from + ' -> ' + msg.to);
                }
                break;
            }
            case 'undo_request':
            case 'undo_accept':
            case 'undo_reject':
            case 'restart':
            case 'chat': {
                const opp = getOpponent(ws);
                if (opp && opp.readyState === WebSocket.OPEN) {
                    opp.send(JSON.stringify(msg));
                }
                break;
            }
        }
    });

    ws.on('close', () => {
        console.log('[断开] 玩家断开: ' + clientIp);
        const opponent = getOpponent(ws);
        if (opponent && opponent.readyState === WebSocket.OPEN) {
            opponent.send(JSON.stringify({ type: 'opponent_disconnected' }));
            opponent.room = null;
        }
        if (ws.room && rooms.has(ws.room)) rooms.delete(ws.room);
        if (waitingPlayer === ws) waitingPlayer = null;
    });

    ws.on('error', (err) => { console.error('[错误]', err.message); });
});

setInterval(() => {
    wss.clients.forEach(ws => {
        if (!ws.isAlive) return ws.terminate();
        ws.isAlive = false;
        ws.ping();
    });
}, 10000);

setInterval(() => {
    for (const [id, room] of rooms) {
        const hostOk = room.host && room.host.readyState === WebSocket.OPEN;
        const guestOk = room.guest && room.guest.readyState === WebSocket.OPEN;
        if (!hostOk && !guestOk) rooms.delete(id);
    }
}, 30000);

console.log('赛博棋局联机服务器启动中...');
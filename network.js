/**
 * CYBER XIANGQI - 局域网联机
 */
class CyberNetwork{
    constructor(){this.ws=null;this.isHost=false;this.connected=false;this.onMessage=null;this.onConnect=null;this.onDisconnect=null;this.onError=null;this.pingInterval=null;this.lastPing=0;this.latency=0}
    async hostGame(port){this.isHost=true;var wsUrl='ws://'+(window.location.hostname||'localhost')+':'+(port||8765);this.connect(wsUrl);return wsUrl}
    connect(url){var self=this;return new Promise(function(resolve,reject){try{self.ws=new WebSocket(url);self.ws.onopen=function(){self.connected=true;self.startPing();if(self.onConnect)self.onConnect();resolve()};self.ws.onmessage=function(event){try{var data=JSON.parse(event.data);if(data.type==='pong'){self.latency=Date.now()-self.lastPing;return}if(self.onMessage)self.onMessage(data)}catch(e){}};self.ws.onclose=function(){self.connected=false;self.stopPing();if(self.onDisconnect)self.onDisconnect()};self.ws.onerror=function(e){self.connected=false;if(self.onError)self.onError(e);reject(new Error('连接失败'))}}catch(e){reject(e)}})}
    startPing(){var self=this;this.pingInterval=setInterval(function(){if(self.connected&&self.ws){self.lastPing=Date.now();self.send({type:'ping'})}},2000)}
    stopPing(){if(this.pingInterval){clearInterval(this.pingInterval);this.pingInterval=null}}
    send(data){if(this.connected&&this.ws&&this.ws.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify(data))}
    sendMove(from,to){this.send({type:'move',from:from,to:to})}
    sendUndoRequest(){this.send({type:'undo_request'})}
    sendUndoAccept(){this.send({type:'undo_accept'})}
    sendUndoReject(){this.send({type:'undo_reject'})}
    sendRestart(){this.send({type:'restart'})}
    disconnect(){this.stopPing();if(this.ws){this.ws.close();this.ws=null}this.connected=false}
    getLatency(){return this.latency}}
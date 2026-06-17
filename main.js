/**
 * CYBER XIANGQI - 主控制器
 */
var engine=null,ai=null,renderer=null,audio=null,network=null;
var gameMode=null,aiDifficulty=2,playerSide='red',onlineSide=null;
var selectedIdx=-1,validMovesForSelected=[],aiThinking=false,isAnimating=false;

document.addEventListener('DOMContentLoaded',function(){
    audio=new CyberAudio();network=new CyberNetwork();
    document.querySelectorAll('.cyber-btn,.action-btn,.diff-btn').forEach(function(btn){
        btn.addEventListener('click',function(){audio.init();audio.playSelect()})
    })
});

function startGame(mode){
    gameMode=mode;audio.init();
    document.getElementById('difficulty-panel').style.display='none';
    document.getElementById('join-panel').style.display='none';
    document.getElementById('host-panel').style.display='none';
    if(mode==='ai')document.getElementById('difficulty-panel').style.display='flex';
    else if(mode==='host'){document.getElementById('host-panel').style.display='flex';startHosting()}
    else if(mode==='join'){document.getElementById('join-panel').style.display='flex';document.getElementById('room-input').focus()}
}
function setDifficulty(depth,btn){
    aiDifficulty=depth;
    document.querySelectorAll('.diff-btn').forEach(function(b){b.classList.remove('active')});
    btn.classList.add('active');launchGame()
}
function joinRoom(){var url=document.getElementById('room-input').value.trim();if(!url)return;startJoining(url)}

function startHosting(){
    var port=8765;network.isHost=true;
    network.onConnect=function(){document.getElementById('room-url').textContent='对手已连接！';audio.playConnect();setTimeout(launchGame,500)};
    network.onMessage=handleOnlineMessage;
    network.onDisconnect=function(){showMessage('对手已断开连接');audio.playError()};
    var hostname=window.location.hostname||'localhost';
    document.getElementById('room-url').textContent='ws://'+hostname+':'+port;
    document.querySelector('.room-info').textContent='启动服务器中...请运行 server/server.js';
    try{network.connect('ws://'+hostname+':'+port).then(function(){
        document.querySelector('.room-info').textContent='等待对手连接...';
        network.send({type:'host'})
    }).catch(function(){
        document.querySelector('.room-info').textContent='请先启动服务器：node server/server.js';
        document.getElementById('room-url').textContent='在终端运行: cd server && node server.js'
    })}catch(e){document.querySelector('.room-info').textContent='请先启动服务器'}
}
function startJoining(url){
    network.isHost=false;
    network.onConnect=function(){audio.playConnect();launchGame()};
    network.onMessage=handleOnlineMessage;
    network.onDisconnect=function(){showMessage('连接已断开');audio.playError()};
    network.connect(url).catch(function(err){alert('连接失败: '+err.message)})
}

function launchGame(){
    engine=new ChessEngine();selectedIdx=-1;validMovesForSelected=[];aiThinking=false;isAnimating=false;
    document.getElementById('splash-screen').style.display='none';
    document.getElementById('game-screen').style.display='flex';
    document.getElementById('result-modal').style.display='none';
    var bCanvas=document.getElementById('board-canvas'),fCanvas=document.getElementById('fx-canvas');
    renderer=new CyberRenderer(bCanvas,fCanvas);
    var doResize=function(){renderer.resize();if(engine)renderer.render(engine)};
    window.addEventListener('resize',doResize);doResize();
    bCanvas.addEventListener('click',onBoardClick);
    bCanvas.addEventListener('touchstart',onBoardTouch,{passive:false});
    if(gameMode==='ai'){
        document.getElementById('online-panel').style.display='none';
        document.getElementById('black-name').textContent='AI \u00b7 暗影';
        document.getElementById('red-name').textContent='玩家 \u00b7 明光';
        document.getElementById('btn-undo').style.display='flex';
        ai=new CyberAI(aiDifficulty)
    }else if(gameMode==='host'){
        document.getElementById('online-panel').style.display='block';onlineSide='red';
        document.getElementById('black-name').textContent='对手 \u00b7 远端';
        document.getElementById('red-name').textContent='你 \u00b7 红方';
        document.getElementById('btn-undo').style.display='none'
    }else if(gameMode==='join'){
        document.getElementById('online-panel').style.display='block';onlineSide='black';
        document.getElementById('black-name').textContent='你 \u00b7 黑方';
        document.getElementById('red-name').textContent='对手 \u00b7 远端';
        document.getElementById('btn-undo').style.display='none'
    }
    renderer.flipped=(onlineSide==='black');updateUI();audio.playMove()
}

function onBoardTouch(e){e.preventDefault();var t=e.touches[0];var rect=e.target.getBoundingClientRect();handleBoardInput(t.clientX-rect.left,t.clientY-rect.top)}
function onBoardClick(e){var rect=e.target.getBoundingClientRect();handleBoardInput(e.clientX-rect.left,e.clientY-rect.top)}
function handleBoardInput(x,y){
    if(engine.gameOver||isAnimating)return;
    if(gameMode==='ai'&&engine.turn!==playerSide)return;
    if(gameMode==='host'&&engine.turn!=='red')return;
    if(gameMode==='join'&&engine.turn!=='black')return;
    var pos=renderer.canvasToBoard(x,y);if(!pos)return;
    var idx=pos.row*9+pos.col,piece=engine.board[idx];
    if(selectedIdx>=0){
        var valid=null;for(var i=0;i<validMovesForSelected.length;i++){if(validMovesForSelected[i].row===pos.row&&validMovesForSelected[i].col===pos.col){valid=validMovesForSelected[i];break}}
        if(valid){executeMove(selectedIdx,idx);return}
        if(piece!==0&&isSameColor(piece,engine.board[selectedIdx])){selectPiece(idx);return}
        deselectPiece();return
    }
    if(piece!==0){var isP=(engine.turn==='red'&&isRed(piece))||(engine.turn==='black'&&isBlack(piece));if(isP)selectPiece(idx)}
}
function selectPiece(idx){
    selectedIdx=idx;var piece=engine.board[idx];var r=Math.floor(idx/9),c=idx%9;
    var side=isRed(piece)?'red':'black';var allMoves=engine.generateMoves(side);
    validMovesForSelected=[];for(var i=0;i<allMoves.length;i++){if(allMoves[i].from===idx)validMovesForSelected.push({row:allMoves[i].toR,col:allMoves[i].toC,isCapture:engine.board[allMoves[i].to]!==0})}
    renderer.selectedPiece=idx;renderer.validMoves=validMovesForSelected;
    renderer.addSelectEffect(r,c);renderer.render(engine);audio.playSelect()
}
function deselectPiece(){selectedIdx=-1;validMovesForSelected=[];renderer.selectedPiece=-1;renderer.validMoves=[];renderer.render(engine)}

function executeMove(from,to){
    var captured=engine.board[to];var isCap=captured!==0;
    deselectPiece();isAnimating=true;
    var moveData={from:from,to:to};
    if(isCap){var toR=Math.floor(to/9);renderer.addExplosion(toR,to%9,isRed(captured));audio.playCapture()}else audio.playMove();
    var prevTurn=engine.turn;engine.makeMove(from,to);
    renderer.lastMove={from:from,to:to};
    renderer.animateMove(engine,from,to,function(){
        isAnimating=false;updateCapturedDisplay();
        if(!engine.gameOver&&engine.isInCheck(engine.turn)){audio.playCheck();showMessage('\u5c06\u519b\uff01');setTimeout(function(){showMessage('')},2000)}
        addMoveLog(moveData,prevTurn);updateUI();
        if(engine.gameOver){handleGameOver();return}
        if(gameMode==='host'||gameMode==='join')network.sendMove(from,to);
        if(gameMode==='ai'&&engine.turn==='black'&&!engine.gameOver)triggerAIMove()
    })
}

function triggerAIMove(){
    aiThinking=true;showMessage('AI \u601d\u8003\u4e2d...');
    setTimeout(function(){
        var bestMove=ai.findBestMove(engine);if(!bestMove){aiThinking=false;return}
        var captured=engine.board[bestMove.to];var toR=Math.floor(bestMove.to/9);
        if(captured!==0){renderer.addExplosion(toR,bestMove.to%9,isRed(captured));audio.playCapture()}else audio.playMove();
        var prevTurn=engine.turn;engine.makeMove(bestMove.from,bestMove.to);
        renderer.lastMove={from:bestMove.from,to:bestMove.to};
        isAnimating=true;
        renderer.animateMove(engine,bestMove.from,bestMove.to,function(){
            isAnimating=false;aiThinking=false;updateCapturedDisplay();
            addMoveLog(bestMove,prevTurn);
            if(!engine.gameOver&&engine.isInCheck(engine.turn)){audio.playCheck();showMessage('\u5c06\u519b\uff01');setTimeout(function(){showMessage('')},2000)}
            updateUI();if(engine.gameOver)handleGameOver()
        })
    },100+Math.random()*200)
}

function handleOnlineMessage(data){
    if(data.type==='move'){
        var captured=engine.board[data.to];var toR=Math.floor(data.to/9);
        if(captured!==0){renderer.addExplosion(toR,data.to%9,isRed(captured));audio.playCapture()}else audio.playMove();
        var prevTurn=engine.turn;engine.makeMove(data.from,data.to);
        renderer.lastMove={from:data.from,to:data.to};isAnimating=true;
        renderer.animateMove(engine,data.from,data.to,function(){
            isAnimating=false;updateCapturedDisplay();addMoveLog(data,prevTurn);
            if(!engine.gameOver&&engine.isInCheck(engine.turn)){audio.playCheck();showMessage('\u5c06\u519b\uff01');setTimeout(function(){showMessage('')},2000)}
            updateUI();if(engine.gameOver)handleGameOver()
        })
    }else if(data.type==='undo_request'){if(confirm('\u5bf9\u624b\u8bf7\u6c42\u6094\u68cb\uff0c\u662f\u5426\u540c\u610f\uff1f')){network.sendUndoAccept();performUndo()}else network.sendUndoReject()}
    else if(data.type==='undo_accept'){performUndo();showMessage('\u5bf9\u624b\u540c\u610f\u6094\u68cb');setTimeout(function(){showMessage('')},2000)}
    else if(data.type==='undo_reject'){showMessage('\u5bf9\u624b\u62d2\u7edd\u6094\u68cb');setTimeout(function(){showMessage('')},2000)}
    else if(data.type==='restart'){engine.reset();renderer.lastMove=null;selectedIdx=-1;validMovesForSelected=[];updateUI();updateCapturedDisplay();clearMoveLog();showMessage('\u5bf9\u624b\u8bf7\u6c42\u91cd\u5f00');setTimeout(function(){showMessage('')},2000)}
}

function undoMove(){
    if(gameMode==='ai'){
        if(engine.history.length<2){audio.playError();showMessage('\u6ca1\u6709\u53ef\u6094\u7684\u68cb');setTimeout(function(){showMessage('')},1500);return}
        engine.undoMove();engine.undoMove();audio.playUndo();
        renderer.lastMove=engine.history.length>0?{from:engine.history[engine.history.length-1].from,to:engine.history[engine.history.length-1].to}:null;
        deselectPiece();updateUI();updateCapturedDisplay()
    }else if(gameMode==='host'||gameMode==='join'){network.sendUndoRequest();showMessage('\u5df2\u53d1\u9001\u6094\u68cb\u8bf7\u6c42');setTimeout(function(){showMessage('')},2000)}
}
function performUndo(){
    if(engine.history.length<2){if(engine.history.length===1)engine.undoMove();else return}else{engine.undoMove();engine.undoMove()}
    audio.playUndo();renderer.lastMove=engine.history.length>0?{from:engine.history[engine.history.length-1].from,to:engine.history[engine.history.length-1].to}:null;
    deselectPiece();updateUI();updateCapturedDisplay()
}

function updateUI(){
    if(!engine)return;
    var ind=document.getElementById('turn-indicator');
    if(engine.turn==='red'){ind.textContent='\u25cf 红方走棋';ind.className='turn-indicator'}
    else{ind.textContent='\u25cf 黑方走棋';ind.className='turn-indicator black-turn'}
    renderer.render(engine)
}
function showMessage(msg){document.getElementById('game-message').textContent=msg}
function updateCapturedDisplay(){
    document.getElementById('red-captured').innerHTML=engine.blackCaptured.map(function(p){return '<span class="captured-piece" style="color:'+(isRed(p)?'#ff2d2d':'#00d4ff')+'">'+PIECE_NAMES[p]+'</span>'}).join('');
    document.getElementById('black-captured').innerHTML=engine.redCaptured.map(function(p){return '<span class="captured-piece" style="color:'+(isRed(p)?'#ff2d2d':'#00d4ff')+'">'+PIECE_NAMES[p]+'</span>'}).join('')
}
function addMoveLog(moveData,turn){
    var list=document.getElementById('move-log-list');var entry=document.createElement('div');
    entry.className='log-entry'+(turn==='red'?'':' highlight');
    var num=document.createElement('span');num.className='move-num';num.textContent=Math.floor(engine.history.length/2)+1;
    var text=document.createElement('span');text.className='move-text';
    var piece=engine.board[moveData.to];var name=PIECE_NAMES[piece]||'?';
    var colNames=['\u4e00','\u4e8c','\u4e09','\u56db','\u4e94','\u516d','\u4e03','\u516b','\u4e5d'];
    var fc=moveData.from%9,tc=moveData.to%9;
    text.textContent=name+colNames[fc]+'\u2192'+colNames[tc];
    entry.appendChild(num);entry.appendChild(text);list.appendChild(entry);list.scrollTop=list.scrollHeight
}
function clearMoveLog(){document.getElementById('move-log-list').innerHTML=''}

function handleGameOver(){
    var modal=document.getElementById('result-modal');
    var rt=document.getElementById('result-text');var rs=document.getElementById('result-sub');
    modal.style.display='flex';
    if(gameMode==='ai'){
        if(engine.winner===playerSide){rt.textContent='\u25c8 胜利 \u25c8';rt.style.color='#39ff14';rt.style.textShadow='0 0 30px rgba(57,255,20,0.5)';rs.textContent='AI引擎已被击败 \u00b7 神经链接断开';audio.playWin()}
        else{rt.textContent='\u25c8 败北 \u25c8';rt.style.color='#ff2d6a';rt.style.textShadow='0 0 30px rgba(255,45,106,0.5)';rs.textContent='系统被入侵 \u00b7 AI控制了棋局';audio.playLose()}
    }else{
        if(engine.winner===onlineSide){rt.textContent='\u25c8 胜利 \u25c8';rt.style.color='#39ff14';rs.textContent='对手的防线已被突破';audio.playWin()}
        else{rt.textContent='\u25c8 败北 \u25c8';rt.style.color='#ff2d6a';rs.textContent='你的阵线已被突破';audio.playLose()}
    }
}

function restartGame(){
    engine.reset();renderer.lastMove=null;selectedIdx=-1;validMovesForSelected=[];aiThinking=false;
    updateUI();updateCapturedDisplay();clearMoveLog();
    document.getElementById('result-modal').style.display='none';audio.playMove();
    if(gameMode!=='ai')network.sendRestart()
}
function flipBoard(){renderer.flipped=!renderer.flipped;renderer.render(engine);audio.playSelect()}
function toggleSound(){var en=audio.toggle();document.getElementById('sound-icon').textContent=en?'\u266b':'\u266a';if(en)audio.playSelect()}
function showHint(){
    if(gameMode!=='ai'||engine.turn!=='red'||aiThinking)return;
    var hintAI=new CyberAI(3);var hintEngine=engine.clone();
    var moves=hintEngine.generateMoves('red');if(moves.length===0)return;
    var bestMove=moves[0],bestScore=-Infinity;
    for(var i=0;i<moves.length;i++){hintEngine.makeMove(moves[i].from,moves[i].to);var s=hintAI.evaluate(hintEngine);hintEngine.undoMove();if(s>bestScore){bestScore=s;bestMove=moves[i]}}
    selectedIdx=bestMove.from;renderer.selectedPiece=bestMove.from;
    renderer.validMoves=[{row:bestMove.toR,col:bestMove.toC,isCapture:engine.board[bestMove.to]!==0}];
    renderer.render(engine);audio.playSelect();
    setTimeout(function(){if(selectedIdx===bestMove.from)deselectPiece()},2000)
}
function backToMenu(){
    if(network)network.disconnect();
    document.getElementById('game-screen').style.display='none';
    document.getElementById('splash-screen').style.display='block';
    document.getElementById('result-modal').style.display='none';
    document.getElementById('difficulty-panel').style.display='none';
    document.getElementById('join-panel').style.display='none';
    document.getElementById('host-panel').style.display='none';
    engine=null;renderer=null;selectedIdx=-1;validMovesForSelected=[]
}
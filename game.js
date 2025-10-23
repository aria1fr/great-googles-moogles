// Simple falling-tap game
(function(){
  const UI = {
    startScreen: document.getElementById('start-screen'),
    gameScreen: document.getElementById('game-screen'),
    endScreen: document.getElementById('end-screen'),
    chooseBatman: document.getElementById('choose-batman'),
    chooseMJ: document.getElementById('choose-mj'),
  playArea: document.getElementById('play-area'),
  objective: document.getElementById('objective'),
  muteBtn: document.getElementById('mute'),
  scoreEl: document.getElementById('score'),
    livesEl: document.getElementById('lives'),
    timeEl: document.getElementById('time'),
    playerName: document.getElementById('player-name'),
    finalScore: document.getElementById('final-score'),
    quitBtn: document.getElementById('quit'),
    playAgain: document.getElementById('play-again'),
    backToMenu: document.getElementById('back-to-menu')
  };

  const CONFIG = {
    roundTime: 30, // seconds
    spawnInterval: 800, // ms
    baseSpeed: 4000, // ms to fall
    lives: 3
  };
  let state = null;

  // audio assets (not included) - place files under assets/
  const sounds = {
    bg: createAudio('assets/music/spooky_loop.mp3', 0.35, true),
    hit: createAudio('assets/sfx/hit.wav', 0.9, false),
    hazard: createAudio('assets/sfx/hazard.wav', 0.95, false)
  };

  function createAudio(src, vol = 1, loop = false){
    try{
      const a = new Audio(src);
      a.preload = 'auto';
      a.volume = vol;
      a.loop = !!loop;
      return a;
    }catch(e){
      return null;
    }
  }

  function resetState() {
    state = {
      score: 0,
      lives: CONFIG.lives,
      timeLeft: CONFIG.roundTime,
      mode: null,
      spawnTimer: null,
      tickTimer: null,
      itemId: 0
    };
  }

  function show(el){ el.classList.remove('hidden'); }
  function hide(el){ el.classList.add('hidden'); }

  function startRound(mode){
    resetState();
    state.mode = mode;
    UI.playerName.textContent = mode === 'batman' ? 'Batman' : 'Michael Jackson';
    // update objective text so the player knows what to tap and avoid
    if(mode === 'batman'){
      UI.objective.textContent = 'Tap bats (🦇). Avoid bombs (💣) and knives (🔪).';
    } else {
      UI.objective.textContent = 'Tap music notes (🎵/🎶). Avoid apples (🍎) and pears (🍐).';
    }
    UI.scoreEl.textContent = state.score;
    UI.livesEl.textContent = state.lives;
    UI.timeEl.textContent = state.timeLeft;
    hide(UI.startScreen);
    hide(UI.endScreen);
    show(UI.gameScreen);
    UI.playArea.innerHTML = '';

    // try to play background music (will require user gesture - start button is a gesture)
    try{
      if(sounds.bg && !state.muted){
        sounds.bg.currentTime = 0;
        sounds.bg.play().catch(()=>{});
      }
    }catch(e){/* ignore audio errors */}

    // spawn items
    state.spawnTimer = setInterval(()=>spawnItem(state.mode), CONFIG.spawnInterval);

    // tick down
    state.tickTimer = setInterval(()=>{
      state.timeLeft -= 1;
      UI.timeEl.textContent = state.timeLeft;
      if(state.timeLeft <= 0) endRound();
    }, 1000);
  }

  function endRound(){
    clearInterval(state.spawnTimer);
    clearInterval(state.tickTimer);
    // remove remaining items
    UI.playArea.querySelectorAll('.item').forEach(n=>n.remove());
    UI.finalScore.textContent = state.score;
    hide(UI.gameScreen);
    show(UI.endScreen);

    // stop background music
    try{ if(sounds.bg) sounds.bg.pause(); }catch(e){}
  }

  function spawnItem(mode){
    const id = ++state.itemId;
    // define pools
    let targetPool = [];
    let hazardPool = [];
    if(mode === 'batman'){
      targetPool = ['🦇'];
      // more hazards: bombs, knives, spiders, axes
      hazardPool = ['💣','🔪','🕷️','🪓'];
    } else {
      targetPool = ['🎵','🎶','🎼'];
      // more fruit hazards: apple, pear, orange, grapes
      hazardPool = ['🍎','🍐','🍊','🍇'];
    }

  // randomly decide whether to spawn target (65%) or hazard (35%) — slightly more hazards
  const isTarget = Math.random() < 0.65;
  const char = isTarget ? randomFrom(targetPool) : randomFrom(hazardPool);
    const type = isTarget ? 'target' : 'hazard';

    const node = document.createElement('div');
    node.className = 'item falling';
    node.textContent = char;
    node.dataset.type = type;
    node.dataset.id = id;

    // random horizontal position
    const areaW = UI.playArea.clientWidth;
    const left = Math.max(8, Math.floor(Math.random()*(areaW-40)));
    node.style.left = left + 'px';
  // random duration variation
  let dur = Math.max(1800, CONFIG.baseSpeed - Math.floor(Math.random()*1600));
  // hazards sometimes fall faster
  if(type === 'hazard' && Math.random() < 0.25) dur = Math.max(900, Math.floor(dur * (0.5 + Math.random()*0.6)));
    node.style.animationDuration = (dur/1000) + 's';

    // random size
    if(Math.random()<0.12) node.classList.add('big');
    else if(Math.random()<0.3) node.classList.add('small');

    // click handler
    node.addEventListener('click', (evt)=>{
      evt.stopPropagation();
      handleClickItem(node);
    });

    // remove when animation ends
    node.addEventListener('animationend', ()=>{
      // if item reached bottom and wasn't clicked, just remove
      node.remove();
    });

    UI.playArea.appendChild(node);
  }

  function handleClickItem(node){
    const type = node.dataset.type;
    if(type === 'target'){
      state.score += 1;
      showPop(node, '+1', '#9ef08a');
      // play hit sound
      try{ if(!state.muted && sounds.hit) { sounds.hit.currentTime = 0; sounds.hit.play().catch(()=>{}); } }catch(e){}
    } else {
      // hazard clicked
      state.lives -= 1;
      state.score = Math.max(0, state.score - 2);
      showPop(node, '-1 life', '#ff8a8a');
      // play hazard sound
      try{ if(!state.muted && sounds.hazard) { sounds.hazard.currentTime = 0; sounds.hazard.play().catch(()=>{}); } }catch(e){}
    }
    UI.scoreEl.textContent = state.score;
    UI.livesEl.textContent = state.lives;
    node.remove();
    if(state.lives <= 0) endRound();
  }

  function showPop(node, text, color){
    const r = document.createElement('div');
    r.className = 'pop-up';
    r.textContent = text;
    r.style.left = node.style.left;
    r.style.top = node.offsetTop + 'px';
    r.style.color = color;
    UI.playArea.appendChild(r);
    r.animate([{opacity:1, transform:'translateY(0)'},{opacity:0, transform:'translateY(-30px)'}],{duration:700, easing:'ease-out'});
    setTimeout(()=>r.remove(),800);
  }

  function randomFrom(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

  // wire UI
  UI.chooseBatman.addEventListener('click', ()=>startRound('batman'));
  UI.chooseMJ.addEventListener('click', ()=>startRound('mj'));
  UI.quitBtn.addEventListener('click', ()=>{ clearInterval(state.spawnTimer); clearInterval(state.tickTimer); hide(UI.gameScreen); show(UI.startScreen); try{ if(sounds.bg) sounds.bg.pause(); }catch(e){} });
  UI.playAgain.addEventListener('click', ()=> startRound(state.mode || 'batman'));
  UI.backToMenu.addEventListener('click', ()=>{ hide(UI.endScreen); show(UI.startScreen); });

  // audio toggle
  UI.muteBtn.addEventListener('click', ()=>{
    state.muted = !state.muted;
    UI.muteBtn.textContent = state.muted ? 'Off' : 'On';
    UI.muteBtn.classList.toggle('active', state.muted === false);
    try{
      if(state.muted){ if(sounds.bg) sounds.bg.pause(); }
      else { if(sounds.bg && UI.gameScreen.classList.contains('hidden')===false) sounds.bg.play().catch(()=>{}); }
    }catch(e){}
  });

  // allow clicking on play-area to create a small ripple (for fun)
  UI.playArea.addEventListener('click', (e)=>{
    const dot = document.createElement('div');
    dot.className = 'pop-up';
    dot.textContent = '';
    dot.style.left = e.offsetX + 'px';
    dot.style.top = e.offsetY + 'px';
    dot.style.opacity = 0;
    UI.playArea.appendChild(dot);
    setTimeout(()=>dot.remove(),500);
  });

})();

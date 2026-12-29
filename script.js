// Game variables
let ninja = document.getElementById("ninja");
let gameRunning = true;
let gameStarted = false;
let gamePaused = false;
let score = 0;
let highScore = Number(localStorage.getItem('ninjaRunnerHighScore') || 0);
let coinWallet = Number(localStorage.getItem('ninjaRunnerWallet') || 0);
let nextRunLifeBonus = 0;
let nextShieldBonusSeconds = 0;
let lifeShopPurchases = 0;
let shieldShopPurchases = 0;
let coinsCollected = 0;
let lives = 3;
let isInvulnerable = false;
let invulnerabilityTimer = 0;
let difficulty = 'normal';
let level = 1;
let missionGoal = 8;
let missionComplete = false;
let scoreSinceLevel = 0;
let isSliding = false;
let shieldActive = false;
let slowMotionActive = false;
let soundEnabled = localStorage.getItem('ninjaRunnerMuted') !== 'true';
let audioContext = null;
let musicTimer = 0;
let musicBeat = 0;
let musicGain = null;
let assetsReady = false;
let powerUpTimers = {};
let powerEndsAt = {};
let pausedPowerRemaining = {};
const difficultySettings = { easy: { speed: 5, spawn: 0.014 }, normal: { speed: 7, spawn: 0.02 }, hard: { speed: 9, spawn: 0.027 } };

// Animation variables
let idleImgNum = 0;
let idleanimationNum = 0;
let runImgNum = 0;
let runAnimationnum = 0;
let jumpAnimationNum = 0;
let slideAnimationNum = 0;
let jumpImgNum = 1;
let attackAnimationNum = 0;
let attackImgNum = 0;
let ninjaMarginTop = 400;
let groundOffset = 0;
let ninjaBaseBottom = 0;

// Game state
let isJumping = false;
let jumpHeld = false;
let isGliding = false;
let glideImgNum = 0;
let isAttacking = false;
let attackHitUsed = false;
let lastAttackAt = -1200;
const attackCooldownMs = 1200;
let isRunning = false;
let ninjaX = 50;
let ninjaY = 400;
let kunaiAmmo = 3;
const maxKunaiAmmo = 10;
let projectiles = [];
let ammoPickups = [];
let ammoSpawnCounter = 0;
let isThrowing = false;
let throwFrameNum = 0;
let throwAnimationTimer = 0;
let deathAnimationTimer = 0;
let deathFrameNum = 0;
let enemies = [];
let enemySpawnCounter = 0;
let boss = null;
let bossActive = false;
let bossLevelStarted = 0;

function getNinjaHeight() {
    return ninja ? ninja.getBoundingClientRect().height : 180;
}

function getGroundBottom() {
    const gameArea = document.getElementById('background');
    return Math.max(12, Math.round((gameArea ? gameArea.clientHeight : window.innerHeight) * 0.08));
}

function positionNinja() {
    if (!ninja) return;
    const area = document.getElementById('background');
    const maxX = Math.max(0, (area ? area.clientWidth : window.innerWidth) - ninja.offsetWidth);
    ninjaX = Math.max(0, Math.min(ninjaX, maxX));
    ninja.style.left = ninjaX + 'px';
    ninja.style.bottom = (ninjaBaseBottom + groundOffset) + 'px';
}

// Obstacles
let obstacles = [];
let obstacleSpeed = 7;
let obstacleSpawnRate =0.02

// Background
let backgroundImgPositionX = 0;
let moveBackgroundanimationID = 0;
let backgroundSpeed = 3;
let frameScale = 1;
let lastFrameTime = 0;

// Power-ups
let powerUps = [];
let powerUpSpawnRate = 0.0025;
let coins = [];
let coinSpawnTimer = 0;

// Background cycle
let currentBackground = 3;
let backgroundCycleTime = 0;
const backgroundImages = Array.from({ length: 5 }, (_, index) => `resources/background0${index + 1}.jpg`);
backgroundImages.forEach(function(path) { const image = new Image(); image.src = path; });

// Initialize game
function initGame() {
    if (!ninja) {
        console.error("Ninja element not found!");
        return;
    }
    
    resetGameState();
    updateScore();
    updateRunStats();
    updateAmmo();
    updatePersistentDisplays();
    idleAnimationStart();
    gameLoop();
}

// Reset all game state
function resetGameState() {
    // Stop all animations
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    if (jumpAnimationNum) clearInterval(jumpAnimationNum);
    if (slideAnimationNum) clearInterval(slideAnimationNum);
    slideAnimationNum = 0;
    if (attackAnimationNum) clearInterval(attackAnimationNum);
    if (moveBackgroundanimationID) clearInterval(moveBackgroundanimationID);
    
    // Reset game state
    gameRunning = true;
    gameStarted = false;
    gamePaused = false;
    score = 0;
    level = 1;
    missionComplete = false;
    scoreSinceLevel = 0;
    shieldActive = false;
    slowMotionActive = false;
    ['shield', 'slow'].forEach(function(name) {
        clearTimeout(powerUpTimers[name]);
        clearInterval(powerUpTimers[name + 'Interval']);
        const status = document.getElementById(name === 'shield' ? 'shieldStatus' : 'slowStatus');
        if (status) status.classList.remove('active');
    });
    coinsCollected = 0;
    kunaiAmmo = 3;
    projectiles.forEach(function(projectile) { if (projectile.element) projectile.element.remove(); });
    projectiles = [];
    ammoPickups.forEach(function(pickup) { if (pickup.element) pickup.element.remove(); });
    ammoPickups = [];
    enemies.forEach(function(enemy) { if (enemy.element) enemy.element.remove(); });
    enemies = [];
    if (boss && boss.element) boss.element.remove();
    boss = null;
    bossActive = false;
    bossLevelStarted = 0;
    enemySpawnCounter = 0;
    document.getElementById('bossHud').classList.remove('active');
    document.getElementById('bossWarning').textContent = '';
    ammoSpawnCounter = 0;
    isThrowing = false;
    isGliding = false;
    jumpHeld = false;
    lives = 3;
    isInvulnerable = false;
    clearTimeout(invulnerabilityTimer);
    coinSpawnTimer = 0;
    ninjaX = Math.min(50, Math.max(0, window.innerWidth * 0.04));
    ninjaY = 0;
    ninjaMarginTop = 0;
    groundOffset = 0;
    ninjaBaseBottom = getGroundBottom();
    backgroundImgPositionX = 0;
    isRunning = false;
    isJumping = false;
    isSliding = false;
    ninja.classList.remove('is-sliding');
    isAttacking = false;
    idleImgNum = 0;
    runImgNum = 0;
    jumpImgNum = 1;
    attackImgNum = 0;
    currentBackground = 3;
    backgroundCycleTime = 0;
    
    // Reset interval variables
idleanimationNum = 0;
runAnimationnum = 0;
jumpAnimationNum = 0;
    attackAnimationNum = 0;
    moveBackgroundanimationID = 0;
    
    // Clear obstacles and power-ups
    obstacles.forEach(function(obstacle) { 
        if (obstacle.element && obstacle.element.parentNode) {
            obstacle.element.remove(); 
        }
    });
    obstacles = [];
    
    powerUps.forEach(function(powerUp) { 
        if (powerUp.element && powerUp.element.parentNode) {
            powerUp.element.remove(); 
        }
    });
    powerUps = [];

    coins.forEach(function(coin) { if (coin.element && coin.element.parentNode) coin.element.remove(); });
    coins = [];
    
    // Reset ninja position and appearance
    positionNinja();
    ninja.style.border = 'none';
    
    // Reset background
    let backgroundElement = document.getElementById("background");
    if (backgroundElement) {
        backgroundElement.style.backgroundPositionX = "0px";
        backgroundElement.style.backgroundImage = "url('resources/background03.jpg')";
        backgroundElement.classList.remove('is-transitioning', 'paused');
        backgroundElement.style.removeProperty('--next-background');
    }
}

// Idle animation
function idleAnimation() {
    idleImgNum = idleImgNum + 1;
    if (idleImgNum == 11) {
        idleImgNum = 1;
    }
    ninja.src = "resources/" + idleImgNum + ".png";
}

function idleAnimationStart() {
    if (idleanimationNum) clearInterval(idleanimationNum);
    idleanimationNum = setInterval(idleAnimation, 200);
}

// Run animation
function runAnimation() {
    runImgNum = runImgNum + 1;
    if (runImgNum == 10) {
        runImgNum = 1;
    }
    ninja.src = "resources/run/" + runImgNum + ".png";
}

function runAnimationStart() {
    if (runAnimationnum) clearInterval(runAnimationnum);
    runAnimationnum = setInterval(runAnimation, 100);
    if (idleanimationNum) clearInterval(idleanimationNum);
    isRunning = true;
}

// Jump animation
function jumpAnimation() {
    jumpImgNum = jumpImgNum + 1;
    if (jumpImgNum <= 5) {
        groundOffset = Math.sin((jumpImgNum / 10) * Math.PI) * getNinjaHeight() * 1.5;
    } else if (jumpHeld) {
        isGliding = true;
        jumpImgNum = 6;
        groundOffset = Math.max(getNinjaHeight() * .35, groundOffset - getNinjaHeight() * .025);
        glideImgNum = (glideImgNum + 1) % 10;
        ninja.src = `resources/Glide_00${glideImgNum}.png`;
    } else {
        isGliding = false;
        groundOffset = Math.sin((Math.min(10, jumpImgNum) / 10) * Math.PI) * getNinjaHeight() * 1.5;
    }
    positionNinja();

    if (jumpImgNum == 11) {
        jumpImgNum = 1;
        groundOffset = 0;
        positionNinja();
        clearInterval(jumpAnimationNum);
        jumpAnimationNum = 0;
        isJumping = false;
        isGliding = false;
        if (isRunning) {
            runAnimationStart();
        } else {
            idleAnimationStart();
        }
    }

    if (isJumping && !isGliding) {
        if (isAttacking) {
            attackImgNum = (attackImgNum + 1) % 10;
            ninja.src = `resources/Jump_Attack__00${attackImgNum}.png`;
        } else ninja.src = `resources/jump/${Math.min(10, jumpImgNum)}.png`;
    }
}

function jumpAnimationStart() {
    if (isJumping || isSliding) return;
    
    isJumping = true;
    jumpHeld = true;
    isGliding = false;
    jumpImgNum = 0;
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    runImgNum = 0;
    jumpAnimationNum = setInterval(jumpAnimation, 100);
    playSfx('jump');
}

function slideAnimationStart() {
    if (!gameStarted || gamePaused || isSliding || isJumping || isAttacking || isThrowing) return;
    isSliding = true;
    ninja.classList.add('is-sliding');
    let frame = 0;
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    if (attackAnimationNum) clearInterval(attackAnimationNum);
    ninja.src = `resources/Slide__00${frame}.png`;
    slideAnimationNum = setInterval(function() {
        frame += 1;
        if (frame >= 10) {
            clearInterval(slideAnimationNum);
            slideAnimationNum = 0;
            isSliding = false;
            ninja.classList.remove('is-sliding');
            if (isRunning) runAnimationStart();
            else idleAnimationStart();
            return;
        }
        ninja.src = `resources/Slide__00${frame}.png`;
    }, 70);
}

function playSfx(kind) {
    if (!soundEnabled) return;
    const AudioAPI = window.AudioContext || window.webkitAudioContext;
    if (!AudioAPI) return;
    audioContext = audioContext || new AudioAPI();
    if (audioContext.state === 'suspended') audioContext.resume();
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    osc.frequency.value = ({ jump: 430, coin: 880, hit: 130, attack: 260, shield: 620, slow: 340 })[kind] || 400;
    gain.gain.setValueAtTime(.06, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .16);
    osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + .16);
}

function startMusic() {
    if (!soundEnabled) return;
    const AudioAPI = window.AudioContext || window.webkitAudioContext;
    if (!AudioAPI) return;
    audioContext = audioContext || new AudioAPI();
    if (audioContext.state === 'suspended') audioContext.resume();
    if (musicTimer) clearInterval(musicTimer);
    const notes = [196, 247, 294, 247, 220, 262, 330, 262];
    musicBeat = 0;
    const playBeat = function() {
        if (!soundEnabled || !audioContext) return;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'triangle';
        osc.frequency.value = notes[musicBeat % notes.length];
        gain.gain.setValueAtTime(.018, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .32);
        osc.connect(gain); gain.connect(audioContext.destination);
        osc.start(); osc.stop(audioContext.currentTime + .33);
        musicBeat += 1;
    };
    playBeat();
    musicTimer = setInterval(playBeat, 360);
}

function updateMuteButton() {
    const button = document.getElementById('muteButton');
    if (!button) return;
    button.textContent = soundEnabled ? 'Sound on' : 'Muted';
    button.setAttribute('aria-label', soundEnabled ? 'Mute audio' : 'Unmute audio');
}

function toggleMute() {
    soundEnabled = !soundEnabled;
    localStorage.setItem('ninjaRunnerMuted', String(!soundEnabled));
    if (soundEnabled) startMusic();
    else if (musicTimer) { clearInterval(musicTimer); musicTimer = 0; }
    updateMuteButton();
}

// Attack animation
function attackAnimation() {
    attackImgNum = attackImgNum + 1;
    
    if (attackImgNum == 10) {
        attackImgNum = 0;
        clearInterval(attackAnimationNum);
        attackAnimationNum = 0;
        isAttacking = false;
        if (isRunning) {
            runAnimationStart();
        } else {
            idleAnimationStart();
        }
    }
    
    ninja.src = isJumping ? `resources/Jump_Attack__00${attackImgNum}.png` : `resources/Attack__00${attackImgNum}.png`;
}

function attackAnimationStart() {
    const now = Date.now();
    if (isAttacking || now - lastAttackAt < attackCooldownMs) return;
    lastAttackAt = now;
    attackHitUsed = false;
    
    isAttacking = true;
    attackImgNum = 0;
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    attackAnimationNum = setInterval(attackAnimation, 100);
    playSfx('attack');
}

// Input handling
function keyCheck(event) {
    if (!gameRunning) return;
    if (['ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(event.key)) event.preventDefault();
    let keyCode = event.which;
    
    switch(keyCode) {
        case 13: // Enter - Start running
            if (gamePaused) return;
            if (!gameStarted) {
                startGame();
            } else if (!isRunning) {
                runAnimationStart();
            }
            break;

        case 40: // Down - slide
            slideAnimationStart();
            break;

        case 80: // P - Pause / resume
            if (gameStarted) togglePause();
            break;
            
        case 32: // Space - Jump
            if (gameStarted) {
                jumpAnimationStart();
            }
            break;
            
        case 75: // K - Throw kunai
            if (gameStarted) throwKunai();
            break;

        case 88: // X - Attack
        case 120: // x
            if (gameStarted) {
                attackAnimationStart();
            }
            break;
            
        case 37: // Left arrow
            if (ninjaX > 0) {
                ninjaX -= Math.max(16, window.innerWidth * 0.025);
                positionNinja();
            }
            break;
            
        case 39: // Right arrow
            if (ninjaX < window.innerWidth - ninja.offsetWidth) {
                ninjaX += Math.max(16, window.innerWidth * 0.025);
                positionNinja();
            }
            break;
    }
}

// Background movement
function moveBackground() {
    if (!gameStarted || gamePaused) return;
    
    backgroundImgPositionX = backgroundImgPositionX - backgroundSpeed;
    document.getElementById("background").style.backgroundPositionX = backgroundImgPositionX + "px";
    
    backgroundCycleTime++;
    if (backgroundCycleTime > 1000) {
        backgroundCycleTime = 0;
        cycleBackground();
    }
}

function cycleBackground() {
    currentBackground = (currentBackground % 5) + 1;
    const area = document.getElementById('background');
    if (!area) return;
    area.style.setProperty('--next-background', `url('${backgroundImages[currentBackground - 1]}')`);
    area.classList.remove('is-transitioning');
    requestAnimationFrame(function() { area.classList.add('is-transitioning'); });
    const finishTransition = function(event) {
        if (event.propertyName !== 'opacity') return;
        area.style.backgroundImage = `url('${backgroundImages[currentBackground - 1]}')`;
        area.classList.remove('is-transitioning');
        area.style.removeProperty('--next-background');
        area.removeEventListener('transitionend', finishTransition);
    };
    area.addEventListener('transitionend', finishTransition);
}

function togglePause() {
    if (!gameStarted || !gameRunning) return;
    gamePaused = !gamePaused;
    if (gamePaused) {
        pausePowerTimers();
        if (slideAnimationNum) clearInterval(slideAnimationNum);
        slideAnimationNum = 0;
        isSliding = false;
        ninja.classList.remove('is-sliding');
        if (moveBackgroundanimationID) clearInterval(moveBackgroundanimationID);
        if (runAnimationnum) clearInterval(runAnimationnum);
        if (jumpAnimationNum) clearInterval(jumpAnimationNum);
        if (attackAnimationNum) clearInterval(attackAnimationNum);
        runAnimationnum = 0;
        jumpAnimationNum = 0;
        attackAnimationNum = 0;
        document.getElementById('background').classList.add('paused');
    } else {
        resumePowerTimers();
        if (isJumping) jumpAnimationNum = setInterval(jumpAnimation, 100);
        else if (isAttacking) attackAnimationNum = setInterval(attackAnimation, 100);
        else if (isRunning) runAnimationStart();
        moveBackgroundanimationID = setInterval(moveBackground, 50);
        document.getElementById('background').classList.remove('paused');
    }
    updatePauseButton();
}

function startGame() {
    if (gameStarted || !gameRunning || !assetsReady) return;
    const picker = document.getElementById('difficulty');
    if (picker && difficultySettings[picker.value]) difficulty = picker.value;
    obstacleSpeed = difficultySettings[difficulty].speed;
    obstacleSpawnRate = difficultySettings[difficulty].spawn;
    lives = Math.min(5, 3 + nextRunLifeBonus);
    nextRunLifeBonus = 0;
    updateRunStats();
    const menu = document.getElementById('startScreen');
    if (menu) menu.style.display = 'none';
    gameStarted = true;
    runAnimationStart();
    moveBackgroundanimationID = setInterval(moveBackground, 50);
    playSfx('jump');
    startMusic();
}

function updatePauseButton() {
    const button = document.querySelector('[data-action="pause"]');
    if (button) button.textContent = gamePaused ? 'Resume' : 'Pause';
}

// Obstacle system
function createObstacle() {
    if (!gameStarted || gamePaused) return;
    
    // Only create obstacle if there are no existing obstacles
    const spawnRate = Math.min(0.055, obstacleSpawnRate + Math.floor(score / 100) * 0.002);
    // Leave enough clear space for a coin row to pass before another barrier appears.
    const coinRowOnScreen = coins.some(function(coin) { return coin.x > window.innerWidth * 0.35 && coin.x < window.innerWidth + 180; });
    const frameSpawnRate = 1 - Math.pow(1 - spawnRate, frameScale);
    if (obstacles.length === 0 && !coinRowOnScreen && Math.random() < frameSpawnRate) {
        const roll = Math.random();
        const kind = roll < 0.38 ? 'flying' : (roll < 0.72 ? 'ground' : 'tall');
        let obstacle = {
            x: window.innerWidth,
            y: 0,
            width: 80,
            height: kind === 'tall' ? 105 : (kind === 'flying' ? 42 : 55),
            kind: kind,
            element: null
        };
        
        let obstacleElement = document.createElement('div');
        obstacleElement.className = 'obstacle';
        obstacleElement.style.left = obstacle.x + 'px';
        const groundY = document.getElementById('background').clientHeight - getGroundBottom();
        obstacle.y = kind === 'flying' ? groundY - Math.round(getNinjaHeight() * 0.92) : groundY - obstacle.height;
        obstacleElement.style.top = obstacle.y + 'px';
        obstacleElement.style.width = obstacle.width + 'px';
        obstacleElement.style.height = obstacle.height + 'px';
        obstacleElement.style.backgroundColor = '#8B4513';
        obstacleElement.classList.add('barrier-' + (1 + Math.floor(Math.random() * 3)));
        obstacleElement.classList.add('barrier-' + kind);
        obstacleElement.style.position = 'absolute';
        obstacleElement.style.borderRadius = '10px';
        obstacleElement.style.zIndex = '10';
        
        let backgroundElement = document.getElementById('background');
        if (backgroundElement) {
            backgroundElement.appendChild(obstacleElement);
            obstacle.element = obstacleElement;
            obstacles.push(obstacle);
        }
    }
}

function updateObstacles() {
    if (gamePaused) return;
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obstacle = obstacles[i];
        obstacle.x -= frameScale * (slowMotionActive ? 0.5 : 1) * Math.min(7, obstacleSpeed * 0.55 + Math.floor(score / 200) * 0.08);
        
        if (obstacle.element) {
            obstacle.element.style.left = obstacle.x + 'px';
        }
        
        // Remove obstacles that are off screen
        if (obstacle.x < -100) {
            if (obstacle.element && obstacle.element.parentNode) {
                obstacle.element.remove();
            }
            obstacles.splice(i, 1);
            updateScore();
        }
        
        // Check collision with attack
        if (isAttacking && !attackHitUsed && checkAttackCollision(obstacle)) {
            // Destroy obstacle if attacking
            if (obstacle.element && obstacle.element.parentNode) {
                obstacle.element.remove();
            }
            obstacles.splice(i, 1);
            attackHitUsed = true;
            addScore(25);
            updateScore();
            continue; // Skip normal collision check
        }
        
        // Check normal collision (only if not jumping or attacking)
        const avoided = isAttacking || (obstacle.kind === 'flying' ? isSliding : isJumping);
        if (checkCollision(obstacle) && !avoided && !isInvulnerable) {
            takeHit(obstacle);
        }
    }
}

function createEnemy() {
    if (!gameStarted || gamePaused || bossActive || enemies.length >= 2) return;
    if (Math.random() >= 1 - Math.pow(1 - .004, frameScale)) return;
    const area = document.getElementById('background');
    const kind = Math.random() < .5 ? 'ground' : 'flying';
    const element = document.createElement('div');
    element.className = `enemy-shape enemy-${kind}`;
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', kind + ' enemy');
    const groundY = area.clientHeight - getGroundBottom();
    const enemy = { kind, x: area.clientWidth + 20, width: 64, height: 64, y: kind === 'ground' ? groundY - 64 : groundY - getNinjaHeight() * 1.15 - 32, element };
    element.style.left = enemy.x + 'px'; element.style.top = enemy.y + 'px';
    area.appendChild(element); enemies.push(enemy);
}

function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        enemy.x -= frameScale * (slowMotionActive ? .5 : 1) * Math.min(6, obstacleSpeed * .45);
        enemy.element.style.left = enemy.x + 'px';
        if (isAttacking && !attackHitUsed && checkAttackCollision(enemy)) {
            enemy.element.remove(); enemies.splice(i, 1); attackHitUsed = true; addScore(15); updateScore(); continue;
        }
        if (enemy.x < -enemy.width) { enemy.element.remove(); enemies.splice(i, 1); continue; }
        const dodged = enemy.kind === 'ground' ? isJumping : isSliding;
        if (!dodged && !isInvulnerable && checkCollision(enemy)) {
            enemy.element.remove(); enemies.splice(i, 1); takeHit(null);
        }
    }
    if (bossActive && boss && isAttacking && !attackHitUsed && checkAttackCollision(boss)) {
        attackHitUsed = true;
        damageBoss(1);
    }
}

function checkCollision(obstacle) {
    // Use cached positions for better performance
    let ninjaRect = ninja.getBoundingClientRect();
    let obstacleRect = obstacle.element.getBoundingClientRect();
    
    // Simple collision check
    return !(ninjaRect.right < obstacleRect.left || 
             ninjaRect.left > obstacleRect.right || 
             ninjaRect.bottom < obstacleRect.top || 
             ninjaRect.top > obstacleRect.bottom);
}

function takeHit(obstacle) {
    if (shieldActive) { endPower('shield'); if (obstacle && obstacle.element) obstacle.element.remove(); obstacles = obstacles.filter(function(item) { return item !== obstacle; }); playSfx('shield'); return; }
    playSfx('hit');
    lives -= 1;
    updateRunStats();
    updateAmmo();
    if (obstacle && obstacle.element) obstacle.element.remove();
    if (obstacle) obstacles = obstacles.filter(function(item) { return item !== obstacle; });
    if (lives <= 0) {
        gameOver();
        return;
    }
    isInvulnerable = true;
    ninja.classList.add('is-invulnerable');
    clearTimeout(invulnerabilityTimer);
    invulnerabilityTimer = setTimeout(function() {
        isInvulnerable = false;
        ninja.classList.remove('is-invulnerable');
    }, 1600);
}

function updateRunStats() {
    const livesElement = document.getElementById('lives');
    const coinsElement = document.getElementById('coins');
    if (livesElement) livesElement.textContent = 'Lives: ' + '♥ '.repeat(Math.max(0, lives)).trim();
    if (coinsElement) coinsElement.textContent = 'Coins: ' + coinsCollected;
}

function updateAmmo() {
    const counter = document.getElementById('ammo');
    if (counter) counter.textContent = `Kunai: ${kunaiAmmo} / ${maxKunaiAmmo}`;
}

function throwKunai() {
    if (!gameStarted || gamePaused || kunaiAmmo <= 0) return;
    kunaiAmmo -= 1;
    updateAmmo();
    const area = document.getElementById('background');
    const projectile = document.createElement('img');
    projectile.src = 'resources/Kunai.png';
    projectile.alt = '';
    projectile.className = 'kunai-projectile';
    projectile.style.left = (ninjaX + ninja.offsetWidth * .65) + 'px';
    projectile.style.bottom = (ninjaBaseBottom + groundOffset + getNinjaHeight() * .55) + 'px';
    area.appendChild(projectile);
    projectiles.push({ x: ninjaX + ninja.offsetWidth * .65, y: area.clientHeight - parseFloat(projectile.style.bottom), element: projectile });
    const airborne = isJumping;
    isThrowing = true;
    throwFrameNum = 0;
    if (throwAnimationTimer) clearInterval(throwAnimationTimer);
    throwAnimationTimer = setInterval(function() {
        const frame = String(throwFrameNum).padStart(3, '0');
        ninja.src = airborne ? `resources/Jump_Throw__${frame}.png` : `resources/Throw__${frame}.png`;
        throwFrameNum += 1;
        if (throwFrameNum >= 10) { clearInterval(throwAnimationTimer); isThrowing = false; if (isRunning && !isJumping) runAnimationStart(); }
    }, 75);
    playSfx('attack');
}

function createAmmoPickup() {
    const area = document.getElementById('background');
    if (!gameStarted || gamePaused || !area || ammoPickups.length || Math.random() > .35) return;
    const element = document.createElement('div');
    element.className = 'ammo-pickup';
    element.textContent = '+3 K';
    const y = area.clientHeight - getGroundBottom() - getNinjaHeight() * (Math.random() < .5 ? .7 : 1.25);
    element.style.left = area.clientWidth + 'px';
    element.style.top = Math.max(12, y) + 'px';
    area.appendChild(element);
    ammoPickups.push({ x: area.clientWidth, element: element });
}

function updateAmmoPickups() {
    for (let i = ammoPickups.length - 1; i >= 0; i--) {
        const pickup = ammoPickups[i];
        pickup.x -= frameScale * Math.min(7, obstacleSpeed * .55);
        pickup.element.style.left = pickup.x + 'px';
        if (pickup.x < -65) { pickup.element.remove(); ammoPickups.splice(i, 1); }
        else if (checkCollision({ element: pickup.element })) {
            kunaiAmmo = Math.min(maxKunaiAmmo, kunaiAmmo + 3);
            updateAmmo();
            playSfx('coin');
            pickup.element.remove();
            ammoPickups.splice(i, 1);
        }
    }
}

function updateProjectiles() {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const projectile = projectiles[i];
        projectile.x += frameScale * 14;
        projectile.element.style.left = projectile.x + 'px';
        const overlaps = function(element) {
            const a = projectile.element.getBoundingClientRect();
            const b = element.getBoundingClientRect();
            return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
        };
        let hitSomething = false;
        if (bossActive && boss && overlaps(boss.element)) {
            damageBoss(1);
            hitSomething = true;
        } else {
            const enemyIndex = enemies.findIndex(function(enemy) { return overlaps(enemy.element); });
            if (enemyIndex >= 0) {
                enemies[enemyIndex].element.remove();
                enemies.splice(enemyIndex, 1);
                addScore(15);
                updateScore();
                hitSomething = true;
            } else {
                const obstacleIndex = obstacles.findIndex(function(obstacle) { return overlaps(obstacle.element); });
                if (obstacleIndex >= 0) {
                    obstacles[obstacleIndex].element.remove();
                    obstacles.splice(obstacleIndex, 1);
                    addScore(25);
                    updateScore();
                    hitSomething = true;
                }
            }
        }
        if (hitSomething) {
            projectile.element.remove();
            projectiles.splice(i, 1);
        } else if (projectile.x > window.innerWidth + 80) {
            projectile.element.remove();
            projectiles.splice(i, 1);
        }
    }
}

function checkAttackCollision(obstacle) {
    let ninjaRect = ninja.getBoundingClientRect();
    let obstacleRect = obstacle.element.getBoundingClientRect();
    
    // Attack range is slightly larger than normal collision
    let attackRange = 50; // pixels
    
    return !(ninjaRect.right + attackRange < obstacleRect.left || 
             ninjaRect.left - attackRange > obstacleRect.right || 
             ninjaRect.bottom < obstacleRect.top || 
             ninjaRect.top > obstacleRect.bottom);
}

// Power-up system
function createPowerUp() {
    if (!gameStarted || gamePaused) return;
    
    // Only create power-up if there are no obstacles and no existing power-ups
    const framePowerUpRate = 1 - Math.pow(1 - powerUpSpawnRate, frameScale);
    if (obstacles.length === 0 && powerUps.length === 0 && Math.random() < framePowerUpRate) {
        let powerUp = {
            x: window.innerWidth,
            y: document.getElementById('background').clientHeight - getGroundBottom() - 130,
            width: 40,
            height: 40,
            type: Math.random() < 0.5 ? 'shield' : 'slow',
            element: null
        };
        
        let powerUpElement = document.createElement('div');
        powerUpElement.className = 'powerup';
        powerUpElement.style.left = powerUp.x + 'px';
        powerUpElement.style.top = powerUp.y + 'px';
        powerUpElement.style.width = powerUp.width + 'px';
        powerUpElement.style.height = powerUp.height + 'px';
        powerUpElement.style.backgroundColor = powerUp.type === 'shield' ? '#52ddff' : '#ae83ff';
        powerUpElement.textContent = powerUp.type === 'shield' ? 'S' : 'T';
        powerUpElement.style.position = 'absolute';
        powerUpElement.style.borderRadius = '50%';
        powerUpElement.style.border = '3px solid white';
        powerUpElement.style.zIndex = '10';
        
        let backgroundElement = document.getElementById('background');
        if (backgroundElement) {
            backgroundElement.appendChild(powerUpElement);
            powerUp.element = powerUpElement;
            powerUps.push(powerUp);
        }
    }
}

function updatePowerUps() {
    if (gamePaused) return;
    for (let i = powerUps.length - 1; i >= 0; i--) {
        let powerUp = powerUps[i];
        powerUp.x -= frameScale * (slowMotionActive ? obstacleSpeed * 0.45 : obstacleSpeed);
        
        if (powerUp.element) {
            powerUp.element.style.left = powerUp.x + 'px';
        }
        
        // Remove power-ups that are off screen
        if (powerUp.x < -100) {
            if (powerUp.element && powerUp.element.parentNode) {
                powerUp.element.remove();
            }
            powerUps.splice(i, 1);
        }
        
        // Check collision with ninja
        if (checkCollision(powerUp)) {
            if (powerUp.element && powerUp.element.parentNode) {
                powerUp.element.remove();
            }
            powerUps.splice(i, 1);
            activatePowerUp(powerUp.type);
        }
    }
}

function createCoinRow() {
    const area = document.getElementById('background');
    if (!gameStarted || gamePaused || !area || coins.length > 5 || obstacles.length || powerUps.length) return;
    const groundY = area.clientHeight - getGroundBottom();
    const characterHeight = getNinjaHeight();
    // Keep every coin lane within the ninja's standing and jump reach.
    const heightsAboveGround = [0.35, 0.85, 1.35];
    const laneY = Math.max(20, Math.round(groundY - characterHeight * heightsAboveGround[Math.floor(Math.random() * heightsAboveGround.length)]));
    for (let index = 0; index < 3; index++) {
        const coin = { x: area.clientWidth + index * 46, y: Math.max(20, laneY + (index === 1 ? -20 : 0)), width: 30, height: 30, element: null };
        const element = document.createElement('div');
        element.className = 'coin ' + (Math.random() < 0.5 ? 'coin-gold' : 'coin-blue');
        element.setAttribute('aria-label', 'Coin');
        element.style.left = coin.x + 'px';
        element.style.top = coin.y + 'px';
        area.appendChild(element);
        coin.element = element;
        coins.push(coin);
    }
}

function updateCoins() {
    if (gamePaused) return;
    for (let index = coins.length - 1; index >= 0; index--) {
        const coin = coins[index];
        coin.x -= frameScale * (slowMotionActive ? 0.5 : 1) * Math.min(7, obstacleSpeed * 0.55 + Math.floor(score / 200) * 0.08);
        coin.element.style.left = coin.x + 'px';
        if (coin.x < -coin.width) {
            coin.element.remove();
            coins.splice(index, 1);
        } else if (checkCollision(coin)) {
            coin.element.remove();
            coins.splice(index, 1);
            coinsCollected += 1;
            coinWallet += 1;
            localStorage.setItem('ninjaRunnerWallet', String(coinWallet));
            updatePersistentDisplays();
            playSfx('coin');
            addScore(10);
            if (!missionComplete && coinsCollected >= missionGoal) {
                missionComplete = true;
                addScore(50);
                document.getElementById('mission').textContent = 'Mission complete!';
                showGameNotice('MISSION COMPLETE', 'Coin goal reached');
            }
            updateScore();
            updateRunStats();
        }
    }
}

function showGameNotice(title, detail) {
    const notice = document.getElementById('gameNotice');
    if (!notice) return;
    notice.innerHTML = `<strong>${title}</strong><span>${detail}</span>`;
    notice.classList.remove('visible');
    void notice.offsetWidth;
    notice.classList.add('visible');
    clearTimeout(showGameNotice.timer);
    showGameNotice.timer = setTimeout(function() { notice.classList.remove('visible'); }, 2600);
}

function activatePowerUp(type) {
    if (type === 'shield') { shieldActive = true; startPowerTimer('shield', 7000 + nextShieldBonusSeconds * 1000); nextShieldBonusSeconds = 0; playSfx('shield'); }
    if (type === 'slow') { slowMotionActive = true; startPowerTimer('slow', 6000); playSfx('slow'); }
    addScore(20);
    updateScore();
    updateRunStats();
}

function startPowerTimer(type, duration) {
    clearTimeout(powerUpTimers[type]);
    clearInterval(powerUpTimers[type + 'Interval']);
    const status = document.getElementById(type === 'shield' ? 'shieldStatus' : 'slowStatus');
    const bar = status.querySelector('.power-track i');
    const startedAt = Date.now();
    powerEndsAt[type] = startedAt + duration;
    status.classList.add('active');
    bar.style.transform = 'scaleX(1)';
    powerUpTimers[type + 'Interval'] = setInterval(function() {
        const remaining = Math.max(0, 1 - (Date.now() - startedAt) / duration);
        bar.style.transform = `scaleX(${remaining})`;
    }, 50);
    powerUpTimers[type] = setTimeout(function() { endPower(type); }, duration);
}

function pausePowerTimers() {
    ['shield', 'slow'].forEach(function(type) {
        if (!powerEndsAt[type]) return;
        pausedPowerRemaining[type] = Math.max(0, powerEndsAt[type] - Date.now());
        clearTimeout(powerUpTimers[type]);
        clearInterval(powerUpTimers[type + 'Interval']);
        powerEndsAt[type] = 0;
    });
}

function resumePowerTimers() {
    ['shield', 'slow'].forEach(function(type) {
        if (pausedPowerRemaining[type] > 0) {
            const remaining = pausedPowerRemaining[type];
            pausedPowerRemaining[type] = 0;
            startPowerTimer(type, remaining);
        }
    });
}

function endPower(type) {
    clearTimeout(powerUpTimers[type]);
    clearInterval(powerUpTimers[type + 'Interval']);
    powerEndsAt[type] = 0;
    pausedPowerRemaining[type] = 0;
    if (type === 'shield') shieldActive = false;
    if (type === 'slow') slowMotionActive = false;
    const status = document.getElementById(type === 'shield' ? 'shieldStatus' : 'slowStatus');
    if (status) status.classList.remove('active');
}

// Score system
function updateScore() {
    let scoreElement = document.getElementById('score');
    if (scoreElement) {
        scoreElement.textContent = 'Score: ' + score;
    }
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('ninjaRunnerHighScore', String(highScore));
    }
    updatePersistentDisplays();
}

function updatePersistentDisplays() {
    document.querySelectorAll('.wallet-balance').forEach(function(element) { element.textContent = coinWallet; });
    const startBest = document.getElementById('startHighScore');
    const hudBest = document.getElementById('highScoreHud');
    if (startBest) startBest.textContent = highScore;
    if (hudBest) hudBest.textContent = 'Best: ' + highScore;
    document.querySelectorAll('.shop-life').forEach(function(button) {
        button.disabled = lifeShopPurchases >= 2 || coinWallet < 30;
        button.textContent = lifeShopPurchases >= 2 ? 'Extra life · limit reached' : (coinWallet < 30 ? 'Extra life · 30 coins' : 'Extra life · 30 coins');
    });
    document.querySelectorAll('.shop-shield').forEach(function(button) {
        button.disabled = shieldShopPurchases >= 2 || coinWallet < 25;
        button.textContent = shieldShopPurchases >= 2 ? 'Longer shield · limit reached' : 'Longer shield (+5 sec) · 25 coins';
    });
    updateMuteButton();
}

function buyShopItem(item) {
    const isLife = item === 'life';
    const price = isLife ? 30 : 25;
    const count = isLife ? lifeShopPurchases : shieldShopPurchases;
    if (count >= 2) return setShopMessage('Purchase limit reached for this run.');
    if (coinWallet < price) return setShopMessage('Collect more coins to afford this.');
    coinWallet = Math.max(0, coinWallet - price);
    localStorage.setItem('ninjaRunnerWallet', String(coinWallet));
    if (isLife) { lifeShopPurchases += 1; nextRunLifeBonus = Math.min(2, nextRunLifeBonus + 1); }
    else { shieldShopPurchases += 1; nextShieldBonusSeconds += 5; }
    updatePersistentDisplays();
    setShopMessage(isLife ? 'Extra life reserved for your next run.' : 'Your next shield lasts 5 seconds longer.');
}

function setShopMessage(message) {
    document.querySelectorAll('.shop-feedback').forEach(function(element) { element.textContent = message; });
}

function addScore(points) {
    score += points;
    scoreSinceLevel += points;
    while (scoreSinceLevel >= 250) {
        scoreSinceLevel -= 250;
        level += 1;
        document.getElementById('level').textContent = 'Level ' + level;
        cycleBackground();
        obstacleSpeed = Math.min(11, obstacleSpeed + 0.5);
        showGameNotice('LEVEL ' + level, 'The run gets faster');
        if (!bossActive && level % 5 === 0 && bossLevelStarted !== level) {
            startBossFight(level);
            break;
        }
    }
}

function startBossFight(bossLevel) {
    bossLevelStarted = bossLevel;
    bossActive = true;
    [obstacles, coins, powerUps, projectiles, ammoPickups, enemies].forEach(function(group) {
        group.forEach(function(item) { if (item.element) item.element.remove(); });
        group.length = 0;
    });
    const area = document.getElementById('background');
    const element = document.createElement('div');
    element.className = 'boss-shape';
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', 'Boss enemy');
    const bossHealth = 8;
    boss = { element, x: area.clientWidth + 160, health: bossHealth, maxHealth: bossHealth, cooldown: 70, warning: 0, attackCount: 0, attackKind: 'jump' };
    element.style.left = boss.x + 'px';
    element.style.top = Math.round(area.clientHeight * .36) + 'px';
    area.appendChild(element);
    document.getElementById('bossHud').classList.add('active');
    updateBossHealth();
    showGameNotice('BOSS FIGHT', 'Level ' + bossLevel);
}

function updateBoss() {
    if (!bossActive || !boss) return;
    const approachX = Math.max(0, ninjaX + ninja.offsetWidth + 30);
    boss.x = Math.max(approachX, boss.x - frameScale * 4.5);
    boss.element.style.left = boss.x + 'px';
    if (isAttacking && !attackHitUsed && checkAttackCollision(boss)) {
        attackHitUsed = true;
        damageBoss(1);
        if (!bossActive) return;
    }
    if (boss.warning > 0) {
        boss.warning -= frameScale;
        if (boss.warning <= 0) {
            const dodged = boss.attackKind === 'jump' ? isJumping : isSliding;
            document.getElementById('bossWarning').textContent = '';
            if (!dodged && !isInvulnerable) takeHit(null);
            boss.cooldown = 110;
        }
        return;
    }
    boss.cooldown -= frameScale;
    if (boss.cooldown <= 0) {
        boss.attackKind = boss.attackCount % 2 === 0 ? 'jump' : 'slide';
        boss.attackCount += 1;
        boss.warning = 60;
        document.getElementById('bossWarning').textContent = boss.attackKind === 'jump' ? 'WARNING: JUMP TO DODGE!' : 'WARNING: SLIDE TO DODGE!';
        playSfx('hit');
    }
}

function damageBoss(amount) {
    if (!bossActive || !boss) return;
    boss.health = Math.max(0, boss.health - amount);
    updateBossHealth();
    playSfx('attack');
    if (boss.health <= 0) {
        boss.element.remove();
        boss = null;
        bossActive = false;
        document.getElementById('bossHud').classList.remove('active');
        document.getElementById('bossWarning').textContent = '';
        addScore(100);
        updateScore();
        showGameNotice('BOSS DEFEATED', 'Normal enemies return');
    }
}

function updateBossHealth() {
    if (!boss) return;
    const fill = document.getElementById('bossHealthFill');
    fill.style.width = (boss.health / boss.maxHealth * 100) + '%';
}

function updateHighScore() {
    return;
    return;
}

// Game over
function gameOver() {
    if (!gameRunning) return;
    gameRunning = false;
    gameStarted = false;
    gamePaused = false;
    
    // Clear all intervals
    if (moveBackgroundanimationID) clearInterval(moveBackgroundanimationID);
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    if (jumpAnimationNum) clearInterval(jumpAnimationNum);
    if (attackAnimationNum) clearInterval(attackAnimationNum);
    if (slideAnimationNum) clearInterval(slideAnimationNum);
    slideAnimationNum = 0;
    isSliding = false;
    ninja.classList.remove('is-sliding');
    
    
    clearInterval(throwAnimationTimer);
    deathFrameNum = 0;
    deathAnimationTimer = setInterval(function() {
        ninja.src = `resources/Dead__${String(deathFrameNum).padStart(3, '0')}.png`;
        deathFrameNum += 1;
        if (deathFrameNum >= 10) { clearInterval(deathAnimationTimer); showGameOver(); }
    }, 100);
}

function showGameOver() {
    lifeShopPurchases = 0;
    shieldShopPurchases = 0;
    let gameOverDiv = document.createElement('div');
    gameOverDiv.id = 'gameOver';
    gameOverDiv.innerHTML = `
        <h1>Game Over!</h1>
        <p>Final Score: ${score}</p>
        <p>Coins Collected: ${coinsCollected}</p>
        <p class="record-line">Best score: <strong>${highScore}</strong></p>
        <div class="shop-panel">
            <h2>Shop for next run</h2>
            <p>Wallet: <strong class="wallet-balance">${coinWallet}</strong> coins</p>
            <p>Extra life: 30 coins · max 2 per run (5 lives total).</p>
            <p>Longer shield: 25 coins · +5 seconds each · max 2 per run.</p>
            <button type="button" class="shop-life" onclick="buyShopItem('life')">Buy extra life · 30 coins</button>
            <button type="button" class="shop-shield" onclick="buyShopItem('shield')">Buy longer shield · 25 coins</button>
            <p class="shop-feedback" aria-live="polite"></p>
        </div>
        <button onclick="restartGame()">Play Again</button>
    `;
    gameOverDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.9);
        color: white;
        padding: 50px;
        border-radius: 20px;
        text-align: center;
        z-index: 1000;
    `;
    document.body.appendChild(gameOverDiv);
    updatePersistentDisplays();
}

function restartGame() {
    const gameOverElement = document.getElementById('gameOver');
    if (gameOverElement) gameOverElement.remove();
    resetGameState();
    updateScore();
    updateRunStats();
    updateAmmo();
    gameLoop();
    startGame();
}

// Game loop
function gameLoop(timestamp) {
    if (!gameRunning) return;
    const now = Number.isFinite(timestamp) ? timestamp : performance.now();
    frameScale = lastFrameTime ? Math.min(3, Math.max(0, (now - lastFrameTime) / (1000 / 60))) : 1;
    lastFrameTime = now;
    
    // Only update if game is started to save performance
    if (gameStarted && !gamePaused) {
        if (bossActive) {
            updateBoss();
        } else {
            createObstacle();
            updateObstacles();
            createEnemy();
            updateEnemies();
            createPowerUp();
            updatePowerUps();
            updateCoins();
            updateAmmoPickups();
            ammoSpawnCounter += frameScale;
            if (ammoSpawnCounter >= 480) { ammoSpawnCounter = 0; createAmmoPickup(); }
            coinSpawnTimer += frameScale;
            if (coinSpawnTimer >= 90) {
                coinSpawnTimer = 0;
                if (Math.random() < 0.72) createCoinRow();
            }
        }
        updateProjectiles();
    }
    
    requestAnimationFrame(gameLoop);
}

// Initialize game when page loads
window.onload = function() {
    initGame();
    document.getElementById('startButton').addEventListener('click', startGame);
    document.getElementById('muteButton').addEventListener('click', toggleMute);
    updatePersistentDisplays();
    preloadGameImages();
}; 

function preloadGameImages() {
    const paths = new Set();
    for (let i = 1; i <= 10; i++) paths.add(`resources/${i}.png`);
    for (let i = 0; i <= 9; i++) paths.add(`resources/run/${i}.png`);
    for (let i = 1; i <= 10; i++) paths.add(`resources/jump/${i}.png`);
    for (let i = 1; i <= 5; i++) paths.add(`resources/background0${i}.jpg`);
    ['Attack__', 'Throw__', 'Jump_Throw__', 'Jump_Attack__', 'Dead__', 'Glide_', 'Slide__', 'Climb_'].forEach(function(prefix) {
        for (let i = 0; i <= 9; i++) paths.add(`resources/${prefix}${String(i).padStart(3, '0')}.png`);
    });
    paths.add('resources/Kunai.png');
    const files = Array.from(paths);
    let settled = 0;
    let failed = 0;
    const button = document.getElementById('startButton');
    const status = document.getElementById('loadingStatus');
    const progress = document.getElementById('loadingProgress');
    progress.max = files.length;
    progress.value = 0;
    files.forEach(function(path) {
        const image = new Image();
        const finish = function(ok) {
            settled += 1;
            if (!ok) failed += 1;
            progress.value = settled;
            status.textContent = failed ? `Loading images… ${settled}/${files.length} (${failed} failed)` : `Loading images… ${settled}/${files.length}`;
            if (settled === files.length) {
                if (failed === 0) {
                    assetsReady = true;
                    status.textContent = 'Ready to play';
                    button.disabled = false;
                    button.textContent = 'Start Game';
                } else {
                    status.textContent = `${failed} image(s) failed to load. Check the resources folder.`;
                    button.disabled = true;
                }
            }
        };
        image.onload = function() { finish(true); };
        image.onerror = function() { finish(false); };
        image.src = path;
    });
}

document.addEventListener('keyup', function(event) {
    if (event.code === 'Space' || event.key === ' ') jumpHeld = false;
});

document.getElementById('throwButton').addEventListener('pointerdown', function(event) { event.preventDefault(); throwKunai(); });
document.getElementById('attackButton').addEventListener('pointerdown', function(event) { event.preventDefault(); attackAnimationStart(); });
const jumpButton = document.getElementById('jumpButton');
jumpButton.addEventListener('pointerdown', function(event) { event.preventDefault(); jumpButton.setPointerCapture(event.pointerId); jumpHeld = true; jumpAnimationStart(); });
jumpButton.addEventListener('pointerup', function() { jumpHeld = false; });
jumpButton.addEventListener('pointercancel', function() { jumpHeld = false; });

window.addEventListener('resize', function() {
    ninjaBaseBottom = getGroundBottom();
    positionNinja();
    const area = document.getElementById('background');
    if (area) {
        obstacles.forEach(function(item) { item.y = area.clientHeight - getGroundBottom() - item.height; if (item.element) item.element.style.top = item.y + 'px'; });
        powerUps.forEach(function(item) { item.y = area.clientHeight - getGroundBottom() - 130; if (item.element) item.element.style.top = item.y + 'px'; });
    }
});

let touchStartPoint = null;
let lastTouchTap = 0;
const touchGameArea = document.getElementById('background');
touchGameArea.addEventListener('pointerdown', function(event) {
    if (event.pointerType === 'mouse' || event.target.closest('.game-ui, .instructions, #startScreen, #gameOver')) return;
    touchStartPoint = { x: event.clientX, y: event.clientY, startedAt: Date.now() };
    touchGameArea.setPointerCapture(event.pointerId);
    event.preventDefault();
});
touchGameArea.addEventListener('pointerup', function(event) {
    if (!touchStartPoint) return;
    const dx = event.clientX - touchStartPoint.x;
    const moved = Math.hypot(dx, event.clientY - touchStartPoint.y);
    if (moved > 28) {
        touchStartPoint = null;
        return;
    }
    const x = event.clientX / window.innerWidth;
    if (x < .2) {
        ninjaX -= Math.max(50, window.innerWidth * .12);
        positionNinja();
    } else if (x > .8) {
        ninjaX += Math.max(50, window.innerWidth * .12);
        positionNinja();
    } else if (Date.now() - lastTouchTap < 320) {
        attackAnimationStart();
        lastTouchTap = 0;
    } else if (Date.now() - touchStartPoint.startedAt >= 420) {
        slideAnimationStart();
        lastTouchTap = 0;
    } else {
        jumpAnimationStart();
        lastTouchTap = Date.now();
    }
    touchStartPoint = null;
    event.preventDefault();
});
touchGameArea.addEventListener('pointercancel', function() { touchStartPoint = null; });

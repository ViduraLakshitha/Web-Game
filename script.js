// Game variables
let ninja = document.getElementById("ninja");
let gameRunning = true;
let gameStarted = false;
let gamePaused = false;
let score = 0;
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
let soundEnabled = true;
let audioContext = null;
let powerUpTimers = {};
const difficultySettings = { easy: { speed: 5, spawn: 0.014 }, normal: { speed: 7, spawn: 0.02 }, hard: { speed: 9, spawn: 0.027 } };

// Animation variables
let idleImgNum = 0;
let idleanimationNum = 0;
let runImgNum = 0;
let runAnimationnum = 0;
let jumpAnimationNum = 0;
let jumpImgNum = 1;
let attackAnimationNum = 0;
let attackImgNum = 0;
let ninjaMarginTop = 400;
let groundOffset = 0;
let ninjaBaseBottom = 0;

// Game state
let isJumping = false;
let isAttacking = false;
let isRunning = false;
let ninjaX = 50;
let ninjaY = 400;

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
    idleAnimationStart();
    gameLoop();
}

// Reset all game state
function resetGameState() {
    // Stop all animations
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    if (jumpAnimationNum) clearInterval(jumpAnimationNum);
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
    const progress = Math.min(1, (jumpImgNum - 1) / 10);
    groundOffset = Math.sin(progress * Math.PI) * getNinjaHeight() * 1.5;
    positionNinja();

    if (jumpImgNum == 11) {
        jumpImgNum = 1;
        groundOffset = 0;
        positionNinja();
        clearInterval(jumpAnimationNum);
        jumpAnimationNum = 0;
        isJumping = false;
        if (isRunning) {
            runAnimationStart();
        } else {
            idleAnimationStart();
        }
    }

    ninja.src = "resources/jump/" + jumpImgNum + ".png";
}

function jumpAnimationStart() {
    if (isJumping || isSliding) return;
    
    isJumping = true;
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    runImgNum = 0;
    jumpAnimationNum = setInterval(jumpAnimation, 100);
    playSfx('jump');
}

function slideAnimationStart() {
    if (!gameStarted || isSliding || isJumping) return;
    isSliding = true;
    let frame = 0;
    const timer = setInterval(function() { ninja.src = `resources/Slide__00${frame}.png`; frame = (frame + 1) % 10; }, 80);
    setTimeout(function() { clearInterval(timer); isSliding = false; if (isRunning) runAnimationStart(); }, 700);
}

function playSfx(kind) {
    const AudioAPI = window.AudioContext || window.webkitAudioContext;
    if (!AudioAPI) return;
    audioContext = audioContext || new AudioAPI();
    if (audioContext.state === 'suspended') audioContext.resume();
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    osc.frequency.value = ({ jump: 430, coin: 880, hit: 130, attack: 260, shield: 620, slow: 340 })[kind] || 400;
    gain.gain.setValueAtTime(.06, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .16);
    osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + .16);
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
    
    ninja.src = "resources/Attack__00" + attackImgNum + ".png";
}

function attackAnimationStart() {
    if (isAttacking) return;
    
    isAttacking = true;
    attackImgNum = 0;
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    attackAnimationNum = setInterval(attackAnimation, 100);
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
                gameStarted = true;
                runAnimationStart();
                moveBackgroundanimationID = setInterval(moveBackground, 50);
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
        if (moveBackgroundanimationID) clearInterval(moveBackgroundanimationID);
        if (runAnimationnum) clearInterval(runAnimationnum);
        if (jumpAnimationNum) clearInterval(jumpAnimationNum);
        if (attackAnimationNum) clearInterval(attackAnimationNum);
        runAnimationnum = 0;
        jumpAnimationNum = 0;
        attackAnimationNum = 0;
        document.getElementById('background').classList.add('paused');
    } else {
        if (isJumping) jumpAnimationNum = setInterval(jumpAnimation, 100);
        else if (isAttacking) attackAnimationNum = setInterval(attackAnimation, 100);
        else if (isRunning) runAnimationStart();
        moveBackgroundanimationID = setInterval(moveBackground, 50);
        document.getElementById('background').classList.remove('paused');
    }
    updatePauseButton();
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
    if (obstacles.length === 0 && !coinRowOnScreen && Math.random() < spawnRate) {
        const highBarrier = Math.random() < 0.35;
        let obstacle = {
            x: window.innerWidth,
            y: document.getElementById('background').clientHeight - getGroundBottom() - 80,
            width: 80,
            height: highBarrier ? 130 : 55,
            element: null
        };
        
        let obstacleElement = document.createElement('div');
        obstacleElement.className = 'obstacle';
        obstacleElement.style.left = obstacle.x + 'px';
        obstacle.y = document.getElementById('background').clientHeight - getGroundBottom() - obstacle.height;
        obstacleElement.style.top = obstacle.y + 'px';
        obstacleElement.style.width = obstacle.width + 'px';
        obstacleElement.style.height = obstacle.height + 'px';
        obstacleElement.style.backgroundColor = '#8B4513';
        obstacleElement.classList.add('barrier-' + (1 + Math.floor(Math.random() * 3)));
        obstacleElement.classList.add(highBarrier ? 'barrier-high' : 'barrier-low');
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
        obstacle.x -= (slowMotionActive ? 0.5 : 1) * Math.min(7, obstacleSpeed * 0.55 + Math.floor(score / 200) * 0.08);
        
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
        if (isAttacking && checkAttackCollision(obstacle)) {
            // Destroy obstacle if attacking
            if (obstacle.element && obstacle.element.parentNode) {
                obstacle.element.remove();
            }
            obstacles.splice(i, 1);
            addScore(25);
            updateScore();
            continue; // Skip normal collision check
        }
        
        // Check normal collision (only if not jumping or attacking)
        const avoided = isAttacking || (obstacle.height >= 100 ? isJumping : isSliding);
        if (checkCollision(obstacle) && !avoided && !isInvulnerable) {
            takeHit(obstacle);
        }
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
    if (obstacles.length === 0 && powerUps.length === 0 && Math.random() < powerUpSpawnRate) {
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
        powerUp.x -= slowMotionActive ? obstacleSpeed * 0.45 : obstacleSpeed;
        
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
        coin.x -= (slowMotionActive ? 0.5 : 1) * Math.min(7, obstacleSpeed * 0.55 + Math.floor(score / 200) * 0.08);
        coin.element.style.left = coin.x + 'px';
        if (coin.x < -coin.width) {
            coin.element.remove();
            coins.splice(index, 1);
        } else if (checkCollision(coin)) {
            coin.element.remove();
            coins.splice(index, 1);
            coinsCollected += 1;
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
    if (type === 'shield') { shieldActive = true; startPowerTimer('shield', 7000); playSfx('shield'); }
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
    status.classList.add('active');
    bar.style.transform = 'scaleX(1)';
    powerUpTimers[type + 'Interval'] = setInterval(function() {
        const remaining = Math.max(0, 1 - (Date.now() - startedAt) / duration);
        bar.style.transform = `scaleX(${remaining})`;
    }, 50);
    powerUpTimers[type] = setTimeout(function() { endPower(type); }, duration);
}

function endPower(type) {
    clearTimeout(powerUpTimers[type]);
    clearInterval(powerUpTimers[type + 'Interval']);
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
    }
}

function updateHighScore() {
    return;
    return;
}

// Game over
function gameOver() {
    gameRunning = false;
    gameStarted = false;
    gamePaused = false;
    
    // Clear all intervals
    if (moveBackgroundanimationID) clearInterval(moveBackgroundanimationID);
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    if (jumpAnimationNum) clearInterval(jumpAnimationNum);
    if (attackAnimationNum) clearInterval(attackAnimationNum);
    
    
    let gameOverDiv = document.createElement('div');
    gameOverDiv.id = 'gameOver';
    gameOverDiv.innerHTML = `
        <h1>Game Over!</h1>
        <p>Final Score: ${score}</p>
        <p>Coins Collected: ${coinsCollected}</p>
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
}

function restartGame() {
    // Refresh the entire page
    window.location.reload();
}

// Game loop
function gameLoop() {
    if (!gameRunning) return;
    
    // Only update if game is started to save performance
    if (gameStarted && !gamePaused) {
        createObstacle();
        updateObstacles();
        createPowerUp();
        updatePowerUps();
        updateCoins();
        coinSpawnTimer += 1;
        if (coinSpawnTimer >= 90) {
            coinSpawnTimer = 0;
            if (Math.random() < 0.72) createCoinRow();
        }
    }
    
    requestAnimationFrame(gameLoop);
}

// Initialize game when page loads
window.onload = function() {
    initGame();
    document.getElementById('startButton').onclick = function() {
        difficulty = document.getElementById('difficulty').value;
        obstacleSpeed = difficultySettings[difficulty].speed;
        obstacleSpawnRate = difficultySettings[difficulty].spawn;
        document.getElementById('startScreen').style.display = 'none';
        gameStarted = true;
        runAnimationStart();
        moveBackgroundanimationID = setInterval(moveBackground, 50);
        playSfx('jump');
    };
}; 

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

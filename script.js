// Game variables
let ninja = document.getElementById("ninja");
let gameRunning = true;
let gameStarted = false;
let score = 0;
let highScore = localStorage.getItem('highScore') || 0;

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
let powerUpSpawnRate = 0.005;

// Background cycle
let currentBackground = 1;
let backgroundCycleTime = 0;

// Initialize game
function initGame() {
    if (!ninja) {
        console.error("Ninja element not found!");
        return;
    }
    
    resetGameState();
    updateScore();
    updateHighScore();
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
    score = 0;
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
    currentBackground = 1;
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
    
    // Reset ninja position and appearance
    positionNinja();
    ninja.style.border = 'none';
    
    // Reset background
    let backgroundElement = document.getElementById("background");
    if (backgroundElement) {
        backgroundElement.style.backgroundPositionX = "0px";
        backgroundElement.style.backgroundImage = "url('resources/background03.jpg')";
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

    if (jumpImgNum <= 6) {
        groundOffset += Math.max(18, getNinjaHeight() * 0.19);
    }

    if (jumpImgNum >= 7) {
        groundOffset -= Math.max(18, getNinjaHeight() * 0.19);
    }
    positionNinja();

    if (jumpImgNum == 11) {
        jumpImgNum = 1;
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
    if (isJumping) return;
    
    isJumping = true;
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    runImgNum = 0;
    jumpAnimationNum = setInterval(jumpAnimation, 100);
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
            if (!gameStarted) {
                gameStarted = true;
                runAnimationStart();
                moveBackgroundanimationID = setInterval(moveBackground, 50);
            } else if (!isRunning) {
                runAnimationStart();
            }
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
    if (!gameStarted) return;
    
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
    document.getElementById("background").style.backgroundImage = "url('resources/background0" + currentBackground + ".jpg')";
}

// Obstacle system
function createObstacle() {
    if (!gameStarted) return;
    
    // Only create obstacle if there are no existing obstacles
    if (obstacles.length === 0 && Math.random() < obstacleSpawnRate) {
        let obstacle = {
            x: window.innerWidth,
            y: document.getElementById('background').clientHeight - getGroundBottom() - 80,
            width: 80,
            height: 80,
            element: null
        };
        
        let obstacleElement = document.createElement('div');
        obstacleElement.className = 'obstacle';
        obstacleElement.style.left = obstacle.x + 'px';
        obstacleElement.style.top = obstacle.y + 'px';
        obstacleElement.style.width = obstacle.width + 'px';
        obstacleElement.style.height = obstacle.height + 'px';
        obstacleElement.style.backgroundColor = '#8B4513';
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
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obstacle = obstacles[i];
        obstacle.x -= obstacleSpeed;
        
        if (obstacle.element) {
            obstacle.element.style.left = obstacle.x + 'px';
        }
        
        // Remove obstacles that are off screen
        if (obstacle.x < -100) {
            if (obstacle.element && obstacle.element.parentNode) {
                obstacle.element.remove();
            }
            obstacles.splice(i, 1);
            score += 10;
            updateScore();
        }
        
        // Check collision with attack
        if (isAttacking && checkAttackCollision(obstacle)) {
            // Destroy obstacle if attacking
            if (obstacle.element && obstacle.element.parentNode) {
                obstacle.element.remove();
            }
            obstacles.splice(i, 1);
            score += 50;
            updateScore();
            continue; // Skip normal collision check
        }
        
        // Check normal collision (only if not jumping or attacking)
        if (checkCollision(obstacle) && !isJumping && !isAttacking) {
            gameOver();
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
    if (!gameStarted) return;
    
    // Only create power-up if there are no obstacles and no existing power-ups
    if (obstacles.length === 0 && powerUps.length === 0 && Math.random() < powerUpSpawnRate) {
        let powerUp = {
            x: window.innerWidth,
            y: document.getElementById('background').clientHeight - getGroundBottom() - 130,
            width: 40,
            height: 40,
            type: 'speed',
            element: null
        };
        
        let powerUpElement = document.createElement('div');
        powerUpElement.className = 'powerup';
        powerUpElement.style.left = powerUp.x + 'px';
        powerUpElement.style.top = powerUp.y + 'px';
        powerUpElement.style.width = powerUp.width + 'px';
        powerUpElement.style.height = powerUp.height + 'px';
        powerUpElement.style.backgroundColor = '#FFD700';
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
    for (let i = powerUps.length - 1; i >= 0; i--) {
        let powerUp = powerUps[i];
        powerUp.x -= obstacleSpeed;
        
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

function activatePowerUp(type) {
    if (type === 'speed') {
        obstacleSpeed = 8;
        setTimeout(function() { obstacleSpeed = 7; }, 5000);
    }
    score += 100;
    updateScore();
}

// Score system
function updateScore() {
    let scoreElement = document.getElementById('score');
    if (scoreElement) {
        scoreElement.textContent = 'Score: ' + score;
    }
}

function updateHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('highScore', highScore);
    }
    let highScoreElement = document.getElementById('highScore');
    if (highScoreElement) {
        highScoreElement.textContent = 'High Score: ' + highScore;
    }
}

// Game over
function gameOver() {
    gameRunning = false;
    gameStarted = false;
    
    // Clear all intervals
    if (moveBackgroundanimationID) clearInterval(moveBackgroundanimationID);
    if (idleanimationNum) clearInterval(idleanimationNum);
    if (runAnimationnum) clearInterval(runAnimationnum);
    if (jumpAnimationNum) clearInterval(jumpAnimationNum);
    if (attackAnimationNum) clearInterval(attackAnimationNum);
    
    updateHighScore();
    
    let gameOverDiv = document.createElement('div');
    gameOverDiv.id = 'gameOver';
    gameOverDiv.innerHTML = `
        <h1>Game Over!</h1>
        <p>Final Score: ${score}</p>
        <p>High Score: ${highScore}</p>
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
    if (gameStarted) {
        createObstacle();
        updateObstacles();
        createPowerUp();
        updatePowerUps();
    }
    
    requestAnimationFrame(gameLoop);
}

// Initialize game when page loads
window.onload = function() {
    initGame();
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

document.querySelectorAll('.touch-controls button').forEach(function(button) {
    button.addEventListener('pointerdown', function(event) {
        event.preventDefault();
        const action = button.dataset.action;
        if (action === 'start') keyCheck({ which: 13, key: 'Enter', preventDefault: function() {} });
        else if (action === 'jump') keyCheck({ which: 32, key: ' ', preventDefault: function() {} });
        else if (action === 'attack') keyCheck({ which: 88, key: 'x', preventDefault: function() {} });
        else if (action === 'left' || action === 'right') {
            const amount = Math.max(24, window.innerWidth * 0.08) * (action === 'left' ? -1 : 1);
            ninjaX += amount;
            positionNinja();
        }
    });
});

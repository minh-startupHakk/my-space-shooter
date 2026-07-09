const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 480;
canvas.height = 640;

// --- Game State ---
let state = 'start'; // start | playing | gameover
let score = 0;
let keys = {};
let stars = [];
let bullets = [];
let enemies = [];
let particles = [];
let enemySpawnTimer = 0;
let enemySpawnInterval = 90; // frames

// --- Player ---
const player = {
    x: canvas.width / 2,
    y: canvas.height - 60,
    width: 40,
    height: 40,
    speed: 5,
    color: '#00ccff',
    shootCooldown: 0
};

// --- Stars Background ---
function initStars() {
    stars = [];
    for (let i = 0; i < 200; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2 + 0.5,
            speed: Math.random() * 1 + 0.3,
            brightness: Math.random() * 0.5 + 0.5
        });
    }
}

// --- Drawing Helpers ---
function drawPlayer() {
    ctx.save();
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - player.height / 2);
    ctx.lineTo(player.x - player.width / 2, player.y + player.height / 2);
    ctx.lineTo(player.x + player.width / 2, player.y + player.height / 2);
    ctx.closePath();
    ctx.fill();

    // Engine glow
    ctx.fillStyle = '#ff6600';
    ctx.beginPath();
    ctx.moveTo(player.x - 8, player.y + player.height / 2);
    ctx.lineTo(player.x, player.y + player.height / 2 + 10 + Math.random() * 5);
    ctx.lineTo(player.x + 8, player.y + player.height / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawEnemy(e) {
    ctx.save();
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + e.height / 2);
    ctx.lineTo(e.x - e.width / 2, e.y - e.height / 2);
    ctx.lineTo(e.x + e.width / 2, e.y - e.height / 2);
    ctx.closePath();
    ctx.fill();

    // Detail
    ctx.fillStyle = '#ff3366';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawBullet(b) {
    ctx.save();
    ctx.fillStyle = '#ffff44';
    ctx.shadowColor = '#ffff44';
    ctx.shadowBlur = 8;
    ctx.fillRect(b.x - 2, b.y, 4, 12);
    ctx.restore();
}

function drawParticle(p) {
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// --- Update Logic ---
function update() {
    if (state !== 'playing') return;

    // Player movement
    if (keys['ArrowLeft']) player.x -= player.speed;
    if (keys['ArrowRight']) player.x += player.speed;
    player.x = Math.max(player.width / 2, Math.min(canvas.width - player.width / 2, player.x));

    // Shooting
    if (player.shootCooldown > 0) player.shootCooldown--;
    if (keys[' '] && player.shootCooldown <= 0) {
        bullets.push({ x: player.x, y: player.y - player.height / 2 });
        player.shootCooldown = 12;
    }

    // Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= 8;
        if (bullets[i].y < -10) bullets.splice(i, 1);
    }

    // Enemies
    enemySpawnTimer++;
    if (enemySpawnTimer >= enemySpawnInterval) {
        enemySpawnTimer = 0;
        enemies.push({
            x: Math.random() * (canvas.width - 40) + 20,
            y: -20,
            width: 30 + Math.random() * 15,
            height: 30 + Math.random() * 15,
            speed: 1.5 + Math.random() * 1.5,
            color: `hsl(${Math.random() * 60 + 320}, 80%, 50%)`
        });
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
        enemies[i].y += enemies[i].speed;

        // Check if enemy reached bottom
        if (enemies[i].y > canvas.height + 20) {
            state = 'gameover';
            return;
        }

        // Bullet collision
        for (let j = bullets.length - 1; j >= 0; j--) {
            const dx = bullets[j].x - enemies[i].x;
            const dy = bullets[j].y - enemies[i].y;
            if (Math.abs(dx) < enemies[i].width / 2 && Math.abs(dy) < enemies[i].height / 2) {
                // Explosion particles
                for (let k = 0; k < 12; k++) {
                    particles.push({
                        x: enemies[i].x,
                        y: enemies[i].y,
                        vx: (Math.random() - 0.5) * 6,
                        vy: (Math.random() - 0.5) * 6,
                        size: Math.random() * 3 + 1,
                        life: 1,
                        color: enemies[i].color
                    });
                }
                bullets.splice(j, 1);
                enemies.splice(i, 1);
                score += 10;
                break;
            }
        }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.03;
        if (p.life <= 0) particles.splice(i, 1);
    }

    // Increase difficulty over time
    if (score > 0 && score % 100 === 0) {
        enemySpawnInterval = Math.max(30, enemySpawnInterval - 2);
    }
}

// --- Rendering ---
function draw() {
    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Stars
    for (const s of stars) {
        ctx.globalAlpha = s.brightness;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (state === 'start') {
        // Title screen
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SPACE SHOOTER', canvas.width / 2, canvas.height / 2 - 40);

        ctx.font = '24px sans-serif';
        ctx.fillStyle = '#aaaaff';
        const pulse = Math.sin(Date.now() / 500) * 0.3 + 0.7;
        ctx.globalAlpha = pulse;
        ctx.fillText('Press Space to Start', canvas.width / 2, canvas.height / 2 + 20);
        ctx.globalAlpha = 1;

        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#666';
        ctx.fillText('Arrow Keys — Move    |    Space — Shoot', canvas.width / 2, canvas.height / 2 + 70);

    } else if (state === 'playing') {
        // Draw game objects
        for (const b of bullets) drawBullet(b);
        for (const e of enemies) drawEnemy(e);
        for (const p of particles) drawParticle(p);
        drawPlayer();

        // Score HUD
        ctx.fillStyle = '#ffffff';
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Score: ${score}`, 15, 30);

    } else if (state === 'gameover') {
        // Still draw game objects frozen
        for (const b of bullets) drawBullet(b);
        for (const e of enemies) drawEnemy(e);
        for (const p of particles) drawParticle(p);
        drawPlayer();

        // Overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#ff4444';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 30);

        ctx.fillStyle = '#ffffff';
        ctx.font = '28px sans-serif';
        ctx.fillText(`Final Score: ${score}`, canvas.width / 2, canvas.height / 2 + 20);

        ctx.font = '20px sans-serif';
        ctx.fillStyle = '#aaaaff';
        const pulse = Math.sin(Date.now() / 500) * 0.3 + 0.7;
        ctx.globalAlpha = pulse;
        ctx.fillText('Press Space to Restart', canvas.width / 2, canvas.height / 2 + 70);
        ctx.globalAlpha = 1;
    }
}

// --- Stars Animation (always move) ---
function updateStars() {
    for (const s of stars) {
        s.y += s.speed;
        if (s.y > canvas.height) {
            s.y = 0;
            s.x = Math.random() * canvas.width;
        }
    }
}

// --- Input ---
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;

    if (e.key === ' ') {
        e.preventDefault();
        if (state === 'start') {
            state = 'playing';
        } else if (state === 'gameover') {
            resetGame();
        }
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// --- Reset ---
function resetGame() {
    score = 0;
    bullets = [];
    enemies = [];
    particles = [];
    enemySpawnTimer = 0;
    enemySpawnInterval = 90;
    player.x = canvas.width / 2;
    state = 'playing';
}

// --- Game Loop ---
function gameLoop() {
    updateStars();
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// --- Init ---
initStars();
gameLoop();

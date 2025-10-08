// 游戏状态
class GameState {
    constructor() {
        this.lives = 20;
        this.money = 100;
        this.wave = 1;
        this.isRunning = false;
        this.isPaused = false;
        this.selectedTowerType = null;
        this.enemies = [];
        this.towers = [];
        this.projectiles = [];
        this.path = [];
        this.enemySpawnTimer = 0;
        this.waveEnemiesSpawned = 0;
        this.waveEnemiesTotal = 5;
        this.waveDelay = 3000; // 3秒后开始下一波
        this.waveStartTime = 0;
        this.particles = [];
    }
}

// 敌人类
class Enemy {
    constructor(x, y, type = 'basic') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.pathIndex = 0;
        this.speed = 1;
        this.health = 100;
        this.maxHealth = 100;
        this.reward = 10;
        this.slowEffect = 0;
        this.slowTimer = 0;
        
        // 根据类型设置属性
        switch(type) {
            case 'fast':
                this.speed = 2;
                this.health = 50;
                this.maxHealth = 50;
                this.reward = 15;
                break;
            case 'tank':
                this.speed = 0.5;
                this.health = 200;
                this.maxHealth = 200;
                this.reward = 25;
                break;
        }
    }
    
    update() {
        // 减速效果
        if (this.slowTimer > 0) {
            this.slowTimer--;
            this.speed = this.slowEffect;
        } else {
            this.speed = this.type === 'fast' ? 2 : (this.type === 'tank' ? 0.5 : 1);
        }
        
        if (this.pathIndex < game.path.length - 1) {
            const target = game.path[this.pathIndex + 1];
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 5) {
                this.pathIndex++;
            } else {
                this.x += (dx / distance) * this.speed;
                this.y += (dy / distance) * this.speed;
            }
        }
    }
    
    draw(ctx) {
        // 绘制敌人
        ctx.fillStyle = this.type === 'fast' ? '#e74c3c' : 
                       this.type === 'tank' ? '#8e44ad' : '#f39c12';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 12, 0, Math.PI * 2);
        ctx.fill();
        
        // 绘制生命值条
        const barWidth = 20;
        const barHeight = 4;
        const healthPercent = this.health / this.maxHealth;
        
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(this.x - barWidth/2, this.y - 20, barWidth, barHeight);
        
        ctx.fillStyle = '#27ae60';
        ctx.fillRect(this.x - barWidth/2, this.y - 20, barWidth * healthPercent, barHeight);
    }
    
    takeDamage(damage) {
        this.health -= damage;
        return this.health <= 0;
    }
    
    applySlow(slowAmount, duration) {
        this.slowEffect = this.speed * slowAmount;
        this.slowTimer = duration;
    }
}

// 塔类
class Tower {
    constructor(x, y, type = 'basic') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.range = 100;
        this.damage = 25;
        this.fireRate = 60; // 帧数
        this.fireTimer = 0;
        this.target = null;
        this.level = 1;
        
        // 根据类型设置属性
        switch(type) {
            case 'ice':
                this.range = 80;
                this.damage = 15;
                this.fireRate = 40;
                break;
            case 'fire':
                this.range = 120;
                this.damage = 40;
                this.fireRate = 80;
                break;
        }
    }
    
    update() {
        this.fireTimer++;
        
        // 寻找目标
        if (!this.target || this.target.health <= 0) {
            this.findTarget();
        }
        
        // 攻击目标
        if (this.target && this.fireTimer >= this.fireRate) {
            this.attack();
            this.fireTimer = 0;
        }
    }
    
    findTarget() {
        let closestEnemy = null;
        let closestDistance = this.range;
        
        for (let enemy of game.enemies) {
            const distance = Math.sqrt(
                (enemy.x - this.x) ** 2 + (enemy.y - this.y) ** 2
            );
            
            if (distance <= this.range && distance < closestDistance) {
                closestEnemy = enemy;
                closestDistance = distance;
            }
        }
        
        this.target = closestEnemy;
    }
    
    attack() {
        if (this.target) {
            const projectile = new Projectile(
                this.x, this.y, 
                this.target.x, this.target.y,
                this.damage, this.type
            );
            game.projectiles.push(projectile);
        }
    }
    
    draw(ctx) {
        // 绘制塔
        const colors = {
            'basic': '#3498db',
            'ice': '#74b9ff',
            'fire': '#e17055'
        };
        
        ctx.fillStyle = colors[this.type];
        ctx.beginPath();
        ctx.arc(this.x, this.y, 15, 0, Math.PI * 2);
        ctx.fill();
        
        // 绘制攻击范围（当鼠标悬停时）
        if (this.isMouseOver()) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    
    isMouseOver() {
        const mouseX = game.mouseX;
        const mouseY = game.mouseY;
        const distance = Math.sqrt((mouseX - this.x) ** 2 + (mouseY - this.y) ** 2);
        return distance <= 15;
    }
}

// 粒子效果类
class Particle {
    constructor(x, y, type = 'explosion') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.life = 30;
        this.maxLife = 30;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.size = Math.random() * 3 + 2;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        this.vx *= 0.98;
        this.vy *= 0.98;
    }
    
    draw(ctx) {
        const alpha = this.life / this.maxLife;
        const colors = {
            'explosion': '#e74c3c',
            'ice': '#74b9ff',
            'fire': '#e17055'
        };
        
        ctx.fillStyle = colors[this.type] + Math.floor(alpha * 255).toString(16).padStart(2, '0');
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 投射物类
class Projectile {
    constructor(x, y, targetX, targetY, damage, type) {
        this.x = x;
        this.y = y;
        this.targetX = targetX;
        this.targetY = targetY;
        this.damage = damage;
        this.type = type;
        this.speed = 5;
        
        // 计算方向
        const dx = targetX - x;
        const dy = targetY - y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        this.vx = (dx / distance) * this.speed;
        this.vy = (dy / distance) * this.speed;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
    }
    
    draw(ctx) {
        const colors = {
            'basic': '#3498db',
            'ice': '#74b9ff',
            'fire': '#e17055'
        };
        
        ctx.fillStyle = colors[this.type];
        ctx.beginPath();
        ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    checkHit() {
        for (let enemy of game.enemies) {
            const distance = Math.sqrt(
                (enemy.x - this.x) ** 2 + (enemy.y - this.y) ** 2
            );
            
            if (distance <= 15) {
                const isDead = enemy.takeDamage(this.damage);
                
                // 特殊效果
                if (this.type === 'ice') {
                    enemy.applySlow(0.5, 60); // 减速50%，持续1秒
                }
                
                if (isDead) {
                    game.money += enemy.reward;
                    game.enemies.splice(game.enemies.indexOf(enemy), 1);
                    
                    // 添加粒子效果
                    for (let i = 0; i < 5; i++) {
                        game.state.particles.push(new Particle(enemy.x, enemy.y, this.type));
                    }
                    
                    // 播放音效
                    game.playSound(800, 0.1, 'square');
                }
                
                return true;
            }
        }
        return false;
    }
}

// 游戏主类
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = new GameState();
        this.mouseX = 0;
        this.mouseY = 0;
        this.audioContext = null;
        
        this.setupPath();
        this.setupEventListeners();
        this.setupAudio();
        this.updateUI();
        this.gameLoop();
    }
    
    setupPath() {
        // 创建敌人路径
        this.state.path = [
            {x: 0, y: 250},
            {x: 200, y: 250},
            {x: 200, y: 100},
            {x: 400, y: 100},
            {x: 400, y: 400},
            {x: 600, y: 400},
            {x: 600, y: 200},
            {x: 800, y: 200}
        ];
    }
    
    setupAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    playSound(frequency, duration, type = 'sine') {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }
    
    setupEventListeners() {
        // 鼠标事件
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('click', (e) => {
            if (this.state.selectedTowerType) {
                this.placeTower(this.mouseX, this.mouseY);
            }
        });
        
        // 按钮事件
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restartGame();
        });
        
        // 塔选择按钮
        document.querySelectorAll('.tower-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const towerType = e.target.id.replace('Tower', '');
                const cost = parseInt(e.target.dataset.cost);
                
                if (this.state.money >= cost) {
                    this.state.selectedTowerType = towerType;
                    this.updateTowerButtons();
                }
            });
        });
    }
    
    startGame() {
        this.state.isRunning = true;
        this.state.isPaused = false;
        document.getElementById('startBtn').textContent = '游戏中...';
        document.getElementById('startBtn').disabled = true;
    }
    
    togglePause() {
        this.state.isPaused = !this.state.isPaused;
        document.getElementById('pauseBtn').textContent = this.state.isPaused ? '继续' : '暂停';
    }
    
    restartGame() {
        this.state = new GameState();
        this.setupPath();
        this.updateUI();
        document.getElementById('startBtn').textContent = '开始游戏';
        document.getElementById('startBtn').disabled = false;
        document.getElementById('pauseBtn').textContent = '暂停';
        document.getElementById('gameOver').style.display = 'none';
    }
    
    placeTower(x, y) {
        const cost = this.getTowerCost(this.state.selectedTowerType);
        
        if (this.state.money >= cost && this.isValidTowerPosition(x, y)) {
            const tower = new Tower(x, y, this.state.selectedTowerType);
            this.state.towers.push(tower);
            this.state.money -= cost;
            this.state.selectedTowerType = null;
            this.updateTowerButtons();
            this.updateUI();
            
            // 播放放置音效
            this.playSound(400, 0.2, 'sine');
        }
    }
    
    getTowerCost(type) {
        const costs = {
            'basic': 50,
            'ice': 80,
            'fire': 120
        };
        return costs[type] || 50;
    }
    
    isValidTowerPosition(x, y) {
        // 检查是否在路径上
        for (let i = 0; i < this.state.path.length - 1; i++) {
            const p1 = this.state.path[i];
            const p2 = this.state.path[i + 1];
            const distance = this.pointToLineDistance(x, y, p1.x, p1.y, p2.x, p2.y);
            if (distance < 30) return false;
        }
        
        // 检查是否与其他塔太近
        for (let tower of this.state.towers) {
            const distance = Math.sqrt((tower.x - x) ** 2 + (tower.y - y) ** 2);
            if (distance < 40) return false;
        }
        
        return true;
    }
    
    pointToLineDistance(px, py, x1, y1, x2, y2) {
        const A = px - x1;
        const B = py - y1;
        const C = x2 - x1;
        const D = y2 - y1;
        
        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        let param = -1;
        
        if (lenSq !== 0) {
            param = dot / lenSq;
        }
        
        let xx, yy;
        
        if (param < 0) {
            xx = x1;
            yy = y1;
        } else if (param > 1) {
            xx = x2;
            yy = y2;
        } else {
            xx = x1 + param * C;
            yy = y1 + param * D;
        }
        
        const dx = px - xx;
        const dy = py - yy;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    updateTowerButtons() {
        document.querySelectorAll('.tower-btn').forEach(btn => {
            const cost = parseInt(btn.dataset.cost);
            btn.disabled = this.state.money < cost;
            
            if (btn.id.replace('Tower', '') === this.state.selectedTowerType) {
                btn.style.background = 'linear-gradient(45deg, #27ae60, #2ecc71)';
            } else {
                btn.style.background = 'linear-gradient(45deg, #ff6b6b, #ee5a24)';
            }
        });
    }
    
    spawnEnemy() {
        if (this.state.waveEnemiesSpawned < this.state.waveEnemiesTotal) {
            const enemyTypes = ['basic', 'fast', 'tank'];
            const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
            const enemy = new Enemy(this.state.path[0].x, this.state.path[0].y, type);
            this.state.enemies.push(enemy);
            this.state.waveEnemiesSpawned++;
        } else if (this.state.enemies.length === 0) {
            // 波次结束
            this.state.wave++;
            this.state.waveEnemiesSpawned = 0;
            this.state.waveEnemiesTotal = Math.min(5 + this.state.wave * 2, 20);
            this.state.money += 50; // 波次奖励
            this.state.waveStartTime = Date.now();
            
            // 每5波增加难度
            if (this.state.wave % 5 === 0) {
                this.state.money += 100; // 额外奖励
            }
        }
    }
    
    update() {
        if (!this.state.isRunning || this.state.isPaused) return;
        
        // 生成敌人
        this.state.enemySpawnTimer++;
        if (this.state.enemySpawnTimer >= 60 && this.state.waveEnemiesSpawned < this.state.waveEnemiesTotal) {
            this.spawnEnemy();
            this.state.enemySpawnTimer = 0;
        }
        
        // 更新敌人
        for (let i = this.state.enemies.length - 1; i >= 0; i--) {
            const enemy = this.state.enemies[i];
            enemy.update();
            
            // 检查敌人是否到达终点
            if (enemy.pathIndex >= this.state.path.length - 1) {
                this.state.lives--;
                this.state.enemies.splice(i, 1);
                
                if (this.state.lives <= 0) {
                    this.gameOver();
                }
            }
        }
        
        // 更新塔
        for (let tower of this.state.towers) {
            tower.update();
        }
        
        // 更新投射物
        for (let i = this.state.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.state.projectiles[i];
            projectile.update();
            
            if (projectile.checkHit()) {
                this.state.projectiles.splice(i, 1);
            } else if (projectile.x < 0 || projectile.x > 800 || 
                      projectile.y < 0 || projectile.y > 500) {
                this.state.projectiles.splice(i, 1);
            }
        }
        
        // 更新粒子效果
        for (let i = this.state.particles.length - 1; i >= 0; i--) {
            const particle = this.state.particles[i];
            particle.update();
            
            if (particle.life <= 0) {
                this.state.particles.splice(i, 1);
            }
        }
        
        this.updateUI();
    }
    
    draw() {
        // 清空画布
        this.ctx.fillStyle = '#2c3e50';
        this.ctx.fillRect(0, 0, 800, 500);
        
        // 绘制路径
        this.ctx.strokeStyle = '#95a5a6';
        this.ctx.lineWidth = 20;
        this.ctx.lineCap = 'round';
        this.ctx.beginPath();
        this.ctx.moveTo(this.state.path[0].x, this.state.path[0].y);
        for (let i = 1; i < this.state.path.length; i++) {
            this.ctx.lineTo(this.state.path[i].x, this.state.path[i].y);
        }
        this.ctx.stroke();
        
        // 绘制塔
        for (let tower of this.state.towers) {
            tower.draw(this.ctx);
        }
        
        // 绘制敌人
        for (let enemy of this.state.enemies) {
            enemy.draw(this.ctx);
        }
        
        // 绘制投射物
        for (let projectile of this.state.projectiles) {
            projectile.draw(this.ctx);
        }
        
        // 绘制粒子效果
        for (let particle of this.state.particles) {
            particle.draw(this.ctx);
        }
        
        // 绘制塔放置预览
        if (this.state.selectedTowerType) {
            this.ctx.fillStyle = 'rgba(52, 152, 219, 0.5)';
            this.ctx.beginPath();
            this.ctx.arc(this.mouseX, this.mouseY, 15, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    updateUI() {
        document.getElementById('lives').textContent = this.state.lives;
        document.getElementById('money').textContent = this.state.money;
        document.getElementById('wave').textContent = this.state.wave;
        this.updateTowerButtons();
    }
    
    gameOver() {
        this.state.isRunning = false;
        document.getElementById('gameOver').style.display = 'block';
        document.getElementById('gameOverText').textContent = 
            `游戏结束！你坚持到了第 ${this.state.wave} 波`;
    }
    
    gameLoop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 启动游戏
const game = new Game();

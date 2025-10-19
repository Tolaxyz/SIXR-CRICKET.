const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.width = 800;
canvas.height = 600;

// UI elements
const healthBar = document.getElementById("healthBar");
const scoreEl = document.getElementById("score");
const restartBtn = document.getElementById("restartBtn");

// Game variables
let player, zombies, cannon, balls, flyingBalls;
let keys, score, health, gameOver, cannonTimer;

// Load images
const playerImg = new Image();
playerImg.src = "assets/player.png"; // idle position

const playerSwingImg = new Image();
playerSwingImg.src = "assets/player_swing.png"; // swing position

const zombieImg = new Image();
zombieImg.src = "assets/zombie.png";

const cannonImg = new Image();
cannonImg.src = "assets/cannon.png";

// Load sounds
const swingSound = new Audio("assets/swing.mp3");
const cannonSound = new Audio("assets/cannon.mp3");
const hitSound = new Audio("assets/hit.mp3");
const zombieHitSound = new Audio("assets/zombie_hit.mp3");
const gameOverSound = new Audio("assets/gameover.mp3");
const bgMusic = new Audio("assets/bg_music.mp3");
bgMusic.loop = true;

// Initialize game
function init() {
  player = {
    x: canvas.width / 2 - 30,
    y: canvas.height - 100,
    width: 60,
    height: 60,
    swinging: false,
    swingTimer: 0,
    speed: 5,
  };

  cannon = {
    x: 80,
    y: canvas.height - 150,
    width: 70,
    height: 70,
    fireInterval: 200, // frames between shots
    ballSpeed: 5,
  };

  zombies = [];
  balls = []; // incoming balls from cannon
  flyingBalls = []; // balls hit toward zombies
  keys = {};
  score = 0;
  health = 100;
  cannonTimer = 0;
  gameOver = false;

  restartBtn.style.display = "none";
  bgMusic.play();
}

class Ball {
  constructor(x, y, vx, vy, fromCannon = true) {
    this.x = x;
    this.y = y;
    this.radius = 6;
    this.vx = vx;
    this.vy = vy;
    this.fromCannon = fromCannon;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
  }

  draw(color = "orange") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

class Zombie {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 50;
    this.height = 50;
    this.speed = 1 + Math.random() * 1.5;
  }

  update() {
    this.y += this.speed;
  }

  draw() {
    ctx.drawImage(zombieImg, this.x, this.y, this.width, this.height);
  }
}

// Fire a ball from cannon
function fireCannon() {
  const angle = Math.atan2(player.y - cannon.y, player.x - cannon.x);
  const vx = Math.cos(angle) * cannon.ballSpeed;
  const vy = Math.sin(angle) * cannon.ballSpeed;
  balls.push(new Ball(cannon.x + cannon.width / 2, cannon.y, vx, vy, true));
  cannonSound.play();
}

// Player swing logic
function swingBat() {
  if (!player.swinging) {
    player.swinging = true;
    player.swingTimer = 20;
    swingSound.play();
  }
}

// Detect collision between circle and rectangle
function circleRectCollision(circle, rect) {
  return (
    circle.x > rect.x &&
    circle.x < rect.x + rect.width &&
    circle.y > rect.y &&
    circle.y < rect.y + rect.height
  );
}

// Main update function
function update() {
  if (gameOver) return;

  // Player movement
  if (keys["ArrowLeft"] && player.x > 0) player.x -= player.speed;
  if (keys["ArrowRight"] && player.x + player.width < canvas.width)
    player.x += player.speed;

  // Update cannon timer
  cannonTimer++;
  if (cannonTimer > cannon.fireInterval) {
    fireCannon();
    cannonTimer = 0;
  }

  // Update balls coming from cannon
  balls.forEach((ball, i) => {
    ball.update();

    // If player is swinging and ball is close
    if (player.swinging && circleRectCollision(ball, player)) {
      // Hit successful
      hitSound.play();
      const hitBall = new Ball(
        player.x + player.width / 2,
        player.y,
        0,
        -8,
        false
      );
      flyingBalls.push(hitBall);
      balls.splice(i, 1);
    }

    // Ball missed and passes player
    else if (ball.y > canvas.height) {
      balls.splice(i, 1);
      health -= 5;
      if (health <= 0) endGame();
    }
  });

  // Update flying balls
  flyingBalls.forEach((b, i) => {
    b.update();
    if (b.y < 0) flyingBalls.splice(i, 1);
  });

  // Spawn zombies periodically
  if (Math.random() < 0.02) {
    const zx = Math.random() * (canvas.width - 50);
    zombies.push(new Zombie(zx, -60));
  }

  // Update zombies and detect hits
  zombies.forEach((z, zi) => {
    z.update();

    // Collision with player
    if (circleRectCollision({ x: z.x + 25, y: z.y + 25 }, player)) {
      zombies.splice(zi, 1);
      health -= 10;
      if (health <= 0) endGame();
    }

    // Collision with flying balls
    flyingBalls.forEach((b, bi) => {
      if (
        b.x > z.x &&
        b.x < z.x + z.width &&
        b.y > z.y &&
        b.y < z.y + z.height
      ) {
        zombieHitSound.play();
        zombies.splice(zi, 1);
        flyingBalls.splice(bi, 1);
        score += 10;
      }
    });
  });

  // Handle player swing cooldown
  if (player.swinging) {
    player.swingTimer--;
    if (player.swingTimer <= 0) player.swinging = false;
  }

  // Update UI
  scoreEl.textContent = `Score: ${score}`;
  healthBar.style.width = `${health}%`;
  healthBar.style.background =
    health > 50 ? "#4caf50" : health > 25 ? "yellow" : "red";
}

// Draw everything
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Cannon
  ctx.drawImage(cannonImg, cannon.x, cannon.y, cannon.width, cannon.height);

  // Player
  const currentImg = player.swinging ? playerSwingImg : playerImg;
  ctx.drawImage(currentImg, player.x, player.y, player.width, player.height);

  // Balls
  balls.forEach((ball) => ball.draw("orange"));
  flyingBalls.forEach((ball) => ball.draw("white"));

  // Zombies
  zombies.forEach((zombie) => zombie.draw());
}

// Game loop
function gameLoop() {
  update();
  draw();
  if (!gameOver) requestAnimationFrame(gameLoop);
}

function endGame() {
  gameOver = true;
  gameOverSound.play();
  restartBtn.style.display = "block";
  ctx.fillStyle = "white";
  ctx.font = "40px Arial";
  ctx.fillText("GAME OVER", canvas.width / 2 - 120, canvas.height / 2);
}

// Controls
window.addEventListener("keydown", (e) => {
  keys[e.key] = true;
  if (e.key === " " || e.key === "Spacebar") swingBat();
});
window.addEventListener("keyup", (e) => (keys[e.key] = false));
canvas.addEventListener("click", swingBat);

restartBtn.addEventListener("click", () => {
  init();
  gameLoop();
});

// Start
init();
gameLoop();

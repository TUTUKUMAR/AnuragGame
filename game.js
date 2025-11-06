const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 400,
  parent: 'game-container',
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 1200 }, debug: false }
  },
  scene: { preload, create, update }
};

const game = new Phaser.Game(config);

let player, cursors, scoreText;
let platforms, movingPlatforms, fallingPlatforms;
let coins, obstacles, powerUps;
let score = 0;

// Preload all assets
function preload() {
  // Player sprite
  this.load.spritesheet('player', 'https://i.imgur.com/Xq7VxzS.png', { frameWidth:32, frameHeight:48 });

  // Platforms, obstacles, coins, power-ups
  this.load.image('platform', 'https://i.imgur.com/E9rX0zG.png');
  this.load.image('spike', 'https://i.imgur.com/5pX1yNz.png');
  this.load.image('coin', 'https://i.imgur.com/w1uK3fD.png');
  this.load.image('doubleJump', 'https://i.imgur.com/BX8oXVo.png');

  // Background layers (parallax)
  this.load.image('bg1', 'https://i.imgur.com/KpBGhWZ.png');
  this.load.image('bg2', 'https://i.imgur.com/0ftDciY.png');
  this.load.image('bg3', 'https://i.imgur.com/Njqhn1x.png');
}

function create() {
  // Parallax background
  this.bg1 = this.add.tileSprite(0,0,800,400,'bg1').setOrigin(0,0);
  this.bg2 = this.add.tileSprite(0,0,800,400,'bg2').setOrigin(0,0);
  this.bg3 = this.add.tileSprite(0,0,800,400,'bg3').setOrigin(0,0);

  // Groups
  platforms = this.physics.add.staticGroup();
  movingPlatforms = this.physics.add.group({ allowGravity:false, immovable:true });
  fallingPlatforms = this.physics.add.group({ allowGravity:false, immovable:true });
  coins = this.physics.add.group();
  obstacles = this.physics.add.staticGroup();
  powerUps = this.physics.add.group();

  // Platforms
  platforms.create(400, 390, 'platform').setScale(2).refreshBody();
  platforms.create(700, 300, 'platform');
  movingPlatforms.create(300, 200, 'platform').setVelocityX(100);
  let fp = fallingPlatforms.create(550, 250, 'platform');
  fp.touched = false;

  // Obstacles
  obstacles.create(500, 370, 'spike');

  // Coins
  coins.create(350, 150, 'coin');
  coins.create(600, 250, 'coin');

  // Power-ups
  powerUps.create(450, 200, 'doubleJump');

  // Player
  player = this.physics.add.sprite(100, 300, 'player');
  player.setCollideWorldBounds(true);
  player.doubleJumpAvailable = true;

  // Animations
  this.anims.create({ key:'run', frames:this.anims.generateFrameNumbers('player',{start:0,end:3}), frameRate:10, repeat:-1 });
  this.anims.create({ key:'idle', frames:[{key:'player',frame:4}], frameRate:10 });

  cursors = this.input.keyboard.createCursorKeys();

  // Colliders
  this.physics.add.collider(player, platforms);
  this.physics.add.collider(player, movingPlatforms);
  this.physics.add.collider(player, fallingPlatforms, touchFalling, null, this);
  this.physics.add.collider(player, obstacles, hitObstacle, null, this);
  this.physics.add.overlap(player, coins, collectCoin, null, this);
  this.physics.add.overlap(player, powerUps, collectPowerUp, null, this);

  // Score
  scoreText = this.add.text(16,16,'Score: 0',{fontSize:'24px', fill:'#000'});

  // Camera follow
  this.cameras.main.startFollow(player, true, 0.05, 0.05);

  // Mobile buttons
  this.leftButton = this.add.rectangle(60, 340, 80, 60, 0x000000, 0.3).setInteractive();
  this.rightButton = this.add.rectangle(160, 340, 80, 60, 0x000000, 0.3).setInteractive();
  this.jumpButton = this.add.rectangle(700, 340, 80, 60, 0x000000, 0.3).setInteractive();

  this.leftButton.on('pointerdown', ()=>{ player.left = true; });
  this.leftButton.on('pointerup', ()=>{ player.left = false; });
  this.rightButton.on('pointerdown', ()=>{ player.right = true; });
  this.rightButton.on('pointerup', ()=>{ player.right = false; });
  this.jumpButton.on('pointerdown', ()=>{ jumpPlayer(); });
}

function update() {
  // Parallax background
  this.bg1.tilePositionX += 0.2;
  this.bg2.tilePositionX += 0.5;
  this.bg3.tilePositionX += 1;

  // Moving platforms
  movingPlatforms.children.iterate(p=>{
    if(p.x<=100) p.setVelocityX(100);
    if(p.x>=700) p.setVelocityX(-100);
  });

  // Player movement
  if(cursors.left.isDown || player.left){ 
    player.setVelocityX(-160); 
    player.anims.play('run', true); 
    player.flipX=true; 
  } else if(cursors.right.isDown || player.right){ 
    player.setVelocityX(160); 
    player.anims.play('run', true); 
    player.flipX=false; 
  } else { 
    player.setVelocityX(0); 
    player.anims.play('idle', true); 
  }

  // Jump
  if(Phaser.Input.Keyboard.JustDown(cursors.up)){ jumpPlayer(); }

  // Falling platform logic
  fallingPlatforms.children.iterate(fp=>{
    if(fp.touched && fp.y<500){ fp.y += 2; }
  });
}

// Jump logic
function jumpPlayer(){
  if(player.body.touching.down){
    player.setVelocityY(-500);
    player.doubleJumpAvailable = true;
  } else if(player.doubleJumpAvailable){
    player.setVelocityY(-500);
    player.doubleJumpAvailable = false;
  }
}

// Collect coin
function collectCoin(player, coin){
  coin.disableBody(true,true);
  score += 10;
  scoreText.setText('Score: ' + score);
}

// Collect power-up
function collectPowerUp(player, power){
  power.disableBody(true,true);
  player.doubleJumpAvailable = true;
  score += 20;
  scoreText.setText('Score: ' + score);
}

// Hit obstacle
function hitObstacle(player, obs){
  player.setTint(0xff0000);
  player.setVelocity(0,0);
  player.x = 100;
  player.y = 300;
  score = 0;
  scoreText.setText('Score: ' + score);
}

// Falling platform touched
function touchFalling(player, platform){
  platform.touched = true;
}

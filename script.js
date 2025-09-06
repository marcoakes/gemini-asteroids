const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game constants
const SHIP_SIZE = 30;
const SHIP_THRUST = 5; // pixels per second per second
const SHIP_TURN_SPEED = 360; // degrees per second
const FRICTION = 0.7; // friction coefficient of space (0 = no friction, 1 = lots of friction)
const ROID_NUM = 3; // starting number of asteroids
const ROID_SIZE = 100; // starting size of asteroids in pixels
const ROID_SPEED = 50; // max starting speed of asteroids in pixels per second
const ROID_SIDES = 10; // number of sides on each asteroid
const ROID_JAG = 0.4; // jaggedness of the asteroids (0 = none, 1 = lots)
const LASER_MAX = 10; // maximum number of lasers on screen at once
const LASER_SPEED = 500; // speed of lasers in pixels per second
const LASER_DIST = 0.6; // max distance laser can travel as fraction of screen width
const LASER_EXPLODE_DUR = 0.1; // duration of the lasers' explosion in seconds
const SHIP_EXPLODE_DUR = 0.3; // duration of the ship's explosion
const SHIP_INV_DUR = 3; // duration of the ship's invincibility in seconds
const GAME_LIVES = 3; // starting number of lives
const ROID_PTS_LGE = 20; // points for a large asteroid
const ROID_PTS_MED = 50; // points for a medium asteroid
const ROID_PTS_SML = 100; // points for a small asteroid

// Game variables
let lives, score, scoreHigh, ship, asteroids;
newGame();

// Set up event handlers
document.addEventListener("keydown", keyDown);
document.addEventListener("keyup", keyUp);

// Set canvas dimensions
canvas.width = 800;
canvas.height = 600;

// Game loop
function update() {
    // Check for ship collision
    if (!ship.exploding) {
        for (let i = 0; i < asteroids.length; i++) {
            if (distBetweenPoints(ship.x, ship.y, asteroids[i].x, asteroids[i].y) < ship.r + asteroids[i].r) {
                explodeShip();
            }
        }
    }

    // Handle rotation
    ship.a += ship.rot;

    // Handle thrust
    if (ship.thrusting) {
        ship.thrust.x += SHIP_THRUST * Math.cos(ship.a) / 60;
        ship.thrust.y -= SHIP_THRUST * Math.sin(ship.a) / 60;
    } else {
        // Apply friction
        ship.thrust.x -= FRICTION * ship.thrust.x / 60;
        ship.thrust.y -= FRICTION * ship.thrust.y / 60;
    }

    // Move ship
    if (!ship.exploding) {
        ship.x += ship.thrust.x;
        ship.y += ship.thrust.y;
    }

    // Handle screen wrapping for ship
    if (ship.x < 0 - ship.r) {
        ship.x = canvas.width + ship.r;
    }
    if (ship.x > canvas.width + ship.r) {
        ship.x = 0 - ship.r;
    }
    if (ship.y < 0 - ship.r) {
        ship.y = canvas.height + ship.r;
    }
    if (ship.y > canvas.height + ship.r) {
        ship.y = 0 - ship.r;
    }

    // Draw space
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw ship
    if (!ship.exploding) {
        drawShip(ship.x, ship.y, ship.a);
    }

    // Handle lasers
    for (let i = ship.lasers.length - 1; i >= 0; i--) {
        const laser = ship.lasers[i];

        // Move laser
        laser.x += laser.xv;
        laser.y += laser.yv;

        // Handle screen wrapping for laser
        if (laser.x < 0) {
            laser.x = canvas.width;
        }
        if (laser.x > canvas.width) {
            laser.x = 0;
        }
        if (laser.y < 0) {
            laser.y = canvas.height;
        }
        if (laser.y > canvas.height) {
            laser.y = 0;
        }

        // Check for collision with asteroids
        for (let j = asteroids.length - 1; j >= 0; j--) {
            const roid = asteroids[j];
            if (distBetweenPoints(laser.x, laser.y, roid.x, roid.y) < roid.r) {
                // Remove laser
                ship.lasers.splice(i, 1);

                // Split asteroid
                if (roid.r > ROID_SIZE / 4) {
                    asteroids.push(newAsteroid(roid.x, roid.y, roid.r / 2));
                    asteroids.push(newAsteroid(roid.x, roid.y, roid.r / 2));
                    score += ROID_PTS_MED;
                } else {
                    score += ROID_PTS_SML;
                }
                asteroids.splice(j, 1);

                // Update high score
                if (score > scoreHigh) {
                    scoreHigh = score;
                }

                break;
            }
        }

        // Remove laser after it has travelled a certain distance
        if (distBetweenPoints(laser.x, laser.y, laser.startX, laser.startY) > LASER_DIST * canvas.width) {
            ship.lasers.splice(i, 1);
        }
    }

    // Draw lasers
    for (const laser of ship.lasers) {
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(laser.x, laser.y, SHIP_SIZE / 15, 0, Math.PI * 2);
        ctx.fill();
    }

    // Move and draw asteroids
    for (let i = 0; i < asteroids.length; i++) {
        const roid = asteroids[i];

        // Move the asteroid
        roid.x += roid.xv;
        roid.y += roid.yv;

        // Handle screen wrapping for asteroid
        if (roid.x < 0 - roid.r) {
            roid.x = canvas.width + roid.r;
        }
        if (roid.x > canvas.width + roid.r) {
            roid.x = 0 - roid.r;
        }
        if (roid.y < 0 - roid.r) {
            roid.y = canvas.height + roid.r;
        }
        if (roid.y > canvas.height + roid.r) {
            roid.y = 0 - roid.r;
        }

        // Draw the asteroid
        drawAsteroid(roid);
    }

    // Draw the score
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.fillText("Score: " + score, 10, 25);

    // Draw the lives
    for (let i = 0; i < lives; i++) {
        drawShip(SHIP_SIZE + i * SHIP_SIZE * 1.2, SHIP_SIZE, 0.5 * Math.PI);
    }

    // Draw the high score
    ctx.textAlign = 'right';
    ctx.fillText("High Score: " + scoreHigh, canvas.width - 10, 25);
    ctx.textAlign = 'left';

    // Game over message
    if (lives <= 0) {
        ctx.fillStyle = 'white';
        ctx.font = '50px Arial';
        ctx.textAlign = 'center';
        ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);
    }

    // Request next frame
    requestAnimationFrame(update);
}

     function createAsteroidBelt() {
         asteroids = [];
         let x, y;
         for (let i = 0; i < ROID_NUM; i++) {
             let attempts = 0;
             do {
                 x = Math.floor(Math.random() * canvas.width);
                 y = Math.floor(Math.random() * canvas.height);
                 attempts++;
            } while (attempts < 50 && distBetweenPoints(ship.x, ship.y, x, y) < ROID_SIZE * 2 + ship.r);
            asteroids.push(newAsteroid(x, y, ROID_SIZE));
        }
    }
function distBetweenPoints(x1, y1, x2, y2) {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

function drawShip(x, y, a) {
    ctx.strokeStyle = 'white';
    ctx.lineWidth = SHIP_SIZE / 20;
    ctx.beginPath();
    ctx.moveTo( // nose of the ship
        x + ship.r * Math.cos(a),
        y - ship.r * Math.sin(a)
    );
    ctx.lineTo( // rear left
        x - ship.r * (Math.cos(a) + Math.sin(a)),
        y + ship.r * (Math.sin(a) - Math.cos(a))
    );
    ctx.lineTo( // rear right
        x - ship.r * (Math.cos(a) - Math.sin(a)),
        y + ship.r * (Math.sin(a) + Math.cos(a))
    );
    ctx.closePath();
    ctx.stroke();
}

function drawAsteroid(roid) {
    ctx.strokeStyle = 'white';
    ctx.lineWidth = SHIP_SIZE / 20;
    ctx.beginPath();
    ctx.moveTo(
        roid.x + roid.r * roid.offs[0] * Math.cos(roid.a),
        roid.y + roid.r * roid.offs[0] * Math.sin(roid.a)
    );
    for (let j = 1; j < roid.vert; j++) {
        ctx.lineTo(
            roid.x + roid.r * roid.offs[j] * Math.cos(roid.a + j * Math.PI * 2 / roid.vert),
            roid.y + roid.r * roid.offs[j] * Math.sin(roid.a + j * Math.PI * 2 / roid.vert)
        );
    }
    ctx.closePath();
    ctx.stroke();
}

function explodeShip() {
    ship.exploding = true;
    // TODO: explosion animation
    lives--;
    if (lives <= 0) {
        // game over
    } else {
        setTimeout(() => {
            newShip();
        }, SHIP_EXPLODE_DUR * 1000);
    }
}

function newAsteroid(x, y, r) {
    const roid = {
        x: x,
        y: y,
        xv: Math.random() * ROID_SPEED / 60 * (Math.random() < 0.5 ? 1 : -1),
        yv: Math.random() * ROID_SPEED / 60 * (Math.random() < 0.5 ? 1 : -1),
        r: r / 2,
        a: Math.random() * Math.PI * 2, // in radians
        vert: Math.floor(Math.random() * (ROID_SIDES + 1) + ROID_SIDES / 2),
        offs: []
    };

    // Create the vertex offsets
    for (let i = 0; i < roid.vert; i++) {
        roid.offs.push(Math.random() * ROID_JAG * 2 + 1 - ROID_JAG);
    }

    return roid;
}

function newGame() {
    lives = GAME_LIVES;
    score = 0;
    scoreHigh = 0;
    newShip();
    createAsteroidBelt();
}

function newShip() {
    ship = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        r: SHIP_SIZE / 2,
        a: 90 / 180 * Math.PI, // angle
        rot: 0,
        thrusting: false,
        thrust: {
            x: 0,
            y: 0
        },
        lasers: [],
        exploding: false,
        explodeTime: 0,
        invincible: true,
        invincibleTime: 0
    };
}

function keyDown(/** @type {KeyboardEvent} */ ev) {
    switch(ev.keyCode) {
        case 32: // spacebar
            shootLaser();
            break;
        case 37: // left arrow
            ship.rot = SHIP_TURN_SPEED / 180 * Math.PI / 60;
            break;
        case 38: // up arrow
            ship.thrusting = true;
            break;
        case 39: // right arrow
            ship.rot = -SHIP_TURN_SPEED / 180 * Math.PI / 60;
            break;
    }
}

function keyUp(/** @type {KeyboardEvent} */ ev) {
    switch(ev.keyCode) {
        case 32: // spacebar
            // allow shooting
            break;
        case 37: // left arrow
            ship.rot = 0;
            break;
        case 38: // up arrow
            ship.thrusting = false;
            break;
        case 39: // right arrow
            ship.rot = 0;
            break;
    }
}

function shootLaser() {
    // Create the laser object
    if (ship.lasers.length < LASER_MAX) {
        const laser = {
            x: ship.x + ship.r * Math.cos(ship.a),
            y: ship.y - ship.r * Math.sin(ship.a),
            xv: LASER_SPEED * Math.cos(ship.a) / 60,
            yv: -LASER_SPEED * Math.sin(ship.a) / 60,
            startX: ship.x,
            startY: ship.y
        };
        ship.lasers.push(laser);
    }
}

update();
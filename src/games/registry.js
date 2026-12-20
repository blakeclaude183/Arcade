// The game registry. To add a game: create src/games/<id>.js exporting
// `default function start(container, api)` and add one entry below. That's it.
//
// Fields: id (stable slug), title, categories (first = primary), description,
// instructions[], controls, rating (seed 0-5), plays (seed popularity), trend (0-100),
// addedAt (ISO date), featured, color, scoring { order: 'desc'|'asc', label },
// art (SVG markup for the 160x100 thumbnail), load (lazy import).

const G = (o) => ({ featured: false, scoring: { order: 'desc', label: 'Score' }, ...o })

export const GAMES = [
  G({
    id: 'neon-serpent', title: 'Neon Serpent', categories: ['classic', 'arcade'],
    description: 'Guide a glowing serpent around the grid, eat energy orbs and grow without biting your own tail.',
    instructions: ['Eat the green orbs to grow and score.', 'Golden orbs are worth 5 and vanish fast.', 'Hitting a wall or yourself ends the run.', 'Speed rises as you grow.'],
    controls: 'Arrow keys / WASD, or swipe', rating: 4.6, plays: 98200, trend: 74, addedAt: '2026-10-02', featured: true, color: '#39ff14',
    art: '<path d="M20 70 H70 V40 H110 V60 H140" stroke="#39ff14" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="140" cy="30" r="6" fill="#facc15"/>',
    load: () => import('./neon-serpent.js'),
  }),
  G({
    id: 'pulse-breaker', title: 'Pulse Breaker', categories: ['arcade', 'classic'],
    description: 'Smash rows of neon bricks with a bouncing pulse. Catch power-ups for multiball and a wider paddle.',
    instructions: ['Keep the ball alive with your paddle.', 'Break every brick to clear the level.', 'Catch falling capsules: W = wide paddle, M = multiball, + = extra life.', 'Where the ball hits the paddle changes its angle.'],
    controls: 'Mouse / touch drag, or ← → keys. Space to launch.', rating: 4.5, plays: 87400, trend: 66, addedAt: '2026-09-15', featured: true, color: '#a855f7',
    art: '<g fill="#a855f7"><rect x="15" y="15" width="28" height="10" rx="2"/><rect x="47" y="15" width="28" height="10" rx="2"/><rect x="79" y="15" width="28" height="10" rx="2"/><rect x="111" y="15" width="28" height="10" rx="2"/></g><g fill="#22d3ee"><rect x="31" y="29" width="28" height="10" rx="2"/><rect x="63" y="29" width="28" height="10" rx="2"/><rect x="95" y="29" width="28" height="10" rx="2"/></g><circle cx="90" cy="62" r="5" fill="#fff"/><rect x="60" y="84" width="40" height="6" rx="3" fill="#39ff14"/>',
    load: () => import('./pulse-breaker.js'),
  }),
  G({
    id: 'star-blaster', title: 'Star Blaster', categories: ['shooting', 'action'],
    description: 'Pilot a neon fighter through endless enemy waves. Grab weapon upgrades and survive as long as you can.',
    instructions: ['Move your ship and shoot down enemies.', 'Your ship fires automatically, so focus on dodging.', 'Collect blue cores to upgrade your guns.', 'Three hits and you\'re scrap.'],
    controls: 'Arrows / WASD or mouse drag to move. Touch: drag. Auto-fire.', rating: 4.7, plays: 112500, trend: 88, addedAt: '2026-11-20', featured: true, color: '#22d3ee',
    art: '<path d="M80 80 L95 60 L80 66 L65 60 Z" fill="#22d3ee"/><rect x="78" y="30" width="4" height="20" fill="#39ff14"/><path d="M40 20 l8 8 l8 -8 l-8 4z M110 25 l8 8 l8 -8 l-8 4z" fill="#f43f5e"/>',
    load: () => import('./star-blaster.js'),
  }),
  G({
    id: 'rock-storm', title: 'Rock Storm', categories: ['shooting', 'arcade', 'classic'],
    description: 'Drift through a field of tumbling space rocks with inertia-based flight. Split them into smaller pieces until the sector is clear.',
    instructions: ['Rotate and thrust to fly; your ship keeps drifting.', 'Shoot rocks to split them into smaller ones.', 'Screen edges wrap around.', 'Clear every rock to advance a wave.'],
    controls: '← → rotate, ↑ thrust, Space fire. Touch: on-screen buttons.', rating: 4.4, plays: 64300, trend: 51, addedAt: '2026-08-11', color: '#fb923c',
    art: '<path d="M30 30 l15 -8 l14 6 l2 14 l-12 10 l-16 -4 z" fill="none" stroke="#fb923c" stroke-width="3"/><path d="M110 55 l12 -6 l12 6 l0 12 l-14 6 l-10 -8 z" fill="none" stroke="#fb923c" stroke-width="3"/><path d="M80 50 l10 25 l-10 -6 l-10 6 z" fill="none" stroke="#22d3ee" stroke-width="3"/>',
    load: () => import('./rock-storm.js'),
  }),
  G({
    id: 'neon-highway', title: 'Neon Highway', categories: ['racing', 'action'],
    description: 'Weave through traffic at ever-increasing speed on a synthwave highway. Grab boost cells to blast ahead.',
    instructions: ['Switch lanes to dodge cars.', 'Green cells add boost and points.', 'Your speed keeps climbing.', 'One crash ends the run. Distance is your score.'],
    controls: '← → or A/D to change lanes. Touch: tap left/right half.', rating: 4.5, plays: 91000, trend: 81, addedAt: '2026-11-05', featured: true, color: '#facc15',
    art: '<path d="M60 100 L75 10 M100 100 L85 10" stroke="#a855f7" stroke-width="2"/><path d="M80 95 v-8 M80 75 v-8 M80 55 v-6 M80 38 v-5" stroke="#facc15" stroke-width="2"/><rect x="62" y="70" width="12" height="20" rx="3" fill="#22d3ee"/><rect x="86" y="40" width="9" height="14" rx="2" fill="#f43f5e"/>',
    load: () => import('./neon-highway.js'),
  }),
  G({
    id: 'orbit-dodge', title: 'Orbit Dodge', categories: ['action', 'casual'],
    description: 'You orbit a core while hostile shards rain in from every side. Flip direction at the perfect moment to survive.',
    instructions: ['Your dot orbits the center automatically.', 'Tap / press to reverse direction.', 'Hold to switch to the inner ring.', 'Collect stars for bonus points. Survive!'],
    controls: 'Space / click / tap to reverse. Hold Shift or long-press for inner ring.', rating: 4.3, plays: 45800, trend: 70, addedAt: '2026-12-01', color: '#f43f5e',
    art: '<circle cx="80" cy="50" r="30" fill="none" stroke="#25253d" stroke-width="3"/><circle cx="80" cy="50" r="8" fill="#a855f7"/><circle cx="110" cy="50" r="5" fill="#22d3ee"/><path d="M30 15 l10 6 M140 85 l-10 -6 M130 12 l-6 8" stroke="#f43f5e" stroke-width="4" stroke-linecap="round"/>',
    load: () => import('./orbit-dodge.js'),
  }),
  G({
    id: 'gravity-flip', title: 'Gravity Flip', categories: ['platformer', 'action'],
    description: 'Run through a neon tunnel by flipping gravity between floor and ceiling. Spikes everywhere. Timing is everything.',
    instructions: ['You run forward automatically.', 'Flip gravity to switch between floor and ceiling.', 'Avoid the spikes and gaps.', 'Distance = score. It gets faster.'],
    controls: 'Space / ↑ / click / tap to flip gravity', rating: 4.4, plays: 58700, trend: 77, addedAt: '2026-12-08', color: '#84cc16',
    art: '<rect x="0" y="0" width="160" height="12" fill="#84cc16"/><rect x="0" y="88" width="160" height="12" fill="#84cc16"/><rect x="50" y="68" width="16" height="20" fill="#22d3ee"/><path d="M95 88 l8 -14 l8 14 z M120 12 l8 14 l8 -14 z" fill="#f43f5e"/>',
    load: () => import('./gravity-flip.js'),
  }),
  G({
    id: 'sky-hopper', title: 'Sky Hopper', categories: ['platformer', 'casual'],
    description: 'Bounce ever upward across floating neon platforms. Springs launch you high; crumbling platforms do not forgive.',
    instructions: ['You bounce automatically when landing on a platform.', 'Steer left and right; screen edges wrap.', 'Purple platforms move, red ones crumble, springs launch you.', 'Height is your score. Don\'t fall!'],
    controls: '← → / A D, or tilt by touching left/right side', rating: 4.5, plays: 76200, trend: 69, addedAt: '2026-10-21', color: '#39ff14',
    art: '<rect x="20" y="80" width="36" height="6" rx="3" fill="#39ff14"/><rect x="90" y="58" width="36" height="6" rx="3" fill="#a855f7"/><rect x="40" y="32" width="36" height="6" rx="3" fill="#39ff14"/><rect x="100" y="12" width="36" height="6" rx="3" fill="#f43f5e"/><circle cx="62" cy="50" r="8" fill="#22d3ee"/>',
    load: () => import('./sky-hopper.js'),
  }),
  G({
    id: 'merge-grid', title: 'Merge Grid', categories: ['puzzle', 'brain'],
    description: 'Slide glowing tiles around a 4×4 grid. Matching numbers fuse and double. How high can you climb?',
    instructions: ['Every move slides all tiles in one direction.', 'Two equal tiles that collide merge into their sum.', 'A new tile appears after every move.', 'No moves left = game over.'],
    controls: 'Arrow keys / WASD, or swipe', rating: 4.6, plays: 102300, trend: 63, addedAt: '2026-07-30', color: '#22d3ee',
    art: '<g font-family="sans-serif" font-weight="bold" font-size="16" text-anchor="middle"><rect x="40" y="10" width="38" height="38" rx="5" fill="#22d3ee"/><text x="59" y="35" fill="#07070f">8</text><rect x="82" y="10" width="38" height="38" rx="5" fill="#a855f7"/><text x="101" y="35" fill="#fff">64</text><rect x="40" y="52" width="38" height="38" rx="5" fill="#25253d"/><rect x="82" y="52" width="38" height="38" rx="5" fill="#39ff14"/><text x="101" y="77" fill="#07070f">2</text></g>',
    load: () => import('./merge-grid.js'),
  }),
  G({
    id: 'light-grid', title: 'Light Grid', categories: ['puzzle', 'brain'],
    description: 'Tap a cell to toggle it and its neighbors. Turn every light off in as few moves as possible.',
    instructions: ['Clicking a cell flips it and the 4 cells around it.', 'Turn the whole board dark to win the level.', 'Fewer moves = more points.', 'Levels get bigger as you go.'],
    controls: 'Click / tap cells', rating: 4.2, plays: 33100, trend: 42, addedAt: '2026-11-28', color: '#facc15',
    art: '<g><rect x="40" y="10" width="24" height="24" rx="4" fill="#facc15"/><rect x="68" y="10" width="24" height="24" rx="4" fill="#25253d"/><rect x="96" y="10" width="24" height="24" rx="4" fill="#facc15"/><rect x="40" y="38" width="24" height="24" rx="4" fill="#25253d"/><rect x="68" y="38" width="24" height="24" rx="4" fill="#facc15"/><rect x="96" y="38" width="24" height="24" rx="4" fill="#25253d"/><rect x="40" y="66" width="24" height="24" rx="4" fill="#facc15"/><rect x="68" y="66" width="24" height="24" rx="4" fill="#25253d"/><rect x="96" y="66" width="24" height="24" rx="4" fill="#facc15"/></g>',
    load: () => import('./light-grid.js'),
  }),
  G({
    id: 'mine-field', title: 'Mine Field', categories: ['classic', 'puzzle', 'brain'],
    description: 'Clear a grid without detonating hidden mines. Numbers tell you how many mines touch each cell.',
    instructions: ['Click to reveal a cell. Your first click is always safe.', 'Numbers show how many mines are adjacent.', 'Right-click (or toggle Flag mode) to flag a mine.', 'Reveal every safe cell to win. Faster time = better.'],
    controls: 'Left click reveal, right click flag. Touch: use the Flag toggle.', rating: 4.3, plays: 54000, trend: 38, addedAt: '2026-06-18', color: '#38bdf8', scoring: { order: 'asc', label: 'Time (s)' },
    art: '<g font-family="sans-serif" font-weight="bold" font-size="14" text-anchor="middle"><rect x="40" y="12" width="24" height="24" fill="#161628" stroke="#25253d"/><text x="52" y="29" fill="#22d3ee">1</text><rect x="68" y="12" width="24" height="24" fill="#161628" stroke="#25253d"/><text x="80" y="29" fill="#39ff14">2</text><rect x="96" y="12" width="24" height="24" fill="#38bdf8"/><rect x="40" y="40" width="24" height="24" fill="#38bdf8"/><rect x="68" y="40" width="24" height="24" fill="#161628" stroke="#25253d"/><circle cx="80" cy="52" r="6" fill="#f43f5e"/><rect x="96" y="40" width="24" height="24" fill="#38bdf8"/></g>',
    load: () => import('./mine-field.js'),
  }),
  G({
    id: 'reversi', title: 'Flip Field', categories: ['strategy', 'classic'],
    description: 'A neon take on the classic disc-flipping board game. Trap your opponent\'s pieces between yours and own the board.',
    instructions: ['Place a disc so it sandwiches enemy discs in a line.', 'All sandwiched discs flip to your color.', 'If you have no legal move, your turn is skipped.', 'Most discs when the board fills wins.'],
    controls: 'Click / tap a highlighted square', rating: 4.4, plays: 39800, trend: 35, addedAt: '2026-07-04', color: '#818cf8',
    art: '<rect x="40" y="10" width="80" height="80" fill="#0f2a1f" stroke="#25253d"/><circle cx="70" cy="40" r="9" fill="#22d3ee"/><circle cx="90" cy="60" r="9" fill="#22d3ee"/><circle cx="90" cy="40" r="9" fill="#a855f7"/><circle cx="70" cy="60" r="9" fill="#a855f7"/>',
    load: () => import('./reversi.js'),
  }),
  G({
    id: 'four-glow', title: 'Four Glow', categories: ['strategy', 'multiplayer'],
    description: 'Drop glowing discs into a 7-column grid and line up four in a row. Battle the CPU or a friend.',
    instructions: ['Players take turns dropping a disc into a column.', 'Discs fall to the lowest empty slot.', 'First to connect four horizontally, vertically or diagonally wins.', 'Choose CPU or 2-player before starting.'],
    controls: 'Click / tap a column, or ← → and Enter', rating: 4.5, plays: 61200, trend: 58, addedAt: '2026-09-02', color: '#ec4899',
    art: '<rect x="35" y="15" width="90" height="75" rx="6" fill="#161628"/><g><circle cx="50" cy="78" r="7" fill="#ec4899"/><circle cx="68" cy="78" r="7" fill="#22d3ee"/><circle cx="68" cy="60" r="7" fill="#ec4899"/><circle cx="86" cy="78" r="7" fill="#22d3ee"/><circle cx="86" cy="60" r="7" fill="#22d3ee"/><circle cx="86" cy="42" r="7" fill="#ec4899"/><circle cx="104" cy="78" r="7" fill="#ec4899"/></g>',
    load: () => import('./four-glow.js'),
  }),
  G({
    id: 'pong-duel', title: 'Paddle Duel', categories: ['multiplayer', 'sports', 'classic'],
    description: 'The original bat-and-ball duel with a neon glow. Play the CPU or grab a friend for local head-to-head.',
    instructions: ['Hit the ball past your opponent\'s paddle to score.', 'The ball speeds up with every hit.', 'First to 7 wins.', 'Your score vs CPU counts for the leaderboard.'],
    controls: 'P1: W/S or mouse/touch. P2: ↑/↓', rating: 4.2, plays: 70500, trend: 47, addedAt: '2026-05-22', color: '#f472b6',
    art: '<rect x="20" y="30" width="6" height="30" fill="#22d3ee"/><rect x="134" y="45" width="6" height="30" fill="#f472b6"/><circle cx="90" cy="40" r="5" fill="#fff"/><path d="M80 5 v90" stroke="#25253d" stroke-width="3" stroke-dasharray="6 6"/>',
    load: () => import('./pong-duel.js'),
  }),
  G({
    id: 'hoop-shot', title: 'Hoop Shot', categories: ['sports', 'casual'],
    description: 'Drag, aim and release to sink baskets before the clock runs out. Swishes and streaks score big.',
    instructions: ['Drag back from the ball to aim, release to shoot.', 'A clean swish is worth extra.', 'Make consecutive shots to build a streak multiplier.', 'The hoop moves after 10 points. 60 seconds on the clock.'],
    controls: 'Mouse / touch drag and release', rating: 4.4, plays: 49600, trend: 72, addedAt: '2026-12-12', color: '#f97316',
    art: '<rect x="100" y="15" width="40" height="28" fill="none" stroke="#e5e7f0" stroke-width="2"/><path d="M105 40 h30" stroke="#f97316" stroke-width="4"/><path d="M107 42 l5 14 h16 l5 -14" fill="none" stroke="#e5e7f0" stroke-width="1.5"/><circle cx="40" cy="70" r="12" fill="#f97316"/><path d="M48 60 Q80 0 115 35" fill="none" stroke="#22d3ee" stroke-dasharray="4 4" stroke-width="2"/>',
    load: () => import('./hoop-shot.js'),
  }),
  G({
    id: 'moon-lander', title: 'Moon Lander', categories: ['simulation', 'classic'],
    description: 'Land a fragile capsule on a jagged moon using real thrust and gravity. Manage fuel and touch down gently.',
    instructions: ['Gravity always pulls you down.', 'Thrust pushes you in the direction you\'re facing.', 'Land on a green pad slowly and upright.', 'Leftover fuel and pad multipliers add to your score.'],
    controls: '↑ / W thrust, ← → rotate. Touch: on-screen buttons.', rating: 4.3, plays: 42200, trend: 44, addedAt: '2026-08-27', color: '#14b8a6',
    art: '<path d="M0 90 L25 70 L45 80 L60 80 L80 55 L100 75 L120 75 L140 60 L160 85 V100 H0Z" fill="#161628" stroke="#14b8a6" stroke-width="2"/><path d="M45 80 h15 M100 75 h20" stroke="#39ff14" stroke-width="4"/><path d="M90 20 l8 14 h-16z" fill="#e5e7f0"/><path d="M86 36 l4 8 l4 -8" fill="#fb923c"/>',
    load: () => import('./moon-lander.js'),
  }),
  G({
    id: 'dark-maze', title: 'Dark Maze', categories: ['horror', 'adventure'],
    description: 'You wake in a pitch-black maze with a dying flashlight. Find the exit before the thing that hunts you does.',
    instructions: ['Only your flashlight cone reveals the maze.', 'Find the glowing exit door to descend deeper.', 'Batteries recharge your light. Darkness slows you.', 'The stalker gets faster every floor. If it catches you, it\'s over.'],
    controls: 'Arrow keys / WASD. Touch: on-screen D-pad.', rating: 4.6, plays: 53800, trend: 90, addedAt: '2026-12-15', featured: true, color: '#64748b',
    art: '<rect width="160" height="100" fill="#000"/><circle cx="70" cy="55" r="34" fill="url(#lg)"/><defs><radialGradient id="lg"><stop offset="0" stop-color="#facc15" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><circle cx="70" cy="55" r="5" fill="#facc15"/><circle cx="128" cy="30" r="2" fill="#f43f5e"/><circle cx="136" cy="30" r="2" fill="#f43f5e"/>',
    load: () => import('./dark-maze.js'),
  }),
  G({
    id: 'dungeon-dash', title: 'Dungeon Dash', categories: ['adventure', 'strategy'],
    description: 'A bite-sized turn-based dungeon crawl. Every step you take, the monsters take one too. Grab the key, reach the stairs.',
    instructions: ['Move one tile per turn; enemies move after you.', 'Walk into an enemy to attack it.', 'Grab the key to unlock the stairs, then descend.', 'Potions heal, gold scores. How deep can you go?'],
    controls: 'Arrow keys / WASD. Touch: on-screen D-pad or tap adjacent tile.', rating: 4.5, plays: 47300, trend: 61, addedAt: '2026-11-12', color: '#fb923c',
    art: '<g fill="#161628" stroke="#25253d"><rect x="30" y="15" width="100" height="70"/></g><rect x="45" y="55" width="12" height="12" fill="#22d3ee"/><rect x="95" y="30" width="12" height="12" fill="#f43f5e"/><rect x="110" y="65" width="12" height="12" fill="#facc15"/>',
    load: () => import('./dungeon-dash.js'),
  }),
  G({
    id: 'memory-match', title: 'Memory Match', categories: ['brain', 'casual'],
    description: 'Flip cards, remember symbols and match every pair. Fewer flips and faster time mean a higher score.',
    instructions: ['Flip two cards per turn.', 'Matching pairs stay face up.', 'Clear the board to finish the level.', 'Score is based on moves and time.'],
    controls: 'Click / tap cards', rating: 4.3, plays: 57200, trend: 40, addedAt: '2026-06-30', color: '#e879f9',
    art: '<rect x="30" y="20" width="28" height="38" rx="4" fill="#e879f9"/><rect x="66" y="20" width="28" height="38" rx="4" fill="#161628" stroke="#e879f9"/><text x="80" y="45" font-size="18" text-anchor="middle" fill="#e879f9">★</text><rect x="102" y="20" width="28" height="38" rx="4" fill="#161628" stroke="#e879f9"/><text x="116" y="45" font-size="18" text-anchor="middle" fill="#e879f9">★</text>',
    load: () => import('./memory-match.js'),
  }),
  G({
    id: 'pattern-echo', title: 'Pattern Echo', categories: ['brain', 'classic'],
    description: 'Watch the pads light up, then echo the sequence back. Each round adds one more step.',
    instructions: ['Watch the sequence of glowing pads.', 'Repeat it by tapping the pads in the same order.', 'Each round adds a step.', 'One mistake and it\'s over.'],
    controls: 'Click / tap pads, or keys 1-4', rating: 4.1, plays: 30900, trend: 33, addedAt: '2026-10-10', color: '#a855f7',
    art: '<path d="M80 50 L80 10 A40 40 0 0 1 120 50 Z" fill="#22d3ee"/><path d="M80 50 L120 50 A40 40 0 0 1 80 90 Z" fill="#39ff14" opacity=".5"/><path d="M80 50 L80 90 A40 40 0 0 1 40 50 Z" fill="#a855f7" opacity=".5"/><path d="M80 50 L40 50 A40 40 0 0 1 80 10 Z" fill="#f472b6" opacity=".5"/>',
    load: () => import('./pattern-echo.js'),
  }),
  G({
    id: 'quick-math', title: 'Quick Math', categories: ['brain'],
    description: 'Answer as many arithmetic problems as you can in 60 seconds. Streaks add time and multiply your score.',
    instructions: ['Pick the correct answer from four choices.', 'Correct answers add points and +1 second.', 'Wrong answers cost 3 seconds and break your streak.', 'Problems get harder as your score climbs.'],
    controls: 'Click / tap an answer, or keys 1-4', rating: 4.0, plays: 28400, trend: 30, addedAt: '2026-12-03', color: '#e879f9',
    art: '<text x="80" y="45" font-family="sans-serif" font-weight="bold" font-size="26" text-anchor="middle" fill="#e879f9">7 × 8</text><g font-family="sans-serif" font-size="12" text-anchor="middle"><rect x="30" y="60" width="44" height="20" rx="4" fill="#161628" stroke="#25253d"/><text x="52" y="74" fill="#e5e7f0">54</text><rect x="86" y="60" width="44" height="20" rx="4" fill="#39ff14"/><text x="108" y="74" fill="#07070f">56</text></g>',
    load: () => import('./quick-math.js'),
  }),
  G({
    id: 'stack-tower', title: 'Stack Tower', categories: ['casual', 'arcade'],
    description: 'Drop sliding blocks onto your tower. Overhang gets sliced off, so each block gets smaller. Nail perfects to grow back.',
    instructions: ['A block slides back and forth above your tower.', 'Tap to drop it.', 'Whatever hangs over the edge is cut off.', 'Perfect drops keep the full width. Miss entirely and it\'s over.'],
    controls: 'Space / click / tap', rating: 4.4, plays: 68900, trend: 65, addedAt: '2026-09-25', color: '#39ff14',
    art: '<rect x="50" y="80" width="60" height="12" fill="#22d3ee"/><rect x="52" y="66" width="56" height="12" fill="#818cf8"/><rect x="56" y="52" width="50" height="12" fill="#a855f7"/><rect x="60" y="38" width="44" height="12" fill="#e879f9"/><rect x="85" y="20" width="44" height="12" fill="#39ff14"/>',
    load: () => import('./stack-tower.js'),
  }),
  G({
    id: 'whack-glitch', title: 'Whack-a-Glitch', categories: ['casual', 'action'],
    description: 'Glitches pop out of the grid. Zap them before they vanish but don\'t hit the friendly bots.',
    instructions: ['Tap red glitches as they appear for points.', 'Gold glitches are worth triple.', 'Don\'t tap the green friendly bots: -1 life.', 'Missing a glitch costs a life. 3 lives.'],
    controls: 'Click / tap, or numpad / keys Q-W-E A-S-D Z-X-C', rating: 4.2, plays: 36700, trend: 55, addedAt: '2026-11-30', color: '#f43f5e',
    art: '<g fill="#161628" stroke="#25253d"><rect x="30" y="15" width="30" height="30" rx="6"/><rect x="65" y="15" width="30" height="30" rx="6"/><rect x="100" y="15" width="30" height="30" rx="6"/><rect x="30" y="52" width="30" height="30" rx="6"/><rect x="65" y="52" width="30" height="30" rx="6"/><rect x="100" y="52" width="30" height="30" rx="6"/></g><rect x="70" y="20" width="20" height="20" rx="4" fill="#f43f5e"/><rect x="35" y="57" width="20" height="20" rx="4" fill="#39ff14"/>',
    load: () => import('./whack-glitch.js'),
  }),
]

export const gameById = Object.fromEntries(GAMES.map((g) => [g.id, g]))
export const gamesInCategory = (cat) => GAMES.filter((g) => g.categories.includes(cat))

// Deterministic "game of the day" so everyone sees the same pick on a given date.
export function dailyGame(date = new Date()) {
  const key = date.getFullYear() * 1000 + Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000)
  return GAMES[(key * 2654435761 >>> 0) % GAMES.length]
}

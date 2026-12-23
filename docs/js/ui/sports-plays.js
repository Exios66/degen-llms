/**
 * What the players do while a game is watched. Each sport is told which result
 * comes next and how long it has to get there, and acts it out in a PlayWorld.
 * Home attacks the left end and the visitors the right, as in sports-art.js.
 */
import { clamp } from "./sports-world.js";

const MIDDLE = 22.5;
const way = (side) => (side === 0 ? -1 : 1);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (list, spot) => list.reduce((best, p) => (distance(p, spot) < distance(best, spot) ? p : best));

/** Send a player somewhere so that they arrive after `seconds`. */
function run(player, x, y, seconds) {
  player.tx = clamp(x, 1.5, 98.5);
  player.ty = clamp(y, 1, 44.6);
  player.pace = Math.max(7, (Math.hypot(player.tx - player.x, player.ty - player.y) / Math.max(0.12, seconds)) * 1.25);
}

/** Which side has the turn between two frames of a game played in possessions. */
const turnOf = (frame, next) => (next.used && frame.used && next.used[1] > frame.used[1] ? 1 : 0);

/* ── Football ───────────────────────────────────────────────────────────── */

function gridiron(stage) {
  const { rng } = stage;
  const LINE = [-7.6, -3.8, 0, 3.8, 7.6];
  const squads = [0, 1].map((side) => Array.from({ length: 11 }, (_, i) => stage.add(side, 50 - way(side) * (3 + (i % 4) * 4), 5 + i * 3.5)));
  let spot = 50;

  function lineUp(side, from, points, seconds) {
    const d = way(side);
    const [offense, defense] = [squads[side], squads[1 - side]];
    stage.clear();
    stage.marker = from;
    stage.toGo = d * 8.2;
    const place = (p, x, y) => run(p, x, y, seconds);
    LINE.forEach((y, i) => place(offense[i], from - d * 1.3, MIDDLE + y));
    place(offense[5], from - d * (points === 3 ? 7 : 4.5), MIDDLE);
    place(offense[6], from - d * 8, MIDDLE + 3.5);
    [6, 39, 12, 34].forEach((y, i) => place(offense[7 + i], from - d * 1.6, y));
    [-5.6, -1.9, 1.9, 5.6].forEach((y, i) => place(defense[i], from + d * 1.4, MIDDLE + y));
    [-7, 0, 7].forEach((y, i) => place(defense[4 + i], from + d * 6, MIDDLE + y));
    [7, 38].forEach((y, i) => place(defense[7 + i], from + d * 5, y));
    [14, 31].forEach((y, i) => place(defense[9 + i], from + d * 13, y));
    stage.ball.holder = null;
    stage.send({ x: from, y: MIDDLE, z: 0.3 }, seconds * 0.8, 1);
  }

  function snap(side, from, points, left) {
    const d = way(side);
    const goal = d < 0 ? 9 : 91;
    const [offense, defense] = [squads[side], squads[1 - side]];
    const passer = offense[5];
    for (const p of [...offense, ...defense]) p.pose = null;
    stage.send(passer, 0.12);
    LINE.forEach((y, i) => run(offense[i], from + d * 0.6, MIDDLE + y * 1.1, left));
    defense.slice(0, 4).forEach((p, i) => run(p, from - d * 1.6, MIDDLE - 5 + i * 3.4, left));
    if (points === 3) {
      stage.after(left * 0.2, () => stage.send({ x: goal + d * 7, y: MIDDLE + (rng() - 0.5) * 5, z: 9 }, left * 0.7, 5));
      return;
    }
    const passing = rng() < 0.6;
    const gain = points ? Math.abs(goal + d * 4.5 - from) : passing ? 7 + rng() * 16 : 3 + rng() * 8;
    const receiver = passing ? offense[7 + Math.floor(rng() * 4)] : offense[6];
    const stop = { x: clamp(from + d * gain, points ? 3 : 13, points ? 97 : 87), y: passing ? clamp(receiver.y + (rng() - 0.5) * 12, 5, 40) : MIDDLE + (rng() - 0.5) * 16 };
    if (passing) {
      run(passer, from - d * 8, MIDDLE + 1, left * 0.35);
      offense.slice(7).forEach((p) => run(p, p === receiver ? stop.x : from + d * (6 + rng() * 14), p === receiver ? stop.y : p.y + (rng() - 0.5) * 8, left * 0.85));
      stage.after(left * 0.4, () => { passer.pose = "reach"; stage.send(receiver, left * 0.4, 5 + gain * 0.12); });
      stage.after(left * 0.68, () => { receiver.pose = "reach"; });
      stage.after(left * 0.86, () => { receiver.pose = null; });
    } else {
      stage.after(left * 0.12, () => stage.send(receiver, 0.12));
      run(receiver, stop.x, stop.y, left * 0.9);
      offense.slice(7).forEach((p) => run(p, from + d * 6, p.y, left * 0.7));
    }
    // The defence gives chase, and only gets there when nobody scores.
    defense.slice(4).forEach((p, i) => run(p, stop.x - d * ((points ? 6 : 1.6) + (i % 3)), stop.y + (i - 3) * (points ? 2.4 : 1.1), left * (points ? 1.05 : 0.95)));
    if (!points) stage.after(left * 0.93, () => { receiver.pose = "down"; nearest(defense.slice(4), receiver).pose = "dive"; });
    spot = points ? 50 : stop.x;
  }

  /** One turn with the ball: line up, get set, play. */
  function drive(side, points, seconds) {
    const d = way(side);
    const goal = d < 0 ? 9 : 91;
    const from = points >= 6 ? goal - d * (12 + rng() * 14) : points ? goal - d * (18 + rng() * 8) : clamp(spot, 26, 74);
    lineUp(side, from, points, seconds * 0.26);
    stage.after(seconds * 0.3, () => { for (const p of [...squads[0], ...squads[1]]) p.pose = "ready"; });
    stage.after(seconds * 0.36, () => snap(side, from, points, seconds * 0.64));
  }

  return {
    play(frame, next, seconds, { hold }) {
      const wait = hold;
      stage.after(wait, () => drive(turnOf(frame, next), next.points ?? 0, seconds - wait));
    },
    score(side) {
      stage.marker = null;
      const near = squads[side].filter((p) => distance(p, stage.ball) < 26);
      for (const p of near.length ? near : squads[side].slice(6)) p.pose = "cheer";
    },
    overtime: 6,
  };
}

/* ── Basketball ─────────────────────────────────────────────────────────── */

function court(stage) {
  const { rng } = stage;
  const SPOTS = [[29, 0], [20, -15], [20, 15], [7, -17], [9, 7]];
  const squads = [0, 1].map((side) => SPOTS.map((_, i) => stage.add(side, 50 - way(side) * (4 + i * 3), 8 + i * 7)));
  let side = 1;
  let ready = 0;
  let passAt = 0;
  let shooting = false;

  function bringUp(next, seconds) {
    side = next;
    shooting = false;
    const d = way(side);
    const hoop = d < 0 ? 5.6 : 94.4;
    squads[side].forEach((p, i) => run(p, hoop - d * SPOTS[i][0], MIDDLE + SPOTS[i][1], seconds * (0.85 + rng() * 0.2)));
    squads[1 - side].forEach((p, i) => run(p, hoop - d * SPOTS[i][0] * 0.72, MIDDLE + SPOTS[i][1] * 0.72, seconds * 0.9));
    ready = stage.clock + seconds;
    passAt = ready;
    stage.follow.x = null;
    stage.follow.zoom = 1;
  }

  function shoot() {
    const shooter = stage.ball.holder ?? squads[side][0];
    const d = way(side);
    const hoop = { x: d < 0 ? 5.6 : 94.4, y: MIDDLE, z: 11.4 };
    shooting = true;
    stage.follow.zoom = 1.18;
    shooter.pose = "reach";
    stage.send(hoop, 0.62, 3 + distance(shooter, hoop) * 0.14, () => {
      stage.cheer = Math.max(stage.cheer, 0.35);
      shooter.pose = null;
      stage.send({ x: hoop.x, y: hoop.y + 0.6, z: 0.4 }, 0.26, 0, () => {
        const taker = nearest(squads[1 - side], stage.ball);
        stage.send(taker, 0.2);
        bringUp(1 - side, 1.25);
      });
    });
  }

  stage.onStep = () => {
    if (shooting || stage.ball.flight || !squads[side].some((p) => p === stage.ball.holder)) return;
    if (stage.clock < passAt || stage.clock < ready) return;
    passAt = stage.clock + 0.55 + rng() * 0.5;
    const others = squads[side].filter((p) => p !== stage.ball.holder);
    stage.send(others[Math.floor(rng() * others.length)], 0.32, 0.8);
    const cutter = squads[side][Math.floor(rng() * 5)];
    run(cutter, clamp(cutter.tx + (rng() - 0.5) * 7, 7, 93), clamp(cutter.ty + (rng() - 0.5) * 7, 4, 41), 0.6);
  };
  stage.give(squads[1][0]);
  bringUp(1, 1.2);

  return {
    /** Baskets come faster than anyone could run them; the floor shows the ones it has time for. */
    play(frame) {
      if (shooting || stage.clock < ready || frame.side == null) return;
      if (frame.side === side) shoot();
      else if (stage.clock > ready + 1.6) { stage.send(nearest(squads[1 - side], stage.ball), 0.25); bringUp(1 - side, 1.25); }
    },
    score() {},
    overtime: 0,
  };
}

/* ── Soccer and hockey ──────────────────────────────────────────────────── */

const SHAPES = {
  Soccer: { keep: 5, goal: 1.2, mouth: 4.5, field: [[-24, -15], [-27, -5], [-27, 5], [-24, 15], [-8, -11], [-11, 0], [-8, 11], [9, -14], [13, 0], [9, 14]], reach: 24, carry: 9 },
  NHL: { keep: 10.5, goal: 6.6, mouth: 2.4, field: [[-15, -8], [-15, 8], [5, -13], [9, 0], [5, 13]], reach: 20, carry: 15 },
};

function openPlay(stage, sport) {
  const { rng, ball } = stage;
  const shape = SHAPES[sport];
  const keepers = [0, 1].map((side) => stage.add(side, side ? shape.keep : 100 - shape.keep, MIDDLE, { keeper: true }));
  const squads = [0, 1].map((side) => shape.field.map(([x, y]) => stage.add(side, 50 - way(side) * 6 + way(side) * x * 0.7, MIDDLE + y)));
  let holding = 1;
  let nextTouch = 0;
  let shapeAt = 0;
  let paused = 0;
  let scorer = null;
  let shotAt = Infinity;
  const mouthOf = (side) => (way(side) < 0 ? shape.goal : 100 - shape.goal);

  function settle() {
    [0, 1].forEach((side) => {
      const d = way(side);
      const base = clamp(ball.x + (side === holding ? -d * 3 : -d * 9), 24, 76);
      squads[side].forEach((p, i) => {
        if (p === ball.holder || p === ball.flight?.to) return;
        const [dx, dy] = shape.field[i];
        run(p, base + d * dx + (rng() - 0.5) * 5, MIDDLE + dy * 1.05 + (ball.y - MIDDLE) * 0.3 + (rng() - 0.5) * 5, 0.9);
        p.pace = Math.min(p.pace, 24);
      });
      const own = side ? shape.keep : 100 - shape.keep;
      run(keepers[side], own, MIDDLE + clamp((ball.y - MIDDLE) * 0.22, -shape.mouth, shape.mouth), 0.5);
      // Somebody always closes the ball down.
      if (side !== holding) { const presser = nearest(squads[side], ball); run(presser, ball.x + way(holding) * 3, ball.y + 1, 0.7); }
    });
  }

  function touch() {
    const d = way(holding);
    const mates = squads[holding].filter((p) => p !== ball.holder);
    if (scorer == null && rng() < 0.2) {
      holding = 1 - holding;
      stage.send(nearest(squads[holding], ball), 0.25);
    } else if (scorer == null && rng() < 0.16 && Math.abs(mouthOf(holding) - ball.x) < 34) {
      const keeper = keepers[1 - holding];
      run(keeper, keeper.x, MIDDLE + (rng() - 0.5) * shape.mouth, 0.3);
      stage.send(keeper, 0.45, 0.6, () => {
        stage.cheer = Math.max(stage.cheer, 0.4);
        holding = 1 - holding;
        nextTouch = stage.clock + 0.5;
      });
    } else {
      const open = mates.filter((p) => (p.x - ball.x) * d > -14);
      const to = (open.length ? open : mates)[Math.floor(rng() * (open.length || mates.length))];
      stage.send(to, clamp(distance(to, ball) / 42, 0.22, 0.75), sport === "Soccer" ? 0.8 : 0.1);
    }
    nextTouch = stage.clock + 0.7 + rng() * 0.6;
  }

  function shoot() {
    shotAt = Infinity;
    const x = mouthOf(scorer);
    const y = MIDDLE + (rng() < 0.5 ? -1 : 1) * shape.mouth * 0.75;
    run(keepers[1 - scorer], x < 50 ? shape.keep - 1 : 101 - shape.keep, 2 * MIDDLE - y, 0.4);
    stage.send({ x, y, z: 1.4 }, 0.42, sport === "Soccer" ? 1.4 : 0.5);
    nextTouch = Infinity;
  }

  function kickOff(side) {
    stage.clear();
    paused = 0;
    scorer = null;
    [0, 1].forEach((s) => squads[s].forEach((p, i) => run(p, 50 - way(s) * (6 + Math.max(0, 10 - shape.field[i][0]) * 0.9), MIDDLE + shape.field[i][1], 0.6)));
    stage.send(nearest(squads[side], { x: 50, y: MIDDLE }), 0.5, 2);
    holding = side;
    nextTouch = stage.clock + 0.8;
  }

  stage.onStep = () => {
    if (paused) return;
    if (stage.clock >= shotAt) { shoot(); return; }
    if (stage.clock >= shapeAt) { settle(); shapeAt = stage.clock + 0.5; }
    const { holder } = ball;
    if (!holder) return;
    if (!keepers.includes(holder)) {
      const d = way(holding);
      const target = mouthOf(holding) - d * (scorer == null ? 26 : 13);
      const forward = (target - holder.x) * d > 0 ? d * shape.carry : 0;
      run(holder, holder.x + forward, holder.y + (MIDDLE - holder.y) * 0.3, 0.8);
      holder.pace = Math.min(holder.pace, 26);
    }
    if (stage.clock >= nextTouch) touch();
  };
  kickOff(1);

  return {
    /** @param {number} until seconds to the next goal, and `goal` who gets it */
    play(frame, next, seconds, { goal, until, hold }) {
      if (frame.big) { stage.after(hold, () => kickOff(1 - frame.side)); return; }
      if (goal == null || until > 1.7 || paused || scorer != null) return;
      scorer = goal;
      if (holding !== goal) { holding = goal; stage.send(nearest(squads[goal], ball), 0.2); }
      const striker = nearest(squads[goal], { x: mouthOf(goal), y: ball.y });
      const d = way(goal);
      stage.after(0.25, () => { if (scorer === goal && !paused) stage.send(striker, 0.35, 0.5); });
      run(striker, mouthOf(goal) - d * shape.reach * 0.7, MIDDLE + (rng() - 0.5) * 14, until * 0.6);
      shotAt = stage.clock + Math.max(0.5, until - 0.42);
      nextTouch = Infinity;
    },
    score(side) {
      paused = 1;
      shotAt = Infinity;
      Object.assign(ball, { holder: null, flight: null, x: mouthOf(side) + way(side) * 1.2, y: ball.y > MIDDLE - 5 && ball.y < MIDDLE + 5 ? ball.y : MIDDLE + 1.5, z: 0 });
      for (const p of squads[side]) { p.pose = "cheer"; run(p, mouthOf(side) - way(side) * (9 + rng() * 12), MIDDLE + (rng() - 0.5) * 18, 0.7); }
      if (sport === "NHL") stage.lamp = 1;
    },
    overtime: 1,
  };
}

/* ── Baseball ───────────────────────────────────────────────────────────── */

const BASES = [[50, 42.6], [64.6, 24.6], [50, 13.4], [35.4, 24.6]];
const FIELDERS = [[50, 25], [50, 44.6], [63, 21], [57.5, 14.5], [42.5, 14.5], [37, 21], [25, 9], [50, 4.5], [75, 9]];

function diamond(stage) {
  const { rng, ball } = stage;
  let runners = [];

  function lineUp(batting) {
    stage.clear();
    stage.players = [];
    runners = [];
    const fielders = FIELDERS.map(([x, y]) => { const p = stage.add(1 - batting, x + (rng() - 0.5) * 5, y + 1.5, { glove: "mitt" }); run(p, x, y, 0.4); return p; });
    const batter = stage.add(batting, 47.6, 42.4, { gear: "bat" });
    Object.assign(ball, { hidden: false, flight: null, holder: fielders[0] });
    return { fielders, batter };
  }

  function circle(runner, from, to, seconds) {
    const legs = to - from;
    for (let i = 0; i < legs; i += 1) stage.after((seconds * i) / legs, () => { const [x, y] = BASES[(from + i + 1) % 4]; run(runner, x, y, seconds / legs); });
  }

  function inning(batting, points, homer, wait, seconds) {
    stage.after(wait, () => {
      const { fielders, batter } = lineUp(batting);
      for (let i = 0; i < Math.min(3, points - (homer ? 1 : 0)); i += 1) { const [x, y] = BASES[3 - i]; runners.push([stage.add(batting, x, y - 0.8), 3 - i]); }
      stage.after(seconds * 0.18, () => { fielders[0].pose = "reach"; stage.send({ x: 49.4, y: 42.4, z: 2.6 }, seconds * 0.15, 0.4); });
      stage.after(seconds * 0.33, () => {
        fielders[0].pose = null;
        batter.swing = 1;
        const left = seconds * 0.64;
        stage.after(0.18, () => { batter.gear = null; });
        for (const [runner, base] of runners) circle(runner, base, 4, left * (0.45 + 0.2 * (4 - base)));
        if (points) {
          const x = 18 + rng() * 64;
          const spot = homer ? { x, y: -5, z: 8 } : { x, y: 7, z: 0.3 };
          stage.send(spot, left * (homer ? 0.8 : 0.45), homer ? 13 : 7, homer ? () => { ball.hidden = true; } : null);
          const chaser = nearest(fielders.slice(6), spot);
          run(chaser, spot.x, Math.max(2, spot.y), left * 0.6);
          if (!homer) stage.after(left * 0.62, () => stage.send(fielders[3], left * 0.25, 2));
          circle(batter, 0, homer ? 4 : 2, left * (homer ? 1.1 : 0.8));
        } else if (rng() < 0.5) {
          const catcher = fielders[6 + Math.floor(rng() * 3)];
          run(catcher, catcher.x + (rng() - 0.5) * 8, catcher.y + 2, left * 0.5);
          stage.send(catcher, left * 0.6, 11);
          stage.after(left * 0.45, () => { catcher.pose = "reach"; });
          circle(batter, 0, 1, left * 0.8);
        } else {
          const fielder = fielders[2 + Math.floor(rng() * 4)];
          stage.send(fielder, left * 0.35, 0.3, () => stage.after(left * 0.1, () => { if (fielder !== fielders[2]) stage.send(fielders[2], left * 0.25, 1); }));
          run(fielders[2], ...BASES[1], left * 0.4);
          circle(batter, 0, 1, left * 0.85);
        }
      });
    });
  }
  lineUp(1);

  return {
    play(frame, next, seconds, { hold }) {
      const wait = hold;
      inning(turnOf(frame, next), next.points ?? 0, /home run|slam/i.test(next.text), wait, seconds - wait);
    },
    score(side) { for (const p of stage.of(side)) p.pose = "cheer"; },
    overtime: 1,
  };
}

/* ── Tennis ─────────────────────────────────────────────────────────────── */

function tennis(stage) {
  const { rng } = stage;
  const pair = [stage.add(0, 91, 20), stage.add(1, 9, 25)];
  stage.follow.x = 50;

  /** One rally, timed so that the winner of the game hits the last ball. */
  function rally(winner, wait, seconds) {
    const shots = Math.max(1, Math.round(seconds / 0.62));
    const each = seconds / shots;
    let hitter = shots % 2 ? winner : 1 - winner;
    for (let i = 0; i < shots; i += 1) {
      const [who, last] = [hitter, i === shots - 1];
      hitter = 1 - hitter;
      stage.after(wait + i * each, () => {
        const [from, to] = [pair[who], pair[1 - who]];
        const d = who === 0 ? -1 : 1;
        const y = last ? (to.y > MIDDLE ? 12 : 33) : 12 + rng() * 21;
        from.swing = 1;
        if (!i) Object.assign(stage.ball, { holder: null, x: from.x + d * 1.5, y: from.y, z: 5 });
        run(to, 50 + d * 40, last ? (to.y + y) / 2 : y - 1, each * 0.8);
        run(from, 50 - d * 41, MIDDLE + (from.y - MIDDLE) * 0.3, each);
        stage.send({ x: 50 + d * 27, y, z: 0.2 }, each * 0.58, 3.6, () => stage.send({ x: 50 + d * (last ? 52 : 39), y, z: last ? 4 : 3.4 }, each * 0.42, 1.2));
      });
    }
  }

  return {
    play(frame, next, seconds, { hold }) {
      const wait = hold;
      stage.after(wait, () => { for (const p of pair) p.pose = null; });
      rally(next.side ?? 0, wait, seconds - wait);
    },
    score(side) { pair[side].pose = "cheer"; },
    overtime: 0,
  };
}

const PLAYS = {
  NFL: gridiron, NCAAF: gridiron, NBA: court, NCAAB: court, MLB: diamond, Tennis: tennis,
  Soccer: (stage) => openPlay(stage, "Soccer"), NHL: (stage) => openPlay(stage, "NHL"),
};

/**
 * @param {import("./sports-world.js").PlayWorld} stage
 * @param {{ sport: string, winner: string | null, home: string }} event
 * @param {object[]} frames the whole game, so the run-up to a score can start before it
 */
export function createPlays(stage, event, frames) {
  const plays = PLAYS[event.sport](stage);
  const winner = event.winner == null ? null : event.winner === event.home ? 0 : 1;
  return {
    /** Act out frame `i`, with `seconds` to go until the one after it, `hold` of them for the celebration. */
    show(i, seconds, hold = 0) {
      const frame = frames[i];
      if (frame.done) {
        stage.clear();
        stage.follow.zoom = 0.94;
        if (winner == null) return;
        for (const p of stage.of(winner)) p.pose = "cheer";
        stage.burst(winner);
        return;
      }
      if (frame.big && frame.side != null) { stage.burst(frame.side); plays.score(frame.side); }
      let next = frames[i + 1];
      const overtime = next.done && next.side == null;
      if (overtime) {
        if (next.home === frame.home && next.away === frame.away) return;
        next = { ...next, side: winner, points: plays.overtime, used: frame.used && [frame.used[0], frame.used[1] + winner] };
      }
      const ahead = overtime ? 0 : frames.slice(i + 1).findIndex((f) => f.big && f.side != null);
      const goal = ahead < 0 ? null : overtime ? winner : frames[i + 1 + ahead].side;
      plays.play(frame, next, seconds, { goal, until: seconds * (ahead + 1), hold });
    },
  };
}

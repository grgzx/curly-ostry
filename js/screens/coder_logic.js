const CoderLogic = (() => {
  // Program jest listą poleceń; repeat i end obejmują dowolny blok, także zagnieżdżony.
  function interpret(board, program) {
    const state = { ...board.start }, trace = [];
    const result = (won, error) => ({ won, error, state: { ...state }, trace });
    const pairs = {}, stack = [];
    if (!Array.isArray(program) || program.length > 64) return result(false, 'program');
    for (let i = 0; i < program.length; i++) {
      const c = program[i], op = typeof c === 'string' ? c : c && c.op;
      if (op === 'repeat') {
        if (!Number.isInteger(c.n) || c.n < 2 || c.n > 9 || stack.length >= 8) return result(false, 'loop');
        stack.push(i);
      } else if (op === 'end') {
        if (!stack.length) return result(false, 'loop');
        pairs[stack.pop()] = i;
      } else if (!['step', 'left', 'right', 'jump', 'ifRock'].includes(op)) return result(false, 'command');
    }
    if (stack.length) return result(false, 'loop');
    let error = '', won = false, budget = 256;
    const cell = (x, y) => (board.grid[y] || '')[x] || '#';
    function block(from, to) {
      for (let i = from; i < to && !error && !won; i++) {
        if (--budget < 0) { error = 'limit'; break; }
        const c = program[i], op = typeof c === 'string' ? c : c.op;
        if (op === 'repeat') {
          for (let n = 0; n < c.n && !error && !won; n++) block(i + 1, pairs[i]);
          i = pairs[i]; continue;
        }
        const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][state.dir];
        const ahead = cell(state.x + dx, state.y + dy);
        const action = op === 'ifRock' ? (ahead === 'O' ? 'jump' : 'step') : op;
        if (action === 'left') state.dir = (state.dir + 3) % 4;
        else if (action === 'right') state.dir = (state.dir + 1) % 4;
        else {
          const distance = action === 'jump' ? 2 : 1;
          if (action === 'jump' && ahead !== 'O') error = 'jump';
          else if (cell(state.x + dx * distance, state.y + dy * distance) !== '.') error = 'blocked';
          else { state.x += dx * distance; state.y += dy * distance; }
        }
        trace.push({ ...state, index: i, action, error });
        won = !error && state.x === board.goal.x && state.y === board.goal.y;
      }
    }
    block(0, program.length);
    return result(won, error || (won ? '' : 'short'));
  }
  return { interpret };
})();

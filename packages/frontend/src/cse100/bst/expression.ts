type Direction = 'left' | 'right' | 'stay' | 'null';
type Read<T> = (key: number, node: number, comparisons?: string[]) => T;
type Expression =
  | { type: 'number'; read: Read<number> }
  | { type: 'condition'; read: Read<boolean> }
  | { type: 'pointer'; read: Read<Direction> };

const comparisons = new Map<string, (a: number, b: number) => boolean>([
  ['<', (a, b) => a < b],
  ['>', (a, b) => a > b],
  ['<=', (a, b) => a <= b],
  ['>=', (a, b) => a >= b],
  ['==', (a, b) => a === b],
  ['!=', (a, b) => a !== b],
]);

// Parse only the expression on the right of "p =". The caller owns all node access.
export function compileExpression(source: string): Read<Direction> {
  // Bound both tokenization and recursive descent, even for a paste of nested parentheses.
  if (source.length > 512) {
    throw new SyntaxError('Use at most 512 characters. Enter only the expression after p =.');
  }
  // The final alternative captures every unrecognized character so none can be skipped.
  const tokens = source.match(/->|<=|>=|==|!=|[a-zA-Z_]\w*|\d+|\S/g) ?? [];
  if (tokens.at(-1) === ';') tokens.pop();
  let index = 0;

  function take(token: string) {
    if (tokens[index] !== token) return false;
    index++;
    return true;
  }

  function fail(message: string): never {
    const where = tokens[index] ? 'Near “' + tokens[index] + '”' : 'At the end';
    throw new SyntaxError(where + '. ' + message);
  }

  function atom(): Expression {
    if (take('(')) {
      const inner = expression();
      if (!take(')')) fail('Add a closing parenthesis to finish this group.');
      return inner;
    }
    if (take('key')) return { type: 'number', read: (key) => key };
    if (take('nullptr')) return { type: 'pointer', read: () => 'null' };
    if (take('p')) {
      if (tokens[index] === '.') fail('Use -> to read a field through the pointer p.');
      if (!take('->')) return { type: 'pointer', read: () => 'stay' };
      if (take('key')) return { type: 'number', read: (_, node) => node };
      if (take('left')) return { type: 'pointer', read: () => 'left' };
      if (take('right')) return { type: 'pointer', read: () => 'right' };
      fail('Choose key, left, or right after p->.');
    }
    const negative = take('-');
    if (/^\d+$/.test(tokens[index])) {
      const value = Number(tokens[index]) * (negative ? -1 : 1);
      if (!Number.isSafeInteger(value) || /^0\d/.test(tokens[index])) {
        fail('Use a smaller decimal integer without leading zeros.');
      }
      index++;
      return { type: 'number', read: () => value };
    }
    if (negative) fail('Follow the minus sign with a decimal integer.');
    fail('Use key or p->key in a comparison, or choose p->left, p->right, p, or nullptr.');
  }

  function pointer(expr: Expression): Read<Direction> {
    if (expr.type === 'condition') {
      fail('Finish the comparison with ? and two pointer choices separated by a colon.');
    }
    if (expr.type !== 'pointer') {
      fail('p needs a pointer. Choose p->left, p->right, p, or nullptr instead of a number.');
    }
    return expr.read;
  }

  function expression(): Expression {
    const left = atom();
    const operator = tokens[index];
    const compare = comparisons.get(operator);
    let test = left;
    if (compare) {
      index++;
      const right = atom();
      if (left.type !== 'number' || right.type !== 'number') {
        fail('Compare two numbers. Use key for the target and p->key for the current value.');
      }
      test = {
        type: 'condition',
        read: (k, n, trace) => {
          const a = left.read(k, n);
          const b = right.read(k, n);
          const result = compare(a, b);
          trace?.push(`${a} ${operator} ${b} → ${result}`);
          return result;
        },
      };
    }
    if (tokens[index] === '=') {
      fail('The editor supplies p = already. Use == to compare two values.');
    }
    if (!take('?')) return test;
    if (test.type !== 'condition') fail('Before ?, compare two values, for example key < p->key.');
    const yes = pointer(expression());
    if (!take(':')) fail('Add : and the pointer to use when the condition is false.');
    const no = pointer(expression());
    return {
      type: 'pointer',
      read: (k, n, trace) => (test.read(k, n, trace) ? yes : no)(k, n, trace),
    };
  }

  if (!tokens.length) fail('Enter a pointer or a comparison with two pointer choices.');
  const result = expression();
  if (index !== tokens.length) fail('Use a single expression with no extra statements or symbols.');
  return pointer(result);
}

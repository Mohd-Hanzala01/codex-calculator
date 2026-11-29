(() => {
  const display = document.querySelector('#display');
  const expression = document.querySelector('#expression');
  const keypad = document.querySelector('.keypad');

  let current = '0';
  let stored = null;
  let operator = null;
  let waitingForOperand = false;
  let justEvaluated = false;

  const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  function render() {
    display.textContent = current;
    expression.textContent = stored !== null && operator
      ? `${formatNumber(stored)} ${symbols[operator]}${waitingForOperand ? '' : ` ${formatNumber(current)}`}`
      : '';
  }

  function formatNumber(value) {
    return String(value).replace('-', '−');
  }

  function inputDigit(digit) {
    if (current === 'Error' || waitingForOperand || justEvaluated) {
      current = digit;
      waitingForOperand = false;
      justEvaluated = false;
    } else if (current.replace('-', '').replace('.', '').length < 14) {
      current = current === '0' ? digit : current + digit;
    }
    render();
  }

  function inputDecimal() {
    if (current === 'Error' || waitingForOperand || justEvaluated) {
      current = '0.';
      waitingForOperand = false;
      justEvaluated = false;
    } else if (!current.includes('.')) current += '.';
    render();
  }

  function calculate(a, op, b) {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b === 0 ? null : a / b;
      default: return b;
    }
  }

  function cleanNumber(value) {
    if (!Number.isFinite(value)) return 'Error';
    // Keep floating point arithmetic readable without discarding useful precision.
    return String(Number(value.toPrecision(12)));
  }

  function chooseOperator(nextOperator) {
    if (current === 'Error') return;
    const inputValue = Number(current);
    if (operator && !waitingForOperand) {
      const result = calculate(stored, operator, inputValue);
      if (result === null) {
        current = 'Error'; stored = null; operator = null;
        render(); return;
      }
      current = cleanNumber(result);
      stored = Number(current);
    } else if (stored === null || justEvaluated) {
      stored = inputValue;
    }
    operator = nextOperator;
    waitingForOperand = true;
    justEvaluated = false;
    render();
  }

  function equals() {
    if (!operator || stored === null || current === 'Error') return;
    const right = Number(current);
    const result = calculate(stored, operator, right);
    if (result === null) {
      current = 'Error';
    } else {
      expression.textContent = `${formatNumber(stored)} ${symbols[operator]} ${formatNumber(right)} =`;
      current = cleanNumber(result);
    }
    stored = null;
    operator = null;
    waitingForOperand = true;
    justEvaluated = true;
    display.textContent = current;
  }

  function clear() {
    current = '0'; stored = null; operator = null;
    waitingForOperand = false; justEvaluated = false;
    render();
  }

  function removeDigit() {
    if (current === 'Error' || justEvaluated) return clear();
    if (waitingForOperand) return;
    current = current.length > 1 ? current.slice(0, -1) : '0';
    if (current === '-') current = '0';
    render();
  }

  function toggleSign() {
    if (current === 'Error' || Number(current) === 0) return;
    current = current.startsWith('-') ? current.slice(1) : `-${current}`;
    justEvaluated = false;
    render();
  }

  function handleAction(action) {
    if (action === 'clear') clear();
    if (action === 'delete') removeDigit();
    if (action === 'decimal') inputDecimal();
    if (action === 'equals') equals();
    if (action === 'sign') toggleSign();
  }

  keypad.addEventListener('click', (event) => {
    const key = event.target.closest('button');
    if (!key) return;
    if (key.dataset.number !== undefined) inputDigit(key.dataset.number);
    else if (key.dataset.operator) chooseOperator(key.dataset.operator);
    else if (key.dataset.action) handleAction(key.dataset.action);
  });

  document.addEventListener('keydown', (event) => {
    if (/^[0-9]$/.test(event.key)) inputDigit(event.key);
    else if (event.key === '.' || event.key === ',') inputDecimal();
    else if (['+', '-', '*', '/'].includes(event.key)) chooseOperator(event.key);
    else if (event.key === 'Enter' || event.key === '=') { event.preventDefault(); equals(); }
    else if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); removeDigit(); }
    else if (event.key === 'Escape') clear();
  });

  render();
})();

(() => {
  const display = document.querySelector('#display');
  const expression = document.querySelector('#expression');
  const keypad = document.querySelector('.keypad');
  const historyList = document.querySelector('#history-list');
  const historyCount = document.querySelector('#history-count');
  const themeToggle = document.querySelector('#theme-toggle');
  const themeColor = document.querySelector('#theme-color');

  const readStorage = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value === null ? fallback : value; }
    catch { return fallback; }
  };
  const writeStorage = (key, value) => {
    try { localStorage.setItem(key, value); } catch { /* Storage may be unavailable. */ }
  };
  let history = [];
  try {
    const savedHistory = JSON.parse(readStorage('calculator-history', '[]'));
    if (Array.isArray(savedHistory)) history = savedHistory.filter(item => item && typeof item.expression === 'string' && typeof item.result === 'string').slice(0, 10);
  } catch { history = []; }

  function setTheme(theme) {
    const light = theme === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    themeToggle.setAttribute('aria-label', `Switch to ${light ? 'dark' : 'light'} theme`);
    themeToggle.title = `Switch to ${light ? 'dark' : 'light'} theme`;
    themeToggle.querySelector('.theme-label').textContent = light ? 'DARK' : 'LIGHT';
    themeToggle.querySelector('[aria-hidden="true"]').textContent = light ? '☾' : '☀';
    themeColor.content = light ? '#eef0fa' : '#10131c';
    writeStorage('calculator-theme', light ? 'light' : 'dark');
  }

  function renderHistory() {
    historyList.replaceChildren();
    historyCount.textContent = `${history.length} / 10`;
    if (!history.length) {
      const empty = document.createElement('li');
      empty.className = 'history-empty';
      empty.textContent = 'Your calculations will appear here';
      historyList.append(empty);
      return;
    }
    history.forEach(item => {
      const row = document.createElement('li');
      const expressionText = document.createElement('span');
      const resultText = document.createElement('span');
      expressionText.textContent = item.expression;
      resultText.className = 'history-result';
      resultText.textContent = item.result;
      row.append(expressionText, resultText);
      historyList.append(row);
    });
  }

  function recordCalculation(calculation, result) {
    history.unshift({ expression: calculation, result });
    history = history.slice(0, 10);
    writeStorage('calculator-history', JSON.stringify(history));
    renderHistory();
  }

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
      const calculation = `${formatNumber(stored)} ${symbols[operator]} ${formatNumber(right)} =`;
      expression.textContent = calculation;
      current = cleanNumber(result);
      recordCalculation(calculation, formatNumber(current));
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

  themeToggle.addEventListener('click', () => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  });

  document.addEventListener('keydown', (event) => {
    if (/^[0-9]$/.test(event.key)) inputDigit(event.key);
    else if (event.key === '.' || event.key === ',') inputDecimal();
    else if (['+', '-', '*', '/'].includes(event.key)) chooseOperator(event.key);
    else if (event.key === 'Enter' || event.key === '=') { event.preventDefault(); equals(); }
    else if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); removeDigit(); }
    else if (event.key === 'Escape') clear();
  });

  setTheme(readStorage('calculator-theme', 'dark'));
  renderHistory();
  render();
})();

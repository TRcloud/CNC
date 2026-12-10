import { stepsPerMm, vref } from './calc.js';

function parseDecimal(value) {
  const normalized = value.trim().replace(',', '.');
  return normalized === '' ? Number.NaN : Number(normalized);
}

function setCopyButton(calculator, { selector, label, copyKey, resetLabel = label }) {
  let button = calculator.querySelector(selector);
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'calculator-copy';
    button.textContent = label;
    button.setAttribute(selector.slice(1, -1), '');
    calculator.append(button);
  }
  if (button.dataset.initialized === 'true') return button;
  button.dataset.initialized = 'true';
  button.addEventListener('click', async () => {
    const output = calculator.querySelector('output');
    const text = output?.dataset[copyKey];
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Kopyalandı ✓';
      window.setTimeout(() => {
        button.textContent = resetLabel;
      }, 1500);
    } catch (error) {
      button.textContent = 'Kopyalama başarısız';
      console.error('Hesaplayıcı sonucu panoya kopyalanamadı.', error);
    }
  });
  return button;
}

function setInputValidity(inputs, error, id) {
  let message = inputs[0].closest('[data-calculator]')?.querySelector('[data-calculator-error]');
  if (error && !message) {
    message = document.createElement('p');
    message.className = 'calculator-error';
    message.dataset.calculatorError = '';
    message.setAttribute('role', 'status');
    message.setAttribute('aria-live', 'polite');
    message.id = id;
    inputs[0].closest('[data-calculator]').append(message);
  }
  if (message) {
    message.textContent = error;
    message.hidden = !error;
  }
  inputs.forEach((input) => {
    if (error) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id);
    } else {
      input.removeAttribute('aria-invalid');
      if (input.getAttribute('aria-describedby') === id) input.removeAttribute('aria-describedby');
    }
  });
}

function setCalculators() {
  let errorNumber = 0;
  document.querySelectorAll('[data-calculator="vref"]').forEach((calculator) => {
    if (calculator.dataset.initialized === 'true') return;
    calculator.dataset.initialized = 'true';
    const output = calculator.querySelector('output');
    const currentInput = calculator.querySelector('[name="current"]');
    const senseInput = calculator.querySelector('[name="sense"]');
    const mainCopy = setCopyButton(calculator, {
      selector: '[data-copy-result]',
      label: 'Sonucu kopyala',
      copyKey: 'copyText',
    });
    const safeCopy = setCopyButton(calculator, {
      selector: '[data-copy-safe-result]',
      label: 'Güvenli değeri kopyala',
      copyKey: 'safeCopyText',
    });
    const errorId = `calculator-error-${++errorNumber}`;
    const update = () => {
      const driver = calculator.querySelector('[name="driver"]').value;
      const current = parseDecimal(currentInput.value);
      const sense = parseDecimal(senseInput.value);
      senseInput.disabled = driver === 'tmc2100';
      const voltage = vref({ driver, current, sense });

      if (!Number.isFinite(voltage)) {
        setInputValidity([currentInput, senseInput], driver === 'tmc2100'
          ? 'Akım sıfırdan büyük geçerli bir sayı olmalı.'
          : 'Akım ve Rsense sıfırdan büyük geçerli sayılar olmalı.', errorId);
        if (driver === 'tmc2100') {
          senseInput.removeAttribute('aria-invalid');
          if (senseInput.getAttribute('aria-describedby') === errorId) senseInput.removeAttribute('aria-describedby');
        }
        output.textContent = 'Geçerli akım ve Rsense değerleri girin.';
        delete output.dataset.copyText;
        delete output.dataset.safeCopyText;
        mainCopy.disabled = true;
        safeCopy.disabled = true;
        return;
      }

      setInputValidity([currentInput, senseInput], '', errorId);
      const formula = driver === 'a4988'
        ? 'Vref = Imax × 8 × Rsense'
        : driver === 'drv8825'
          ? 'Vref = Imax × 5 × Rsense'
          : 'Vref ≈ Irms × 1,41 (yalnız rehberdeki modül varsayımı)';
      const value = voltage.toFixed(3);
      const safeValue = (voltage * 0.75).toFixed(3);
      output.textContent = `${formula} · Vref: ${value} V\nGüvenli başlangıç (~%75): ${safeValue} V`;
      output.dataset.copyText = value;
      output.dataset.safeCopyText = safeValue;
      mainCopy.disabled = false;
      safeCopy.disabled = false;
    };
    calculator.addEventListener('input', update);
    calculator.addEventListener('change', update);
    update();
  });

  document.querySelectorAll('[data-calculator="steps"]').forEach((calculator) => {
    if (calculator.dataset.initialized === 'true') return;
    calculator.dataset.initialized = 'true';
    const output = calculator.querySelector('output');
    const copy = setCopyButton(calculator, {
      selector: '[data-copy-result]',
      label: 'Sonucu kopyala',
      copyKey: 'copyText',
    });
    const errorId = `calculator-error-${++errorNumber}`;
    const update = () => {
      const type = calculator.querySelector('[name="drive-type"]').value;
      const motorSteps = parseDecimal(calculator.querySelector('[name="steps-per-rev"]').value);
      const microsteps = parseDecimal(calculator.querySelector('[name="microsteps"]').value);
      const pitch = parseDecimal(calculator.querySelector('[name="pitch"]').value);
      const teeth = parseDecimal(calculator.querySelector('[name="teeth"]').value);
      const pitchField = calculator.querySelector('[data-pitch-field]');
      const teethField = calculator.querySelector('[data-teeth-field]');
      pitchField.hidden = type !== 'leadscrew';
      teethField.hidden = type !== 'belt';
      const steps = stepsPerMm({ type, motorSteps, microsteps, pitch, teeth });
      const inputs = [
        calculator.querySelector('[name="steps-per-rev"]'),
        calculator.querySelector('[name="microsteps"]'),
        calculator.querySelector(type === 'leadscrew' ? '[name="pitch"]' : '[name="teeth"]'),
      ];

      if (!Number.isFinite(steps)) {
        setInputValidity(inputs, 'Sıfırdan büyük geçerli değerler girin.', errorId);
        output.textContent = 'Sıfırdan büyük geçerli değerler girin.';
        delete output.dataset.copyText;
        copy.disabled = true;
        return;
      }

      setInputValidity(inputs, '', errorId);
      const value = steps.toFixed(3);
      const setting = calculator.dataset.axis || '100';
      output.textContent = `$${setting}=${value} step/mm`;
      output.dataset.copyText = `$${setting}=${value}`;
      copy.disabled = false;
    };
    calculator.addEventListener('input', update);
    calculator.addEventListener('change', update);
    update();
  });
}

export { setCalculators };

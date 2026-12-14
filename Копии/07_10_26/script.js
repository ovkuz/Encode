// ========== АККОРДЕОН ==========
// Просто вешаем/снимаем класс open на текущем блоке
function toggleAccordion(header) {
    const item = header.parentElement;
    item.classList.toggle('open');
}

// ========== ИНТЕРАКТИВ №1: Однозначное декодирование ==========

// Слова, из которых собираем задания (5 букв, без повторов)
const WORDS_BASE = [
    'ПЕНАЛ', 'МЕТЛА', 'ПЛИТА', 'КАМИН', 'КОМАР',
    'СПИНА', 'ТРОПА', 'СМЕНА', 'ПЕНКА', 'НОМЕР'
];

// Из этих букв будем добавлять 2 "лишние" в алфавит
const EXTRA_LETTERS = ['А','Е','И','О','К','Л','М','Н','П','Р','С','Т'];

let currentTask = null;         // текущее задание
let selectedOptionIndex = null; // индекс выбранного варианта

// Проверяем, является ли код префиксным
// (ни одно слово не должно быть началом другого)
function isPrefixCode(codes) {
    const words = Object.values(codes);
    for (let i = 0; i < words.length; i++) {
        for (let j = 0; j < words.length; j++) {
            if (i !== j && words[j].startsWith(words[i])) {
                return false;
            }
        }
    }
    return true;
}

// Считаем, сколькими способами можно декодировать сообщение данным кодом.
// limit=2 — нам достаточно знать "0, 1 или 2+", поэтому не считаем до конца
function countDecodings(message, codes, limit = 2) {
    const codeWords = Object.values(codes);
    const memo = {};

    function tryDecode(pos) {
        if (pos === message.length) return 1;
        if (memo[pos] !== undefined) return memo[pos];

        let count = 0;
        for (const code of codeWords) {
            if (message.startsWith(code, pos)) {
                count += tryDecode(pos + code.length);
                if (count >= limit) {
                    memo[pos] = count;
                    return count;
                }
            }
        }
        memo[pos] = count;
        return count;
    }

    return tryDecode(0);
}

// Генерируем префиксный код по шаблону: 0, 10, 110, 1110, ..., 111...1
// Такая схема всегда даёт префиксный код
function generatePrefixCode(letters) {
    const n = letters.length;
    const templates = [];

    for (let i = 0; i < n - 1; i++) {
        templates.push('1'.repeat(i) + '0');
    }
    templates.push('1'.repeat(n - 1));

    // Перемешиваем буквы, чтобы код был не привязан к порядку
    const shuffled = [...letters].sort(() => Math.random() - 0.5);
    const result = {};
    shuffled.forEach((letter, i) => {
        result[letter] = templates[i];
    });

    return result;
}

// Ломаем префиксность: одно слово делаем продолжением другого
function generateNonPrefixCode(letters) {
    const base = generatePrefixCode(letters);
    const lettersArr = Object.keys(base);
    const n = lettersArr.length;

    const i = Math.floor(Math.random() * n);
    let j = Math.floor(Math.random() * n);
    while (j === i) j = Math.floor(Math.random() * n);

    const broken = { ...base };
    broken[lettersArr[j]] = base[lettersArr[i]] + '0';

    return broken;
}

// Красиво выводим код в строку: "А=0, Б=10, В=110"
function formatCode(codes) {
    return Object.entries(codes)
        .map(([letter, code]) => `${letter}=${code}`)
        .join(',  ');
}

// Главная функция — собираем задание
function generateDecodingTask() {
    // Берём случайное слово
    const word = WORDS_BASE[Math.floor(Math.random() * WORDS_BASE.length)];
    const wordLetters = [...new Set(word.split(''))];

    // Алфавит: буквы слова + 2 случайные лишние
    const remaining = EXTRA_LETTERS.filter(l => !wordLetters.includes(l));
    const shuffled = remaining.sort(() => Math.random() - 0.5);
    const alphabet = [...wordLetters, ...shuffled.slice(0, 2)];

    // Правильный код
    const correctCode = generatePrefixCode(alphabet);

    // Кодируем слово
    const encoded = word.split('').map(l => correctCode[l]).join('');

    // Подбираем 3 неправильных кода
    const wrongCodes = [];
    let attempts = 0;
    const maxAttempts = 500;

    while (wrongCodes.length < 3 && attempts < maxAttempts) {
        attempts++;
        const wrong = generateNonPrefixCode(alphabet);

        // Код должен быть непрефиксным
        if (isPrefixCode(wrong)) continue;

        // И сообщение не должно им декодироваться
        if (countDecodings(encoded, wrong) > 0) continue;

        // И не дубликат
        const wrongStr = formatCode(wrong);
        if (wrongCodes.some(w => formatCode(w) === wrongStr)) continue;

        wrongCodes.push(wrong);
    }

    // Если не набрали — начинаем заново
    if (wrongCodes.length < 3) {
        return generateDecodingTask();
    }

    // Собираем все варианты и перемешиваем
    const options = [
        { codes: correctCode, isCorrect: true },
        ...wrongCodes.map(c => ({ codes: c, isCorrect: false }))
    ].sort(() => Math.random() - 0.5);

    currentTask = {
        word,
        alphabet,
        correctCode,
        encoded,
        options
    };

    selectedOptionIndex = null;
    renderDecodingTask();
}

// Отрисовываем задание на странице
function renderDecodingTask() {
    if (!currentTask) return;

    document.getElementById('encodedMessage').textContent = currentTask.encoded;

    const container = document.getElementById('codeOptions');
    container.innerHTML = '';

    currentTask.options.forEach((opt, i) => {
        const div = document.createElement('div');
        div.className = 'code-option';
        div.dataset.index = i;
        div.innerHTML = `
            <div class="option-marker"></div>
            <div>${formatCode(opt.codes)}</div>
        `;
        div.onclick = () => selectOption(i);
        container.appendChild(div);
    });

    document.getElementById('decodedInput').value = '';
    const result = document.getElementById('decodingResult');
    result.className = 'result-text';
    result.innerHTML = '';
}

// Клик по варианту — подсвечиваем его
function selectOption(index) {
    selectedOptionIndex = index;
    document.querySelectorAll('.code-option').forEach((el, i) => {
        el.classList.toggle('selected', i === index);
        el.classList.remove('correct', 'wrong');
    });
}

// Проверка ответа
function checkDecodingAnswer() {
    if (!currentTask) {
        alert('Сначала нажмите РАНДОМ');
        return;
    }

    if (selectedOptionIndex === null) {
        showDecodingResult('warning', '⚠️ Выберите один из вариантов кода.');
        return;
    }

    // Приводим ответ к верхнему регистру, убираем пробелы
    const userWord = document.getElementById('decodedInput').value
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '');

    if (!userWord) {
        showDecodingResult('warning', '⚠️ Введите расшифрованное слово.');
        return;
    }

    const selected = currentTask.options[selectedOptionIndex];
    const optionsEls = document.querySelectorAll('.code-option');

    // Выбран неправильный код
    if (!selected.isCorrect) {
        optionsEls[selectedOptionIndex].classList.add('wrong');
        showDecodingResult('error',
            '❌ Этот код <strong>не позволяет однозначно декодировать</strong> сообщение. ' +
            'Попробуйте другой вариант.'
        );
        return;
    }

    // Код правильный — проверяем слово
    optionsEls[selectedOptionIndex].classList.add('correct');

    if (userWord === currentTask.word) {
        const breakdown = currentTask.word.split('')
            .map(l => `<code>${currentTask.correctCode[l]}</code> → ${l}`)
            .join('&nbsp;&nbsp;|&nbsp;&nbsp;');

        showDecodingResult('success',
            `✅ <strong>Верно!</strong> Сообщение декодируется как <strong>${currentTask.word}</strong>.<br>` +
            `<div style="margin-top:10px;">Разбор: ${breakdown}</div>`
        );
    } else {
        showDecodingResult('warning',
            `⚠️ Код выбран правильно, но слово расшифровано неверно.<br>` +
            `Подсказка: первая буква — <strong>${currentTask.word[0]}</strong>.`
        );
    }
}

// Универсальный вывод результата
function showDecodingResult(type, html) {
    const result = document.getElementById('decodingResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ИНИЦИАЛИЗАЦИЯ ==========
document.addEventListener('DOMContentLoaded', () => {
    // Открываем первый блок аккордеона сразу
    const firstItem = document.querySelector('.accordion-item');
    if (firstItem) firstItem.classList.add('open');

    // Переключение вкладок
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');

            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });

    // Первое задание для интерактива №1
    generateDecodingTask();
});
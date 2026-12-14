// ========== АККОРДЕОН ==========
// Вешаем/снимаем класс open на текущем блоке
function toggleAccordion(header) {
    const item = header.parentElement;
    item.classList.toggle('open');
}

// ========== ИНТЕРАКТИВ №1: Однозначное декодирование ==========

// Слова для заданий (5 букв, без повторов)
const WORDS_BASE = [
    'ПЕНАЛ', 'МЕТЛА', 'ПЛИТА', 'КАМИН', 'КОМАР',
    'СПИНА', 'ТРОПА', 'СМЕНА', 'ПЕНКА', 'НОМЕР'
];

// Буквы для добавления в алфавит (2 "лишние")
const EXTRA_LETTERS = ['А','Е','И','О','К','Л','М','Н','П','Р','С','Т'];

let currentTask = null;
let selectedOptionIndex = null;

// ========== ДЕРЕВО КОДОВ ==========

// Узел дерева: буква (если лист), дети left/right
function createNode() {
    return { letter: null, left: null, right: null };
}

// Строим случайное дерево с заданным числом листьев.
// Глубина листа — от 2 до 4 уровней.
function buildTree(leafCount) {
    const root = createNode();
    let leaves = [root];

    // Разветвляем случайные листья, пока не наберём нужное количество
    while (leaves.length < leafCount) {
        // Берём только те листья, которые можно ещё разветвить (глубина < 4)
        const candidates = leaves.filter(node => getDepth(root, node) < 4);
        if (candidates.length === 0) break;

        const node = candidates[Math.floor(Math.random() * candidates.length)];
        node.left = createNode();
        node.right = createNode();

        // Убираем разветвлённый узел из листьев, добавляем двух новых
        const idx = leaves.indexOf(node);
        leaves.splice(idx, 1, node.left, node.right);
    }

    return { root, leaves };
}

// Считаем глубину узла в дереве (для проверки лимита)
function getDepth(root, target) {
    function search(node, depth) {
        if (!node) return -1;
        if (node === target) return depth;
        return Math.max(
            search(node.left, depth + 1),
            search(node.right, depth + 1)
        );
    }
    return search(root, 0);
}

// Собираем коды всех листьев: обходим дерево, накапливая путь.
// left = '0', right = '1'.
function collectLeafCodes(root) {
    const codes = [];

    function traverse(node, path) {
        if (!node) return;
        // Лист — нет ни левого, ни правого ребёнка
        if (!node.left && !node.right) {
            codes.push(path);
            return;
        }
        traverse(node.left, path + '0');
        traverse(node.right, path + '1');
    }

    traverse(root, '');
    return codes;
}

// ========== ПРОВЕРКИ ==========

// Проверяем, является ли код префиксным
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

// Считаем, сколькими способами можно декодировать сообщение.
// limit=2 — достаточно понять "0, 1 или 2+"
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

// ========== ГЕНЕРАЦИЯ КОДОВ ==========

// Правильный (префиксный) код через дерево.
// Строим дерево с нужным числом листьев, собираем коды и раздаём буквам.
function generatePrefixCode(letters) {
    const { root } = buildTree(letters.length);
    const leafCodes = collectLeafCodes(root);

    // Перемешиваем коды, чтобы буквы не были привязаны к порядку
    const shuffled = [...leafCodes].sort(() => Math.random() - 0.5);

    const result = {};
    letters.forEach((letter, i) => {
        result[letter] = shuffled[i];
    });

    return result;
}

// Неправильный код: для каждой буквы берём ту же длину,
// что и в правильном коде, но генерируем случайные 0/1.
function generateRandomCode(alphabet, correctCode) {
    const result = {};
    alphabet.forEach(letter => {
        const len = correctCode[letter].length;
        let code = '';
        for (let j = 0; j < len; j++) {
            code += Math.random() < 0.5 ? '0' : '1';
        }
        result[letter] = code;
    });
    return result;
}

// Красиво выводим код: "А=0, Б=10, В=110"
function formatCode(codes) {
    return Object.entries(codes)
        .map(([letter, code]) => `${letter}=${code}`)
        .join(',  ');
}

// ========== СБОРКА ЗАДАНИЯ ==========

function generateDecodingTask() {
    // Случайное слово
    const word = WORDS_BASE[Math.floor(Math.random() * WORDS_BASE.length)];
    const wordLetters = [...new Set(word.split(''))];

    // Алфавит: буквы слова + 2 лишние
    const remaining = EXTRA_LETTERS.filter(l => !wordLetters.includes(l));
    const shuffledRemaining = remaining.sort(() => Math.random() - 0.5);
    const alphabet = [...wordLetters, ...shuffledRemaining.slice(0, 2)];

    // Правильный код (через дерево) и сообщение
    const correctCode = generatePrefixCode(alphabet);
    const encoded = word.split('').map(l => correctCode[l]).join('');

    // Три неправильных кода
    const wrongCodes = [];
    let attempts = 0;
    const maxAttempts = 500;

    while (wrongCodes.length < 3 && attempts < maxAttempts) {
        attempts++;
        const wrong = generateRandomCode(alphabet, correctCode);

        // Все коды должны быть уникальны
        const values = Object.values(wrong);
        if (new Set(values).size !== values.length) continue;

        // Сообщение не должно декодироваться этим кодом
        if (countDecodings(encoded, wrong) > 0) continue;

        // Не дубликат уже добавленных
        const wrongStr = formatCode(wrong);
        if (wrongCodes.some(w => formatCode(w) === wrongStr)) continue;

        wrongCodes.push(wrong);
    }

    if (wrongCodes.length < 3) {
        return generateDecodingTask();
    }

    // Перемешиваем 4 варианта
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

// ========== ОТРИСОВКА ==========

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

function selectOption(index) {
    selectedOptionIndex = index;
    document.querySelectorAll('.code-option').forEach((el, i) => {
        el.classList.toggle('selected', i === index);
        el.classList.remove('correct', 'wrong');
    });
}

// ========== ПРОВЕРКА ОТВЕТА ==========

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

    // Неправильный код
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

function showDecodingResult(type, html) {
    const result = document.getElementById('decodingResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ИНИЦИАЛИЗАЦИЯ ==========

document.addEventListener('DOMContentLoaded', () => {
    // Первый аккордеон открыт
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

    // Первое задание
    generateDecodingTask();
});
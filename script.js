// ========== АККОРДЕОН ==========
// Открыть/закрыть блок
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

// Строим случайное дерево с заданным числом листьев (глубина до 4)
function buildTree(leafCount) {
    const root = createNode();
    let leaves = [root];

    while (leaves.length < leafCount) {
        const candidates = leaves.filter(node => getDepth(root, node) < 4);
        if (candidates.length === 0) break;

        const node = candidates[Math.floor(Math.random() * candidates.length)];
        node.left = createNode();
        node.right = createNode();

        const idx = leaves.indexOf(node);
        leaves.splice(idx, 1, node.left, node.right);
    }

    return { root, leaves };
}

// Считаем глубину узла (для проверки лимита)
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

// Собираем коды листьев: left = '0', right = '1'
function collectLeafCodes(root) {
    const codes = [];

    function traverse(node, path) {
        if (!node) return;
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

// // Префиксный ли код (ни одно слово не начало другого)
// function isPrefixCode(codes) {
//     const words = Object.values(codes);
//     for (let i = 0; i < words.length; i++) {
//         for (let j = 0; j < words.length; j++) {
//             if (i !== j && words[j].startsWith(words[i])) {
//                 return false;
//             }
//         }
//     }
//     return true;
// }

// Сколько способов декодирования (limit=2 — хватит "0, 1 или 2+")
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

// Правильный (префиксный) код через дерево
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

// Неправильный код: та же длина, что и правильный, но случайные 0/1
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

// Форматируем код: "А=0, Б=10, В=110"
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
    const alphabet = [...wordLetters, ...shuffledRemaining.slice(0, 2)]
        .sort(() => Math.random() - 0.5);

    // Правильный код и сообщение
    const correctCode = generatePrefixCode(alphabet);
    const encoded = word.split('').map(l => correctCode[l]).join('');

    // Три неправильных кода
    const wrongCodes = [];
    let attempts = 0;
    const maxAttempts = 500;

    while (wrongCodes.length < 3 && attempts < maxAttempts) {
        attempts++;
        const wrong = generateRandomCode(alphabet, correctCode);

        // Все коды внутри набора уникальны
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

    currentTask = { word, alphabet, correctCode, encoded, options };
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
        alert('Сначала нажмите НОВАЯ ИГРА');
        return;
    }

    if (selectedOptionIndex === null) {
        showDecodingResult('warning', '⚠️ Выберите один из вариантов кода');
        return;
    }

    // Приводим ответ к верхнему регистру, убираем пробелы
    const userWord = document.getElementById('decodedInput').value
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '');

    if (!userWord) {
        showDecodingResult('warning', '⚠️ Введите расшифрованное слово');
        return;
    }

    const selected = currentTask.options[selectedOptionIndex];
    const optionsEls = document.querySelectorAll('.code-option');

    // Неправильный код
    if (!selected.isCorrect) {
        optionsEls[selectedOptionIndex].classList.add('wrong');
        showDecodingResult('error',
            '❌ Этот код <strong>не позволяет однозначно декодировать</strong> сообщение. ' +
            'Попробуйте другой вариант'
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
            `Подсказка: первая буква — <strong>${currentTask.word[0]}</strong>`
        );
    }
}

function showDecodingResult(type, html) {
    const result = document.getElementById('decodingResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ИНТЕРАКТИВ №2: Дерево кодов ==========

let treeRoot = null;
let treeTaskData = null;
let selectedNode = null;
let treeLettersPool = [];

// Узел дерева с координатами (для отрисовки)
function createTreeNode(letter = null) {
    return { letter, left: null, right: null, x: 0, y: 0, depth: 0 };
}

// Собираем коды всех букв в дереве студента
function collectTreeCodes(node, path = '') {
    if (!node) return {};
    if (!node.left && !node.right) {
        return node.letter ? { [node.letter]: path } : {};
    }
    return {
        ...collectTreeCodes(node.left, path + '0'),
        ...collectTreeCodes(node.right, path + '1')
    };
}

// Свободные коды (листья без букв)
function findFreeTreeCodes(node, path = '') {
    if (!node) return [];
    if (!node.left && !node.right) {
        return node.letter ? [] : [path];
    }
    return [
        ...findFreeTreeCodes(node.left, path + '0'),
        ...findFreeTreeCodes(node.right, path + '1')
    ];
}

// Ищем родителя узла и сторону (left/right)
function findParent(root, target) {
    if (!root) return null;
    if (root.left === target) return { parent: root, side: 'left' };
    if (root.right === target) return { parent: root, side: 'right' };
    return findParent(root.left, target) || findParent(root.right, target);
}

// Случайное дерево ровно с N листьями (глубина до 4)
function buildRandomTree(leafCount) {
    const root = createTreeNode();
    let leaves = [root];

    while (leaves.length < leafCount) {
        const candidates = leaves.filter(n => n.depth < 4);
        if (candidates.length === 0) break;

        const node = candidates[Math.floor(Math.random() * candidates.length)];
        node.left = createTreeNode();
        node.right = createTreeNode();
        node.left.depth = node.depth + 1;
        node.right.depth = node.depth + 1;

        const idx = leaves.indexOf(node);
        leaves.splice(idx, 1, node.left, node.right);
    }

    return { root, leaves };
}

// Генерируем задание
function generateTreeTask() {
    const allLetters = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'И', 'К', 'Л'];

    let task = null;
    let attempts = 0;

    while (attempts < 100) {
        attempts++;

        const { root, leaves } = buildRandomTree(6);

        // Случайно выбираем 1-3 свободных листа
        const freeCount = 1 + Math.floor(Math.random() * 3);
        const shuffledLeaves = [...leaves].sort(() => Math.random() - 0.5);
        const freeLeaves = shuffledLeaves.slice(0, freeCount);
        const filledLeaves = shuffledLeaves.slice(freeCount);

        // Хотя бы 3 буквы на дереве
        if (filledLeaves.length < 3) continue;

        // Раздаём буквы
        const shuffledLetters = [...allLetters].sort(() => Math.random() - 0.5);
        const letters = shuffledLetters.slice(0, filledLeaves.length);
        const newLetter = shuffledLetters[filledLeaves.length];

        filledLeaves.forEach((leaf, i) => {
            leaf.letter = letters[i];
        });

        const codeMap = collectTreeCodes(root);
        const freeCodes = findFreeTreeCodes(root);

        // Правильный ответ — кратчайший, при равенстве — меньший
        const sorted = [...freeCodes].sort((a, b) => {
            if (a.length !== b.length) return a.length - b.length;
            return parseInt(a, 2) - parseInt(b, 2);
        });
        const correctAnswer = sorted[0];

        // Ответ не длиннее 3 бит
        if (correctAnswer.length > 3) continue;

        // Хотя бы одна буква на глубине ≥ 2
        const hasDeepLetter = Object.values(codeMap).some(c => c.length >= 2);
        if (!hasDeepLetter) continue;

        task = { root, letters, newLetter, codeMap, freeCodes, correctAnswer };
        break;
    }

    if (!task) return generateTreeTask();

    treeTaskData = task;
    treeLettersPool = [...task.letters, task.newLetter];

    // Стартовое дерево студента: корень + два пустых листа
    treeRoot = createTreeNode();
    treeRoot.left = createTreeNode();
    treeRoot.right = createTreeNode();
    treeRoot.left.depth = 1;
    treeRoot.right.depth = 1;

    updateTreeLabel();
    renderTree();
    document.getElementById('treeCodeInput').value = '';
    document.getElementById('treeResult').className = 'result-text';
    hideNodePanel();
}

// Обновляем текст задания и подпись поля
function updateTreeLabel() {
    const codesStr = treeTaskData.letters
        .map(l => `<strong>${l}</strong> = ${treeTaskData.codeMap[l]}`)
        .join(',  ');

    document.getElementById('treeTaskCondition').innerHTML = `
        <p><strong>Даны коды:</strong> ${codesStr}</p>
        <p>Найдите кратчайший код для буквы <strong>${treeTaskData.newLetter}</strong>.
        Если вариантов несколько — выберите код с меньшим значением.</p>
    `;

    document.getElementById('treeInputLabel').innerHTML =
        `Введите код для буквы <strong>${treeTaskData.newLetter}</strong>:`;
}

// Отрисовка дерева в SVG
function renderTree() {
    const svg = document.getElementById('treeSvg');
    svg.innerHTML = '';
    if (!treeRoot) return;

    // preserveAspectRatio остаётся xMidYMid meet — SVG масштабируется целиком, круги не искажаются.
    // На мобильных контейнер даёт фикс. ширину через CSS, поэтому дерево крупное.

    // Считаем координаты узлов
    function calc(node, xMin, xMax, depth) {
        if (!node) return;
        node.x = (xMin + xMax) / 2;
        node.y = 40 + depth * 90;
        node.depth = depth;
        calc(node.left, xMin, node.x - 5, depth + 1);
        calc(node.right, node.x + 5, xMax, depth + 1);
    }
    calc(treeRoot, 50, 850, 0);

    // Рисуем рёбра
    function drawEdges(node) {
        if (!node) return;
        if (node.left) {
            drawEdge(node, node.left, '0');
            drawEdges(node.left);
        }
        if (node.right) {
            drawEdge(node, node.right, '1');
            drawEdges(node.right);
        }
    }
    function drawEdge(from, to, label) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', from.x); line.setAttribute('y1', from.y);
        line.setAttribute('x2', to.x);   line.setAttribute('y2', to.y);
        line.setAttribute('class', 'tree-edge');
        svg.appendChild(line);

        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', (from.x + to.x) / 2 + (label === '0' ? -10 : 10));
        t.setAttribute('y', (from.y + to.y) / 2 - 8);
        t.setAttribute('class', 'tree-edge-label');
        t.textContent = label;
        svg.appendChild(t);
    }
    drawEdges(treeRoot);

    // Рисуем узлы
    function drawNodes(node) {
        if (!node) return;

        const isLeaf = !node.left && !node.right;

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', node.x);
        circle.setAttribute('cy', node.y);
        circle.setAttribute('r', 22);
        circle.setAttribute('fill', node.letter ? '#3498db' : '#2c3e50');
        if (isLeaf) {
            circle.setAttribute('class', 'tree-node-clickable');
        }
        svg.appendChild(circle);

        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', node.x);
        text.setAttribute('y', node.y + 5);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('fill', 'white');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('font-size', '15');
        text.textContent = node.letter || '•';
        svg.appendChild(text);

        // Клик только по листьям
        if (isLeaf) {
            circle.onclick = (e) => {
                e.stopPropagation();
                showNodePanel(node, e);
            };
        }

        drawNodes(node.left);
        drawNodes(node.right);
    }
    drawNodes(treeRoot);

    // Клик по пустому месту — скрыть панель
    svg.onclick = hideNodePanel;
}

// Панель действий у узла
function showNodePanel(node, event) {
    selectedNode = node;
    const panel = document.getElementById('nodePanel');
    const container = document.querySelector('.tree-container');
    const rect = container.getBoundingClientRect();

    // Свободные буквы (не размещённые на дереве)
    const used = Object.keys(collectTreeCodes(treeRoot));
    const freeLetters = treeLettersPool.filter(l => !used.includes(l));

    // Разветвлять можно только если глубина < 4
    const canSplit = node.depth < 4;

    let html = '';
    html += `<button class="panel-action" onclick="splitNode()" ${canSplit ? '' : 'disabled'}>Разветвить</button>`;
    freeLetters.forEach(letter => {
        if (letter !== node.letter) {
            html += `<button class="panel-action letter-btn" onclick="setNodeLetter('${letter}')">${letter}</button>`;
        }
    });
    html += `<button class="panel-action delete-btn" onclick="deleteNode()">Удалить</button>`;

    panel.innerHTML = html;

    // Показываем, чтобы узнать размеры
    panel.classList.add('visible');

    const panelHeight = panel.offsetHeight;
    const panelWidth = panel.offsetWidth;
    const containerHeight = container.offsetHeight;
    const containerWidth = container.offsetWidth;

    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    // По умолчанию — под узлом
    let panelTop = clickY + 20;
    // Если не влезает снизу — над узлом
    if (panelTop + panelHeight > containerHeight) {
        panelTop = clickY - panelHeight - 20;
    }
    // Но не выше верхнего края
    if (panelTop < 10) panelTop = 10;

    // По горизонтали
    let panelLeft = clickX;
    if (panelLeft + panelWidth > containerWidth - 10) {
        panelLeft = containerWidth - panelWidth - 10;
    }
    if (panelLeft < 10) panelLeft = 10;

    panel.style.left = panelLeft + 'px';
    panel.style.top = panelTop + 'px';
}

function hideNodePanel() {
    document.getElementById('nodePanel').classList.remove('visible');
    selectedNode = null;
}

// ----- Действия с узлом -----

function splitNode() {
    if (!selectedNode) return;
    const node = selectedNode;
    hideNodePanel();
    node.letter = null;
    node.left = createTreeNode();
    node.right = createTreeNode();
    node.left.depth = node.depth + 1;
    node.right.depth = node.depth + 1;
    renderTree();
}

function setNodeLetter(letter) {
    if (!selectedNode) return;
    const node = selectedNode;
    hideNodePanel();
    node.letter = letter;
    node.left = null;
    node.right = null;
    renderTree();
}

function deleteNode() {
    if (!selectedNode) return;
    const node = selectedNode;
    hideNodePanel();

    // Если на узле есть буква — просто убираем её
    if (node.letter) {
        node.letter = null;
        renderTree();
        return;
    }

    // Если узел пустой — удаляем его у родителя
    const info = findParent(treeRoot, node);
    if (!info) {
        // Корень — удалять нельзя
        renderTree();
        return;
    }
    if (info.side === 'left') info.parent.left = null;
    else info.parent.right = null;
    renderTree();
}

// ----- Проверка ответа -----

function checkTreeAnswer() {
    if (!treeTaskData) return;

    const studentCodes = collectTreeCodes(treeRoot);
    const userCode = document.getElementById('treeCodeInput').value
        .trim()
        .replace(/\s+/g, '');

    // 1. Все заданные буквы размещены?
    for (const letter of treeTaskData.letters) {
        if (!studentCodes[letter]) {
            return showTreeResult('error', `❌ Буква <strong>${letter}</strong> не размещена`);
        }
        if (studentCodes[letter] !== treeTaskData.codeMap[letter]) {
            return showTreeResult('error', `❌ Буква <strong>${letter}</strong> стоит не на своём месте`);
        }
    }

    // 2. Новая буква размещена?
    if (!studentCodes[treeTaskData.newLetter]) {
        return showTreeResult('error', `❌ Буква <strong>${treeTaskData.newLetter}</strong> не размещена`);
    }
    if (studentCodes[treeTaskData.newLetter] !== treeTaskData.correctAnswer) {
        return showTreeResult('error',
            `❌ Буква <strong>${treeTaskData.newLetter}</strong> стоит не на своём месте. ` +
            `Кратчайший код — <code>${treeTaskData.correctAnswer}</code>`
        );
    }

    // 3. Код введён?
    if (!userCode) {
        return showTreeResult('warning', '⚠️ Введите код для новой буквы');
    }

    // 4. Код верный?
    if (userCode !== treeTaskData.correctAnswer) {
        return showTreeResult('error',
            `❌ Код введён неверно. Посмотрите на дерево: буква ` +
            `<strong>${treeTaskData.newLetter}</strong> стоит на узле с кодом ` +
            `<code>${treeTaskData.correctAnswer}</code>`
        );
    }

    showTreeResult('success',
        `✅ <strong>Верно!</strong> Кратчайший код для буквы ` +
        `<strong>${treeTaskData.newLetter}</strong> — <code>${treeTaskData.correctAnswer}</code>`
    );
}

function showTreeResult(type, html) {
    const result = document.getElementById('treeResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ВКЛАДКА 2: Кодирование текста ==========
// ========== ИНТЕРАКТИВ №1: Маджонг ==========

// Степени двоек (10 пар)
const MAHJONG_POWERS = [
    { a: '2¹', b: '2' },
    { a: '2²', b: '4' },
    { a: '2³', b: '8' },
    { a: '2⁴', b: '16' },
    { a: '2⁵', b: '32' },
    { a: '2⁶', b: '64' },
    { a: '2⁷', b: '128' },
    { a: '2⁸', b: '256' },
    { a: '2⁹', b: '512' },
    { a: '2¹⁰', b: '1024' }
];

// Переводы единиц информации (10 пар)
const MAHJONG_UNITS = [
    { a: '1 байт', b: '8 бит' },
    { a: '1 Кбайт', b: '1024 байт' },
    { a: '1 Мбайт', b: '1024 Кбайт' },
    { a: '1 Гбайт', b: '1024 Мбайт' },
    { a: '2 байта', b: '16 бит' },
    { a: '4 байта', b: '32 бита' },
    { a: '2 Мбайт', b: '2048 Кбайт' },
    { a: '1 Кбайт', b: '2¹³ бит' },
    { a: '1 Мбайт', b: '2²³ бит' },
    { a: '1 Гбайт', b: '2³³ бит' }
];

// На поле 4×4 — 8 пар: 4 степени + 4 перевода
const MAHJONG_POWERS_COUNT = 4;
const MAHJONG_UNITS_COUNT = 4;

let mahjongState = {
    tiles: [],          // массив фишек
    selected: [],       // индексы выбранных фишек (максимум 2)
    foundPairs: 0,      // сколько пар найдено
    totalPairs: 8,      // всего пар на поле
    timerInterval: null,
    startTime: 0,
    isRunning: false,
    lock: false         // блокировка кликов во время анимации
};

// Старт новой игры
function startMahjongGame() {
    // Сбрасываем состояние
    clearInterval(mahjongState.timerInterval);
    mahjongState = {
        tiles: [],
        selected: [],
        foundPairs: 0,
        totalPairs: MAHJONG_POWERS_COUNT + MAHJONG_UNITS_COUNT,
        timerInterval: null,
        startTime: 0,
        isRunning: false,
        lock: false
    };

    // Обновляем счётчик
    document.getElementById('mahjongFound').textContent = '0';
    document.getElementById('mahjongTotal').textContent = mahjongState.totalPairs;
    document.getElementById('mahjongTime').textContent = '00:00';
    document.getElementById('mahjongResult').className = 'result-text';
    document.getElementById('mahjongResult').innerHTML = '';
    document.getElementById('mahjongGrid').classList.remove('collapsed');

    // 4 случайные степени двоек
    const shuffledPowers = [...MAHJONG_POWERS].sort(() => Math.random() - 0.5);
    const selectedPowers = shuffledPowers.slice(0, MAHJONG_POWERS_COUNT);

    // 4 случайных перевода, без дубликатов по левой части
    const shuffledUnits = [...MAHJONG_UNITS].sort(() => Math.random() - 0.5);
    const selectedUnits = [];
    const usedLeftParts = new Set();

    for (const pair of shuffledUnits) {
        if (selectedUnits.length >= MAHJONG_UNITS_COUNT) break;
        if (usedLeftParts.has(pair.a)) continue;   // пропускаем дубликат
        selectedUnits.push(pair);
        usedLeftParts.add(pair.a);
    }

    // Собираем выбранные пары
    const selectedPairs = [...selectedPowers, ...selectedUnits];

    // Собираем фишки (по 2 на пару)
    mahjongState.tiles = [];
    selectedPairs.forEach((pair, pairId) => {
        mahjongState.tiles.push({ text: pair.a, pairId, matched: false });
        mahjongState.tiles.push({ text: pair.b, pairId, matched: false });
    });

    // Перемешиваем фишки
    mahjongState.tiles.sort(() => Math.random() - 0.5);

    renderMahjongGrid();
    updateMahjongBest();
}

// Отрисовка поля
function renderMahjongGrid() {
    const grid = document.getElementById('mahjongGrid');
    grid.innerHTML = '';

    mahjongState.tiles.forEach((tile, index) => {
        const div = document.createElement('div');
        div.className = 'mahjong-tile';
        if (tile.matched) div.classList.add('hidden');
        div.textContent = tile.text;
        div.dataset.index = index;
        div.onclick = () => clickMahjongTile(index);
        grid.appendChild(div);
    });
}

// Клик по фишке
function clickMahjongTile(index) {
    // Блокировка во время анимации
    if (mahjongState.lock) return;

    const tile = mahjongState.tiles[index];
    if (tile.matched) return;

    // Если кликнули по уже выбранной — снимаем выделение
    const selectedIdx = mahjongState.selected.indexOf(index);
    if (selectedIdx !== -1) {
        mahjongState.selected.splice(selectedIdx, 1);
        document.querySelector(`.mahjong-tile[data-index="${index}"]`).classList.remove('selected');
        return;
    }

    // Если уже 2 выбраны — игнор (защита от третьего клика)
    if (mahjongState.selected.length >= 2) return;

    // Запускаем таймер при первом клике
    if (!mahjongState.isRunning) {
        startMahjongTimer();
    }

    // Добавляем в выбранные
    mahjongState.selected.push(index);
    document.querySelector(`.mahjong-tile[data-index="${index}"]`).classList.add('selected');

    // Если выбрано 2 — проверяем
    if (mahjongState.selected.length === 2) {
        checkMahjongPair();
    }
}

// Проверка пары
function checkMahjongPair() {
    const [i1, i2] = mahjongState.selected;
    const t1 = mahjongState.tiles[i1];
    const t2 = mahjongState.tiles[i2];

    const el1 = document.querySelector(`.mahjong-tile[data-index="${i1}"]`);
    const el2 = document.querySelector(`.mahjong-tile[data-index="${i2}"]`);

    mahjongState.lock = true;

    if (t1.pairId === t2.pairId) {
        // Совпали
        el1.classList.add('correct');
        el2.classList.add('correct');

        setTimeout(() => {
            t1.matched = true;
            t2.matched = true;
            el1.classList.add('hidden');
            el2.classList.add('hidden');
            el1.classList.remove('correct', 'selected');
            el2.classList.remove('correct', 'selected');

            mahjongState.foundPairs++;
            document.getElementById('mahjongFound').textContent = mahjongState.foundPairs;

            mahjongState.selected = [];
            mahjongState.lock = false;

            // Победа?
            if (mahjongState.foundPairs === mahjongState.totalPairs) {
                finishMahjongGame();
            }
        }, 400);
    } else {
        // Не совпали
        el1.classList.add('wrong');
        el2.classList.add('wrong');

        setTimeout(() => {
            el1.classList.remove('wrong', 'selected');
            el2.classList.remove('wrong', 'selected');
            mahjongState.selected = [];
            mahjongState.lock = false;
        }, 600);
    }
}

// Таймер
function startMahjongTimer() {
    mahjongState.isRunning = true;
    mahjongState.startTime = Date.now();

    mahjongState.timerInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - mahjongState.startTime) / 1000);
        document.getElementById('mahjongTime').textContent = formatMahjongTime(elapsed);
    }, 1000);
}

function formatMahjongTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

// Победа
function finishMahjongGame() {
    clearInterval(mahjongState.timerInterval);
    mahjongState.isRunning = false;

    const elapsed = Math.floor((Date.now() - mahjongState.startTime) / 1000);

    // Сохраняем лучшее время
    const best = localStorage.getItem('mahjongBest');
    if (!best || elapsed < parseInt(best)) {
        localStorage.setItem('mahjongBest', elapsed);
    }
    updateMahjongBest();

    const result = document.getElementById('mahjongResult');
    result.className = 'result-text visible success';
    result.innerHTML = `🎉 <strong>Отлично!</strong> Твоё время: <strong>${formatMahjongTime(elapsed)}</strong>`;
    document.getElementById('mahjongGrid').classList.add('collapsed');
}

// Показать лучшее время
function updateMahjongBest() {
    const best = localStorage.getItem('mahjongBest');
    const el = document.getElementById('mahjongBest');
    if (best) {
        el.textContent = formatMahjongTime(parseInt(best));
    } else {
        el.textContent = '—';
    }
}

// ========== ИНТЕРАКТИВ №2: Задача №11 ЕГЭ ==========
let passwordTaskData = null;
let passwordAttempts = 0;

// Генерация задачи
function generatePasswordTask() {
    let task = null;

    for (let attempt = 0; attempt < 200; attempt++) {
        const K = 12 + Math.floor(Math.random() * 9);       // 12..20
        const M = 2 + Math.floor(Math.random() * 1023);     // 2..1024
        const N = 100 + Math.floor(Math.random() * 401);    // 100..500

        // Находим i = ⌈log₂M⌉
        let i = 1;
        while (Math.pow(2, i) < M) i++;

        // Объём одного пароля в битах
        const bitsPerPassword = K * i;
        // Перевод в байты (вверх)
        const bytesPerPassword = Math.ceil(bitsPerPassword / 8);
        // Всего байт
        const totalBytes = bytesPerPassword * N;
        // Перевод в Кбайты (вверх)
        const totalKB = Math.ceil(totalBytes / 1024);

        // Ответ должен быть не меньше 2 Кбайт
        if (totalKB < 2) continue;
        // И не слишком большой
        if (totalKB > 1000) continue;

        task = { K, M, N, i, bitsPerPassword, bytesPerPassword, totalBytes, totalKB };
        break;
    }

    if (!task) return generatePasswordTask();

    passwordTaskData = task;
    passwordAttempts = 0;

    // Текст задачи
    document.getElementById('passwordTaskText').innerHTML = `
        <p>При регистрации в компьютерной системе каждому пользователю
        выдаётся пароль, состоящий из <strong>${task.K}</strong> символов
        и содержащий только символы из <strong>${task.M}</strong>-символьного набора.</p>
        <p>В базе данных для хранения каждого пароля отведено <strong>одинаковое
        минимально возможное целое число байт</strong>. При этом используют
        посимвольное кодирование паролей, все символы кодируют одинаковым
        минимально возможным количеством бит.</p>
        <p>Сколько <strong>Кбайт</strong> нужно для хранения <strong>${task.N}</strong> паролей?</p>
    `;

    // Сброс поля и результата
    const input = document.getElementById('passwordAnswer');
    input.value = '';
    input.disabled = false;

    const btn = document.getElementById('passwordCheckBtn');
    btn.disabled = false;

    const result = document.getElementById('passwordResult');
    result.className = 'result-text';
    result.innerHTML = '';

    updatePasswordAttempts();
}

// Обновляем счётчик попыток
function updatePasswordAttempts() {
    const el = document.getElementById('passwordAttempts');
    el.textContent = `Попытка: ${passwordAttempts + 1} из 2`;
    el.className = 'attempt-counter';
}

// Проверка ответа
function checkPasswordAnswer() {
    if (!passwordTaskData) return;

    const userAnswer = parseInt(document.getElementById('passwordAnswer').value);

    if (isNaN(userAnswer)) {
        showPasswordResult('warning', '⚠️ Введите число');
        return;
    }

    // Правильный ответ?
    if (userAnswer === passwordTaskData.totalKB) {
        showPasswordResult('success', '✅ Верно!');
        document.getElementById('passwordAnswer').disabled = true;
        document.getElementById('passwordCheckBtn').disabled = true;
        return;
    }

    // Неверный ответ
    passwordAttempts++;

    if (passwordAttempts >= 2) {
        showPasswordResult('error', '❌ Неверно!<br><br>' + buildPasswordSolution());
        document.getElementById('passwordAnswer').disabled = true;
        document.getElementById('passwordCheckBtn').disabled = true;

        const attemptsEl = document.getElementById('passwordAttempts');
        attemptsEl.textContent = 'Попытки исчерпаны. Нажмите «НОВАЯ ИГРА»';
        attemptsEl.className = 'attempt-counter exhausted';
    } else {
        showPasswordResult('error', '❌ Неверно! Попробуй ещё');
        updatePasswordAttempts();
    }
}

// Собираем пошаговое решение
function buildPasswordSolution() {
    const t = passwordTaskData;

    return `
        <strong>📝 Решение:</strong><br><br>
        1. Вес одного символа: <code>i = ⌈log₂${t.M}⌉ = ${t.i} бит</code><br>
        2. Объём одного пароля: <code>${t.K} × ${t.i} = ${t.bitsPerPassword} бит</code><br>
        3. Перевод в байты (округление вверх): <code>⌈${t.bitsPerPassword} / 8⌉ = ${t.bytesPerPassword} байт</code><br>
        4. Для ${t.N} паролей: <code>${t.bytesPerPassword} × ${t.N} = ${t.totalBytes} байт</code><br>
        5. Перевод в Кбайты (округление вверх): <code>⌈${t.totalBytes} / 1024⌉ = ${t.totalKB} Кбайт</code><br><br>
        <strong>Ответ: ${t.totalKB} Кбайт</strong>
    `;
}

function showPasswordResult(type, html) {
    const result = document.getElementById('passwordResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ВКЛАДКА 3: Кодирование изображений ==========
// ========== ИНТЕРАКТИВ №1: Собери цвет ==========

let colorTarget = { r: 0, g: 0, b: 0 };

// Перевод RGB → HEX
function rgbToHex(r, g, b) {
    const toHex = (n) => n.toString(16).padStart(2, '0').toUpperCase();
    return '#' + toHex(r) + toHex(g) + toHex(b);
}

// Генерация нового целевого цвета
function generateColorTask() {
    colorTarget = {
        r: Math.floor(Math.random() * 256),
        g: Math.floor(Math.random() * 256),
        b: Math.floor(Math.random() * 256)
    };

    // Красим эталон
    const targetBox = document.getElementById('colorTarget');
    targetBox.style.background = `rgb(${colorTarget.r}, ${colorTarget.g}, ${colorTarget.b})`;

    // HEX эталона
    document.getElementById('colorTargetHex').textContent = rgbToHex(colorTarget.r, colorTarget.g, colorTarget.b);

    // Сбрасываем ползунки в 128
    document.getElementById('sliderR').value = 128;
    document.getElementById('sliderG').value = 128;
    document.getElementById('sliderB').value = 128;

    // Обновляем текущий цвет
    updateCurrentColor();

    // Очищаем результат
    document.getElementById('colorResult').className = 'result-text';
    document.getElementById('colorResult').innerHTML = '';
}

// Обновление текущего цвета по ползункам
function updateCurrentColor() {
    const r = parseInt(document.getElementById('sliderR').value);
    const g = parseInt(document.getElementById('sliderG').value);
    const b = parseInt(document.getElementById('sliderB').value);

    document.getElementById('valueR').textContent = r;
    document.getElementById('valueG').textContent = g;
    document.getElementById('valueB').textContent = b;

    document.getElementById('colorCurrent').style.background = `rgb(${r}, ${g}, ${b})`;
    document.getElementById('colorCurrentHex').textContent = rgbToHex(r, g, b);
}

// Проверка цвета
function checkColor() {
    const r = parseInt(document.getElementById('sliderR').value);
    const g = parseInt(document.getElementById('sliderG').value);
    const b = parseInt(document.getElementById('sliderB').value);

    const diffR = r - colorTarget.r;
    const diffG = g - colorTarget.g;
    const diffB = b - colorTarget.b;

    const result = document.getElementById('colorResult');

    // Точное совпадение
    if (diffR === 0 && diffG === 0 && diffB === 0) {
        result.className = 'result-text visible success';
        result.innerHTML = '✅ <strong>Верно!</strong> Цвет подобран точно';
        return;
    }

    // В пределах ±5
    if (Math.abs(diffR) <= 5 && Math.abs(diffG) <= 5 && Math.abs(diffB) <= 5) {
        const formatDiff = (name, d) => {
            if (d === 0) return '';
            return `${name}${d > 0 ? '+' : ''}${d}`;
        };
        const parts = [
            formatDiff('R', diffR),
            formatDiff('G', diffG),
            formatDiff('B', diffB)
        ].filter(x => x !== '').join(', ');

        result.className = 'result-text visible success';
        result.innerHTML = `✅ <strong>Верно!</strong> Цвет подобран (отклонение: ${parts})`;
        return;
    }

    // Неверно
    result.className = 'result-text visible error';
    result.innerHTML = '❌ <strong>Неверно!</strong> Ваш цвет отличается от эталона. Попробуйте ещё';
}


// ========== ИНТЕРАКТИВ №2: Задача №7 (тип Б) ==========

let imageTaskData = null;
let imageAttempts = 0;

// Возможные размеры
const IMAGE_SIZES = [
    { a: 1280, b: 720 },
    { a: 1920, b: 1080 },
    { a: 2560, b: 1440 },
    { a: 3840, b: 2160 }
];

// Возможные палитры (до 1024)
const IMAGE_PALETTES = [256, 512, 1024];

// Возможные объёмы карт (Гбайт)
const IMAGE_CARDS = [4, 8, 16];

// Генерация задачи
function generateImageTask() {
    let task = null;

    for (let attempt = 0; attempt < 200; attempt++) {
        // Случайный размер, палитра и карта
        const size = IMAGE_SIZES[Math.floor(Math.random() * IMAGE_SIZES.length)];
        const N = IMAGE_PALETTES[Math.floor(Math.random() * IMAGE_PALETTES.length)];
        const M = IMAGE_CARDS[Math.floor(Math.random() * IMAGE_CARDS.length)];

        // Находим i = ⌈log₂N⌉
        let i = 1;
        while (Math.pow(2, i) < N) i++;

        // Объём одного снимка в битах
        const bitsPerPhoto = size.a * size.b * i;
        // В Гбайтах
        const gbPerPhoto = bitsPerPhoto / 8 / 1024 / 1024 / 1024;

        // Сколько снимков помещается на карту
        const photosPerCard = Math.floor(M / gbPerPhoto);

        // На карте должно влезать хотя бы 2 снимка
        if (photosPerCard < 2) continue;

        // K: от 2× до 5× снимков на карту, не кратно photosPerCard
        const minK = photosPerCard * 2;
        const maxK = photosPerCard * 5;

        let K;
        do {
            K = minK + Math.floor(Math.random() * (maxK - minK + 1));
        } while (K % photosPerCard === 0);

        // Ответ — остаток от деления
        const answer = K % photosPerCard;

        // Остаток должен быть > 0
        if (answer === 0) continue;

        task = {
            A: size.a,
            B: size.b,
            N, i, M, K,
            bitsPerPhoto,
            gbPerPhoto,
            photosPerCard,
            answer
        };
        break;
    }

    if (!task) return generateImageTask();

    imageTaskData = task;
    imageAttempts = 0;

    // Текст задачи
    document.getElementById('imageTaskText').innerHTML = `
        <p>Фотограф делает цветные фотографии размером <strong>${task.A}×${task.B}</strong>
        пикселей, используя палитру из <strong>${task.N}</strong> цветов.</p>
        <p>Для сохранения используется сменные карты памяти, каждая вмещает не более
        <strong>${task.M} Гбайт</strong>. Когда на карте остаётся недостаточно места
        для новой фотографии, карта заменяется.</p>
        <p>Фотограф сделал <strong>${task.K}</strong> снимков. Сколько снимков
        оказалось на последней карте?</p>
    `;

    // Сброс поля и результата
    const input = document.getElementById('imageAnswer');
    input.value = '';
    input.disabled = false;

    const btn = document.getElementById('imageCheckBtn');
    btn.disabled = false;

    const result = document.getElementById('imageResult');
    result.className = 'result-text';
    result.innerHTML = '';

    updateImageAttempts();
}

// Обновление счётчика попыток
function updateImageAttempts() {
    const el = document.getElementById('imageAttempts');
    el.textContent = `Попытка: ${imageAttempts + 1} из 2`;
    el.className = 'attempt-counter';
}

// Проверка ответа
function checkImageAnswer() {
    if (!imageTaskData) return;

    const userAnswer = parseInt(document.getElementById('imageAnswer').value);

    if (isNaN(userAnswer)) {
        showImageResult('warning', '⚠️ Введите число');
        return;
    }

    // Верно?
    if (userAnswer === imageTaskData.answer) {
        showImageResult('success', '✅ Верно!');
        document.getElementById('imageAnswer').disabled = true;
        document.getElementById('imageCheckBtn').disabled = true;
        return;
    }

    // Неверно
    imageAttempts++;

    if (imageAttempts >= 2) {
        // Вторая неудача — решение
        showImageResult('error', '❌ Неверно!<br><br>' + buildImageSolution());
        document.getElementById('imageAnswer').disabled = true;
        document.getElementById('imageCheckBtn').disabled = true;

        const attemptsEl = document.getElementById('imageAttempts');
        attemptsEl.textContent = 'Попытки исчерпаны. Нажмите «НОВАЯ ИГРА»';
        attemptsEl.className = 'attempt-counter exhausted';
    } else {
        showImageResult('error', '❌ Неверно! Попробуй ещё');
        updateImageAttempts();
    }
}

// Пошаговое решение
function buildImageSolution() {
    const t = imageTaskData;

    // Объём карты в битах
    const cardBits = t.M * 8 * 1024 * 1024 * 1024;

    // Количество снимков на карте (дробное и целое)
    const photosExact = cardBits / t.bitsPerPhoto;
    const photosPerCard = Math.floor(photosExact);

    // Остаток
    const remainder = t.K % photosPerCard;

    return `
        <strong>📝 Решение:</strong><br><br>
        1. Глубина цвета: <code>i = ⌈log₂${t.N}⌉ = ${t.i} бит</code><br>
        2. Объём одного снимка: <code>${t.A} × ${t.B} × ${t.i} = ${t.bitsPerPhoto} бит</code><br>
        3. Объём карты в битах: <code>${t.M} × 8 × 1024 × 1024 × 1024 = ${cardBits} бит</code><br>
        4. Снимков на одной карте: <code>${cardBits} ÷ ${t.bitsPerPhoto} ≈ ${photosExact.toFixed(2)}</code><br>
           Целых снимков: ${photosPerCard}<br>
        5. Остаток: <code>${t.K} mod ${photosPerCard} = ${remainder}</code><br><br>
        <strong>Ответ: ${remainder} снимков</strong>
    `;
}

function showImageResult(type, html) {
    const result = document.getElementById('imageResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ВКЛАДКА 4: Кодирование звука ==========
// ========== ИНТЕРАКТИВ №1: Восстанови звук ==========

let soundTarget = { f: 32, i: 16 }; // пороговые значения

// Web Audio API
let soundAudioCtx = null;

// Обновление визуализации
function updateSoundPreview() {
    const f = parseInt(document.getElementById('soundFreq').value);
    const i = parseInt(document.getElementById('soundDepth').value);

    document.getElementById('soundFreqVal').textContent = f + ' кГц';
    document.getElementById('soundDepthVal').textContent = i + ' бит';

    // Качество: 0–100
    const fQuality = Math.min(1, (f - 8) / (32 - 8));
    const iQuality = Math.min(1, (i - 8) / (16 - 8));
    const quality = Math.round(((fQuality + iQuality) / 2) * 100);

    const statusEl = document.getElementById('soundStatus');
    if (quality < 50) {
        statusEl.textContent = '📞 Плохо';
        statusEl.style.color = '#e74c3c';
    } else if (quality < 90) {
        statusEl.textContent = '📻 Средне';
        statusEl.style.color = '#f39c12';
    } else {
        statusEl.textContent = '🎵 Отлично';
        statusEl.style.color = '#27ae60';
    }

    document.getElementById('soundQuality').textContent = quality + '%';

    drawSoundWave(f, i);
}

// Отрисовка волны
function drawSoundWave(f, i) {
    const canvas = document.getElementById('soundCanvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Ось
    ctx.strokeStyle = '#e0e0e0';
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();

    // Эталонная волна (серая, плавная)
    ctx.strokeStyle = '#bdc3c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x++) {
        const t = x / W * Math.PI * 6;
        const y = H / 2 - Math.sin(t) * (H / 2) * 0.7;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Текущая волна (синяя, ступенчатая)
    const points = Math.max(6, Math.floor((f / 48) * 40)); // количество точек
    const step = W / points;
    const amplitude = (H / 2) * 0.7;

    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 2;
    ctx.beginPath();

    for (let x = 0; x <= W; x += step) {
        const t = x / W * Math.PI * 6;
        let y = H / 2 - Math.sin(t) * amplitude;

        // Квантование (округление по глубине)
        const levels = Math.pow(2, i);
        y = Math.round(y * levels / H) * H / levels;

        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Точки
    ctx.fillStyle = '#e74c3c';
    for (let x = 0; x <= W; x += step) {
        const t = x / W * Math.PI * 6;
        let y = H / 2 - Math.sin(t) * amplitude;
        const levels = Math.pow(2, i);
        y = Math.round(y * levels / H) * H / levels;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Проигрывание звука
function playSoundDemo(type) {
    if (!soundAudioCtx) {
        soundAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (soundAudioCtx.state === 'suspended') soundAudioCtx.resume();

    let f, i;
    if (type === 'etalon') {
        f = 48;
        i = 24;
    } else {
        f = parseInt(document.getElementById('soundFreq').value);
        i = parseInt(document.getElementById('soundDepth').value);
    }

    const duration = 1.5;
    const sampleRate = soundAudioCtx.sampleRate;
    const totalSamples = Math.floor(sampleRate * duration);

    const buffer = soundAudioCtx.createBuffer(1, totalSamples, sampleRate);
    const data = buffer.getChannelData(0);

    const targetFreq = f * 1000;
    const targetDepth = i;

    for (let s = 0; s < totalSamples; s++) {
        const t = s / sampleRate;
        const envelope = Math.exp(-1.5 * t);

        let sample = 0;
        sample += Math.sin(2 * Math.PI * 440 * t) * 0.3;
        sample += Math.sin(2 * Math.PI * 880 * t) * 0.2;
        sample += Math.sin(2 * Math.PI * 1760 * t) * 0.15;
        sample += Math.sin(2 * Math.PI * 3520 * t) * 0.1;
        sample += Math.sin(2 * Math.PI * 7040 * t) * 0.05;
        sample *= envelope;

        // Дискретизация (прореживание)
        const step = Math.max(1, Math.floor(sampleRate / targetFreq));
        const sampledIndex = Math.floor(s / step) * step;
        const sampledT = sampledIndex / sampleRate;

        let sampled = 0;
        sampled += Math.sin(2 * Math.PI * 440 * sampledT) * 0.3;
        sampled += Math.sin(2 * Math.PI * 880 * sampledT) * 0.2;
        sampled += Math.sin(2 * Math.PI * 1760 * sampledT) * 0.15;
        sampled += Math.sin(2 * Math.PI * 3520 * sampledT) * 0.1;
        sampled += Math.sin(2 * Math.PI * 7040 * sampledT) * 0.05;
        sampled *= Math.exp(-1.5 * sampledT);

        // Квантование
        const levels = Math.pow(2, targetDepth);
        const maxVal = 0.8;
        let quantized = Math.round(sampled * levels / (2 * maxVal)) * (2 * maxVal) / levels;
        if (quantized > 1) quantized = 1;
        if (quantized < -1) quantized = -1;

        data[s] = quantized;
    }

    const source = soundAudioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(soundAudioCtx.destination);
    source.start();
}

// ========== ИНТЕРАКТИВ №2: Задача №7 (экономия) ==========

let audioTaskData = null;
let audioAttempts = 0;

// Возможные значения
const AUDIO_TIMES_1 = [120, 180, 240, 300, 360];           // секунды (2-6 мин)
const AUDIO_TIMES_2 = [100, 150, 200, 250, 300];           // секунды
const AUDIO_FREQS = [8000, 16000, 32000, 48000, 96000];
const AUDIO_DEPTHS = [8, 16, 21, 24, 32];
const AUDIO_CHANNELS = [1, 2, 4];

// Генерация задачи
function generateAudioTask() {
    let task = null;

    for (let attempt = 0; attempt < 200; attempt++) {
        const t1 = AUDIO_TIMES_1[Math.floor(Math.random() * AUDIO_TIMES_1.length)];
        const t2 = AUDIO_TIMES_2[Math.floor(Math.random() * AUDIO_TIMES_2.length)];
        const f1 = AUDIO_FREQS[Math.floor(Math.random() * AUDIO_FREQS.length)];
        const f2 = AUDIO_FREQS[Math.floor(Math.random() * AUDIO_FREQS.length)];
        const i1 = AUDIO_DEPTHS[Math.floor(Math.random() * AUDIO_DEPTHS.length)];
        const i2 = AUDIO_DEPTHS[Math.floor(Math.random() * AUDIO_DEPTHS.length)];
        const S1 = AUDIO_CHANNELS[Math.floor(Math.random() * AUDIO_CHANNELS.length)];
        const S2 = AUDIO_CHANNELS[Math.floor(Math.random() * AUDIO_CHANNELS.length)];
        const N = 10 + Math.floor(Math.random() * 91); // 10..100

        // Объём одного трека ДО и ПОСЛЕ (в битах)
        const bitsBefore = f1 * i1 * t1 * S1;
        const bitsAfter = f2 * i2 * t2 * S2;

        // Файл после сжатия должен быть меньше
        if (bitsAfter >= bitsBefore) continue;

        // Экономия на одном треке (в битах)
        const savedPerTrack = bitsBefore - bitsAfter;

        // Экономия на всех треках (в битах)
        const savedTotalBits = savedPerTrack * N;

        // В Гбайтах
        const savedGB = savedTotalBits / 8 / 1024 / 1024 / 1024;

        // Ответ — целая часть
        const answer = Math.floor(savedGB);

        // Экономия должна быть > 0
        if (answer <= 0) continue;

        // Экономия должна быть не слишком большой
        if (answer > 1000) continue;

        task = {
            t1, t2, f1, f2, i1, i2, S1, S2, N,
            bitsBefore, bitsAfter, savedPerTrack,
            savedTotalBits, savedGB, answer
        };
        break;
    }

    if (!task) return generateAudioTask();

    audioTaskData = task;
    audioAttempts = 0;

    // Перевод в читаемый вид
    const chName = (s) => s === 1 ? 'моно' : s === 2 ? 'стерео' : 'квадро';

    // Текст задачи
    document.getElementById('audioTaskText').innerHTML = `
        <p>На компьютер был сохранён звуковой файл длительностью
        <strong>${formatTime(task.t1)}</strong> в формате <strong>${chName(task.S1)}</strong>,
        частотой дискретизации <strong>${task.f1 / 1000} кГц</strong>,
        <strong>${task.i1}-битным</strong> разрешением.</p>
        <p>Для отправки файл сжали и передали с изменёнными параметрами:
        продолжительность — <strong>${formatTime(task.t2)}</strong>,
        глубина — <strong>${task.i2} бит</strong>,
        частота — <strong>${task.f2 / 1000} кГц</strong>,
        формат — <strong>${chName(task.S2)}</strong>.</p>
        <p>Сколько Гбайт удалось сэкономить при отправке <strong>${task.N}</strong> треков?
        В ответе запишите только целую часть числа.</p>
    `;

    // Сброс
    const input = document.getElementById('audioAnswer');
    input.value = '';
    input.disabled = false;
    document.getElementById('audioCheckBtn').disabled = false;

    const result = document.getElementById('audioResult');
    result.className = 'result-text';
    result.innerHTML = '';

    updateAudioAttempts();
}

// Время в читаемый вид
function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m === 0) return s + ' с';
    if (s === 0) return m + ' мин';
    return m + ' мин ' + s + ' с';
}

// Обновление счётчика
function updateAudioAttempts() {
    const el = document.getElementById('audioAttempts');
    el.textContent = `Попытка: ${audioAttempts + 1} из 2`;
    el.className = 'attempt-counter';
}

// Проверка
function checkAudioAnswer() {
    if (!audioTaskData) return;

    const userAnswer = parseInt(document.getElementById('audioAnswer').value);

    if (isNaN(userAnswer)) {
        showAudioResult('warning', '⚠️ Введите число');
        return;
    }

    if (userAnswer === audioTaskData.answer) {
        showAudioResult('success', '✅ Верно!');
        document.getElementById('audioAnswer').disabled = true;
        document.getElementById('audioCheckBtn').disabled = true;
        return;
    }

    audioAttempts++;

    if (audioAttempts >= 2) {
        showAudioResult('error', '❌ Неверно!<br><br>' + buildAudioSolution());
        document.getElementById('audioAnswer').disabled = true;
        document.getElementById('audioCheckBtn').disabled = true;

        const attemptsEl = document.getElementById('audioAttempts');
        attemptsEl.textContent = 'Попытки исчерпаны. Нажмите «НОВАЯ ИГРА»';
        attemptsEl.className = 'attempt-counter exhausted';
    } else {
        showAudioResult('error', '❌ Неверно! Попробуй ещё');
        updateAudioAttempts();
    }
}

// Пошаговое решение
function buildAudioSolution() {
    const t = audioTaskData;
    const chName = (s) => s === 1 ? 'моно' : s === 2 ? 'стерео' : 'квадро';

    return `
        <strong>📝 Решение:</strong><br><br>
        1. Объём одного трека до сжатия:<br>
        <code>${t.f1} × ${t.i1} × ${t.t1} × ${t.S1} = ${t.bitsBefore} бит</code><br>
        2. Объём одного трека после сжатия:<br>
        <code>${t.f2} × ${t.i2} × ${t.t2} × ${t.S2} = ${t.bitsAfter} бит</code><br>
        3. Экономия на одном треке:<br>
        <code>${t.bitsBefore} − ${t.bitsAfter} = ${t.savedPerTrack} бит</code><br>
        4. Экономия на ${t.N} треках:<br>
        <code>${t.savedPerTrack} × ${t.N} = ${t.savedTotalBits} бит</code><br>
        5. Перевод в Гбайты:<br>
        <code>${t.savedTotalBits} ÷ 8 ÷ 1024 ÷ 1024 ÷ 1024 ≈ ${t.savedGB.toFixed(4)} Гбайт</code><br>
        6. Целая часть: <strong>${t.answer}</strong><br><br>
        <strong>Ответ: ${t.answer} Гбайт</strong>
    `;
}

function showAudioResult(type, html) {
    const result = document.getElementById('audioResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ВКЛАДКА 5: Кодирование чисел ==========
// ========== ИНТЕРАКТИВ №1: Дополнительный код (сборка из битов) ==========
let numTaskData = {
    target: -37,
    bits: [0, 0, 0, 0, 0, 0, 0, 0],
    attempts: 0
};

// Генерация задания
function generateNumTask() {
    // Случайное отрицательное число от -1 до -128
    const num = -(1 + Math.floor(Math.random() * 128));

    numTaskData = {
        target: num,
        bits: [0, 0, 0, 0, 0, 0, 0, 0],
        attempts: 0
    };

    document.getElementById('numTarget').textContent = num;
    document.getElementById('numResult').className = 'result-text';
    document.getElementById('numResult').innerHTML = '';

    renderNumBits();
}

// Отрисовка битов
function renderNumBits() {
    const container = document.getElementById('numBitsContainer');
    container.innerHTML = '';

    numTaskData.bits.forEach((bit, i) => {
        const div = document.createElement('div');
        div.className = 'bit-switch';
        if (i === 0) div.classList.add('sign-bit');
        if (bit === 1) div.classList.add('active');
        div.textContent = bit;
        div.dataset.index = i;
        div.onclick = () => toggleNumBit(i);
        container.appendChild(div);
    });

    updateNumValue();
}

// Клик по биту
function toggleNumBit(index) {
    numTaskData.bits[index] = numTaskData.bits[index] === 0 ? 1 : 0;
    renderNumBits();
}

// Знаковое значение (для отображения текущего числа)
function getSignedValue(bits) {
    const str = bits.join('');
    let val = parseInt(str, 2);
    if (bits[0] === 1) val = val - 256;
    return val;
}

// Обновление текущего значения
function updateNumValue() {
    const val = getSignedValue(numTaskData.bits);
    document.getElementById('numCurrentValue').textContent = val;
}

// Проверка
function checkNumAnswer() {
    if (!numTaskData) return;

    const currentBits = numTaskData.bits.join('');
    const absNum = Math.abs(numTaskData.target);

    // Считаем правильный дополнительный код
    const inverted = absNum.toString(2).padStart(8, '0')
        .split('').map(b => b === '0' ? '1' : '0').join('');
    const correctCode = (parseInt(inverted, 2) + 1).toString(2).padStart(8, '0').slice(-8);

    if (currentBits === correctCode) {
        showNumResult('success', '✅ Верно!');
        return;
    }

    // Неверно
    numTaskData.attempts++;

    if (numTaskData.attempts >= 2) {
        const solution = `
            <strong>📝 Решение:</strong><br><br>
            1. Модуль: <code>${absNum} = ${absNum.toString(2).padStart(8, '0')}</code><br>
            2. Инверсия: <code>${inverted}</code><br>
            3. +1: <code>${correctCode}</code><br><br>
            <strong>Ответ: ${correctCode}</strong>
        `;
        showNumResult('error', '❌ Неверно!<br><br>' + solution);
    } else {
        showNumResult('error', '❌ Неверно! Попробуй ещё');
    }
}

function showNumResult(type, html) {
    const result = document.getElementById('numResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}


// ========== ИНТЕРАКТИВ №2: Плавающая запятая ==========
let floatTaskData = null;

// Генерация задания
function generateFloatTask() {
    let task = null;

    for (let attempt = 0; attempt < 200; attempt++) {
        // Мантисса: 1,xxx (3 бита после запятой)
        const mantissaBits = [];
        for (let i = 0; i < 3; i++) {
            mantissaBits.push(Math.random() < 0.5 ? 0 : 1);
        }

        // Порядок: 1..4
        const exp = 1 + Math.floor(Math.random() * 4);

        // Сдвигаем запятую на exp позиций вправо
        // Мантисса: 1,<bits>
        // После сдвига: 1<bits[0..exp-2]>,<остаток>
        // Если exp > 3, то дополняем нулями и запятая уходит в конец

        const mantissaStr = '1' + mantissaBits.join(''); // например, "1101"
        let shifted;

        if (exp >= 3) {
            // Сдвиг на 3 и больше — запятая уходит за пределы
            shifted = mantissaStr + '0'.repeat(exp - 3);
        } else {
            // Сдвиг на 1 или 2
            const leftPart = mantissaStr.slice(0, exp + 1);
            const rightPart = mantissaStr.slice(exp + 1);
            if (rightPart.length === 0) {
                shifted = leftPart;
            } else {
                shifted = leftPart + ',' + rightPart;
            }
        }

        // Проверяем: результат должен быть целым
        // (после сдвига дробной части не должно быть)
        if (shifted.includes(',')) continue;

        // Считаем десятичное значение
        const decimalValue = parseInt(shifted, 2);

        // Проверяем, что целое (и не 0)
        if (decimalValue === 0) continue;

        // Формируем строку для отображения
        const mantissaStrDisplay = mantissaBits.join('');
        // const expression = `1,${mantissaStrDisplay}₂ × 2^${exp}`;
        const expression = `1,${mantissaStrDisplay}₂ × 2<sup>${exp}</sup>`;

        task = {
            expression,
            mantissaBits,
            exp,
            answer: decimalValue,
            attempts: 0
        };
        break;
    }

    if (!task) return generateFloatTask();

    floatTaskData = task;

    // document.getElementById('floatTarget').textContent = task.expression;
    document.getElementById('floatTarget').innerHTML = task.expression;
    document.getElementById('floatAnswer').value = '';
    document.getElementById('floatAnswer').disabled = false;
    document.getElementById('floatCheckBtn').disabled = false;

    const result = document.getElementById('floatResult');
    result.className = 'result-text';
    result.innerHTML = '';

    updateFloatAttempts();
}

// Счётчик попыток
function updateFloatAttempts() {
    const el = document.getElementById('floatAttempts');
    el.textContent = `Попытка: ${floatTaskData.attempts + 1} из 2`;
    el.className = 'attempt-counter';
}

// Проверка
function checkFloatAnswer() {
    if (!floatTaskData) return;

    const userAnswer = parseInt(document.getElementById('floatAnswer').value);

    if (isNaN(userAnswer)) {
        showFloatResult('warning', '⚠️ Введите число');
        return;
    }

    if (userAnswer === floatTaskData.answer) {
        showFloatResult('success', '✅ Верно!');
        document.getElementById('floatAnswer').disabled = true;
        document.getElementById('floatCheckBtn').disabled = true;
        return;
    }

    // Неверно
    floatTaskData.attempts++;

    if (floatTaskData.attempts >= 2) {
        showFloatResult('error', '❌ Неверно!<br><br>' + buildFloatSolution());
        document.getElementById('floatAnswer').disabled = true;
        document.getElementById('floatCheckBtn').disabled = true;

        const attemptsEl = document.getElementById('floatAttempts');
        attemptsEl.textContent = 'Попытки исчерпаны. Нажмите «НОВАЯ ИГРА»';
        attemptsEl.className = 'attempt-counter exhausted';
    } else {
        showFloatResult('error', '❌ Неверно! Попробуй ещё');
        updateFloatAttempts();
    }
}

// Решение
function buildFloatSolution() {
    const t = floatTaskData;
    const mantissaStr = '1' + t.mantissaBits.join('');
    const shifted = (() => {
        if (t.exp >= 3) {
            return mantissaStr + '0'.repeat(t.exp - 3);
        } else {
            const leftPart = mantissaStr.slice(0, t.exp + 1);
            const rightPart = mantissaStr.slice(t.exp + 1);
            return rightPart.length === 0 ? leftPart : leftPart + ',' + rightPart;
        }
    })();

    return `
        <strong>📝 Решение:</strong><br><br>
        1. Мантисса: <code>1,${t.mantissaBits.join('')}₂</code><br>
        2. Сдвигаем запятую на ${t.exp} позиций вправо:<br>
        <code>${shifted}</code><br>
        3. Переводим в десятичную:<br>
        <code>${shifted}₂ = ${t.answer}₁₀</code><br><br>
        <strong>Ответ: ${t.answer}</strong>
    `;
}

function showFloatResult(type, html) {
    const result = document.getElementById('floatResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ВКЛАДКА 6: Сжатие информации ==========
// ========== ИНТЕРАКТИВ №1: RLE ==========
let rleTaskData = null;

// Генерация задания
function generateRLETask() {
    const lettersPool = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];
    
    // 1. Перемешиваем пул и разделяем буквы по ролям
    const shuffledPool = [...lettersPool].sort(() => Math.random() - 0.5);
    
    // 2 буквы для серий повторов
    const seriesLetters = [shuffledPool[0], shuffledPool[1]]; 
    
    // От 2 до 4 букв для монолитного островка (литералов)
    const literalCount = 2 + Math.floor(Math.random() * 3); 
    const literalLetters = shuffledPool.slice(2, 2 + literalCount);

    // 2. Генерируем две серии (длина от 2 до 6)
    const series1 = {
        letter: seriesLetters[0],
        count: 2 + Math.floor(Math.random() * 5) // 2..6
    };
    const series2 = {
        letter: seriesLetters[1],
        count: 2 + Math.floor(Math.random() * 5) // 2..6
    };

    // 3. Формируем монолитный "островок" из литералов
    const literalBlock = literalLetters.join('');

    // 4. Собираем "кирпичи" и перемешиваем их (чтобы серии были в случайном порядке)
    const blocks = [
        series1.letter.repeat(series1.count),
        series2.letter.repeat(series2.count),
        literalBlock
    ].sort(() => Math.random() - 0.5);

    // Формируем исходную строку
    const original = blocks.join('');

    // 5. Кодируем в байтовый формат
    let compressed = '';
    
    blocks.forEach(block => {
        const firstChar = block[0];
        const isSeries = block.split('').every(c => c === firstChar);
        
        if (isSeries) {
            // Это серия повторов (флаг 1)
            const control = (128 + block.length).toString(2).padStart(8, '0');
            compressed += control + firstChar;
        } else {
            // Это литералы (флаг 0)
            const control = block.length.toString(2).padStart(8, '0');
            compressed += control + block;
        }
    });

    // Сохраняем в состояние
    rleTaskData = {
        original,
        compressed,
        blocks, // Сохраняем блоки для красивого решения
        attempts: 0
    };

    // Обновляем интерфейс
    document.getElementById('rleTarget').textContent = original;
    document.getElementById('rleAnswer').value = '';
    document.getElementById('rleAnswer').disabled = false;
    document.getElementById('rleCheckBtn').disabled = false;

    const result = document.getElementById('rleResult');
    result.className = 'result-text';
    result.innerHTML = '';

    updateRLEAttempts();
}

// Счётчик попыток
function updateRLEAttempts() {
    const el = document.getElementById('rleAttempts');
    el.textContent = `Попытка: ${rleTaskData.attempts + 1} из 2`;
    el.className = 'attempt-counter';
}

// Проверка
function checkRLEAnswer() {
    if (!rleTaskData) return;

    const userAnswer = document.getElementById('rleAnswer').value.trim().replace(/\s+/g, '').toUpperCase();

    if (!userAnswer) {
        showRLEResult('warning', '⚠️ Введите ответ');
        return;
    }

    if (userAnswer === rleTaskData.compressed) {
        showRLEResult('success', '✅ Верно!');
        document.getElementById('rleAnswer').disabled = true;
        document.getElementById('rleCheckBtn').disabled = true;
        return;
    }

    // Неверно
    rleTaskData.attempts++;

    if (rleTaskData.attempts >= 2) {
        showRLEResult('error', '❌ Неверно!<br><br>' + buildRLESolution());
        document.getElementById('rleAnswer').disabled = true;
        document.getElementById('rleCheckBtn').disabled = true;

        const attemptsEl = document.getElementById('rleAttempts');
        attemptsEl.textContent = 'Попытки исчерпаны. Нажмите «НОВАЯ ИГРА»';
        attemptsEl.className = 'attempt-counter exhausted';
    } else {
        showRLEResult('error', '❌ Неверно! Попробуй ещё');
        updateRLEAttempts();
    }
}

// Решение
function buildRLESolution() {
    const t = rleTaskData;
    let steps = '';

    t.blocks.forEach((block, i) => {
        const firstChar = block[0];
        const isSeries = block.split('').every(c => c === firstChar);
        
        if (isSeries) {
            const control = (128 + block.length).toString(2).padStart(8, '0');
            steps += `${i + 1}. <code>${block}</code> → серия: <code>${control}</code> + <code>${firstChar}</code> (${block.length}${firstChar})<br>`;
        } else {
            const control = block.length.toString(2).padStart(8, '0');
            steps += `${i + 1}. <code>${block}</code> → литералы: <code>${control}</code> + <code>${block}</code> (${block.length} букв)<br>`;
        }
    });

    return `
        <strong>📝 Решение:</strong><br><br>
        ${steps}<br>
        <strong>Сжатая строка:</strong><br>
        <code>${t.compressed}</code>
    `;
}

function showRLEResult(type, html) {
    const result = document.getElementById('rleResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}


// ========== ИНТЕРАКТИВ №2: Хаффман ==========
let huffmanForest = [];   // Лес (набор независимых деревьев)
let huffmanNextId = 0;    // ID для новых узлов
let huffmanSelected = []; // Выбранные листья
let huffmanTaskData = null;

function generateHuffmanTask() {
    const letters = ['А', 'Б', 'В', 'Г'];
    let freqs;
    do {
        freqs = letters.map(() => 1 + Math.floor(Math.random() * 5));
    } while (new Set(freqs).size !== freqs.length);

    // СОХРАНЯЕМ исходные частоты для проверки
    huffmanTaskData = {
        initialFreqs: {}
    };
    letters.forEach((l, i) => {
        huffmanTaskData.initialFreqs[l] = freqs[i];
    });

    huffmanNextId = 0;
    huffmanForest = letters.map((l, i) => ({
        id: huffmanNextId++,
        ch: l,
        w: freqs[i]
    }));
    
    huffmanSelected = [];

    document.getElementById('huffmanTaskText').innerHTML = `
        <p>Даны символы и их частоты:</p>
        <p style="text-align: center; font-size: 1.2rem; margin: 10px 0;">
            ${letters.map((l, i) => `<strong>${l}</strong> = ${freqs[i]}`).join(', &nbsp;&nbsp;')}
        </p>
        <p>Кликайте по <strong>двум узлам</strong>, чтобы объединить их.<br>Когда останется один корень — нажмите <strong>«ПРОВЕРИТЬ»</strong>.</p>
    `;

    document.getElementById('huffmanResult').className = 'result-text';
    document.getElementById('huffmanResult').innerHTML = '';
    
    renderHuffmanTree();
}

function renderHuffmanTree() {
    const svg = document.getElementById('huffmanSvg');
    const NS = 'http://www.w3.org/2000/svg';
    svg.innerHTML = '';

    // --- 1. РАСЧЁТ КООРДИНАТ (Рекурсивно) ---
    let slot = 0;
    let maxDepth = 0;
    let nodes = [];

    function walk(node, depth) {
        maxDepth = Math.max(maxDepth, depth);
        if (!node.left) {
            node.x = slot++;
        } else {
            walk(node.left, depth + 1);
            walk(node.right, depth + 1);
            node.x = (node.left.x + node.right.x) / 2;
        }
        node.depth = depth;
        nodes.push(node);
    }

    huffmanForest.forEach(tree => {
        walk(tree, 0);
        slot += 0.6; // Отступ между деревьями в лесу
    });

    // Проверка ширины экрана: на мобильных — вертикальный layout, на десктопе — горизонтальный
    const isMobile = window.innerWidth < 992;
    
    let xs, ys;
    if (isMobile) {
        // Мобильный: глубина → X (вбок), слот → Y (вниз) — вертикальное дерево
        xs = (d) => 40 + d * Math.min(100, 600 / Math.max(1, maxDepth));
        ys = (x) => 40 + (x / Math.max(1, slot - 0.6)) * 320;
    } else {
        // Десктоп: слот → X (вбок), глубина → Y (вниз) — горизонтальное дерево (как было)
        xs = (x) => 40 + (x / Math.max(1, slot - 0.6)) * 700;
        ys = (d) => 40 + d * Math.min(70, 300 / Math.max(1, maxDepth));
    }

    // --- 2. РИСУЕМ СВЯЗИ И УЗЛЫ ---
    nodes.forEach(n => {
        if (n.left) {
            [[n.left, '0'], [n.right, '1']].forEach(([child, bit]) => {
                const line = document.createElementNS(NS, 'line');
                // Адаптивные координаты в зависимости от ширины экрана
                if (isMobile) {
                    // Мобильный: глубина → X, слот → Y
                    line.setAttribute('x1', xs(n.depth)); line.setAttribute('y1', ys(n.x));
                    line.setAttribute('x2', xs(child.depth)); line.setAttribute('y2', ys(child.x));
                } else {
                    // Десктоп: слот → X, глубина → Y
                    line.setAttribute('x1', xs(n.x)); line.setAttribute('y1', ys(n.depth));
                    line.setAttribute('x2', xs(child.x)); line.setAttribute('y2', ys(child.depth));
                }
                svg.appendChild(line);

                const t = document.createElementNS(NS, 'text');
                t.setAttribute('class', 'bit-label');
                if (isMobile) {
                    t.setAttribute('x', (xs(n.depth) + xs(child.depth)) / 2 + (bit === '0' ? -8 : 8));
                    t.setAttribute('y', (ys(n.x) + ys(child.x)) / 2);
                } else {
                    t.setAttribute('x', (xs(n.x) + xs(child.x)) / 2 + (bit === '0' ? -8 : 8));
                    t.setAttribute('y', (ys(n.depth) + ys(child.depth)) / 2);
                }
                t.textContent = bit;
                svg.appendChild(t);
            });
        }

        // КЛЮЧЕВОЕ: Узел активен, если он является корнем одного из деревьев в лесу
        const isActive = huffmanForest.some(tree => tree.id === n.id);
        const isSelected = huffmanSelected.includes(n.id);

        const g = document.createElementNS(NS, 'g');
        
        if (isActive) {
            g.setAttribute('class', 'active-node' + (isSelected ? ' selected' : ''));
            g.onclick = (e) => {
                e.stopPropagation();
                toggleHuffmanNode(n.id);
            };
        } else {
            g.setAttribute('class', 'merged-node');
        }
        
        // Адаптивная трансформация в зависимости от ширины экрана
        if (isMobile) {
            // Мобильный: глубина → X, слот → Y
            g.setAttribute('transform', `translate(${xs(n.depth)}, ${ys(n.x)})`);
        } else {
            // Десктоп: слот → X, глубина → Y
            g.setAttribute('transform', `translate(${xs(n.x)}, ${ys(n.depth)})`);
        }

        let innerHtml = `<circle r="20"></circle>`;
        if (!n.left) {
            innerHtml += `<text class="char-text">${n.ch}</text>`;
            innerHtml += `<text class="freq-text" y="30">${n.w}</text>`;
        } else {
            innerHtml += `<text class="char-text">${n.w}</text>`;
        }
        g.innerHTML = innerHtml;
        svg.appendChild(g);
    });
}

function toggleHuffmanNode(id) {
    // Проверяем, можно ли кликнуть (узел должен быть в лесу)
    let targetNode = huffmanForest.find(t => t.id === id);
    if (!targetNode) return;

    const pos = huffmanSelected.indexOf(id);
    if (pos !== -1) {
        // Если кликнули повторно — снимаем выделение
        huffmanSelected.splice(pos, 1);
    } else {
        // Добавляем в выделенные
        huffmanSelected.push(id);
        
        // Если это второй клик — СРАЗУ объединяем
        if (huffmanSelected.length === 2) {
            executeMerge();
        }
    }
    renderHuffmanTree();
}

function executeMerge() {
    let n1 = null, n2 = null;
    huffmanForest.forEach((tree) => {
        if (tree.id === huffmanSelected[0]) n1 = tree;
        if (tree.id === huffmanSelected[1]) n2 = tree;
    });

    if (!n1 || !n2) return;

    // Создаем новый узел
    const newWeight = n1.w + n2.w;
    const newNode = {
        id: huffmanNextId++,
        w: newWeight,
        left: n1,
        right: n2
    };

    // Удаляем старые из леса и добавляем новый
    huffmanForest = huffmanForest.filter(t => t !== n1 && t !== n2);
    huffmanForest.push(newNode);

    huffmanSelected = [];
    
    // Выводим информацию об объединении
    const name1 = n1.left ? `(${n1.w})` : `${n1.ch}(${n1.w})`;
    const name2 = n2.left ? `(${n2.w})` : `${n2.ch}(${n2.w})`;
    showHuffmanResult('info', `Объединено: ${name1} + ${name2} = <strong>${newWeight}</strong>`);
}

function checkHuffmanAnswer() {
    if (huffmanForest.length !== 1) {
        showHuffmanResult('warning', '⚠️ Дерево построено не до конца. Соедините все оставшиеся узлы, пока не останется один корень.');
        return;
    }

    // 1. Собираем длины кодов (глубины) и сами коды
    const userDepths = {};
    const userCodes = {};
    
    function traverseUser(node, depth, code) {
        if (!node.left) {
            userDepths[node.ch] = depth;
            userCodes[node.ch] = code || '0'; // Если вдруг буква одна
        } else {
            traverseUser(node.left, depth + 1, code + '0');
            traverseUser(node.right, depth + 1, code + '1');
        }
    }
    traverseUser(huffmanForest[0], 0, '');

    // 2. Строим эталонное дерево Хаффмана "в фоне"
    let refNodes = Object.keys(huffmanTaskData.initialFreqs).map(ch => ({
        ch: ch,
        w: huffmanTaskData.initialFreqs[ch]
    }));
    
    while (refNodes.length > 1) {
        refNodes.sort((a, b) => a.w - b.w);
        const left = refNodes.shift();
        const right = refNodes.shift();
        refNodes.push({
            w: left.w + right.w,
            left: left,
            right: right
        });
    }

    // 3. Собираем эталонные длины кодов
    const refDepths = {};
    function traverseRef(node, depth) {
        if (!node.left) {
            refDepths[node.ch] = depth;
        } else {
            traverseRef(node.left, depth + 1);
            traverseRef(node.right, depth + 1);
        }
    }
    traverseRef(refNodes[0], 0);

    // 4. Сравниваем длины кодов
    let isCorrect = true;
    for (const ch in refDepths) {
        if (userDepths[ch] !== refDepths[ch]) {
            isCorrect = false;
            break;
        }
    }

    if (isCorrect) {
        // Формируем красивый список кодов
        const codesList = Object.keys(userCodes)
            .sort() // Сортируем по алфавиту (А, Б, В, Г)
            .map(ch => `<strong>${ch}</strong> = <code>${userCodes[ch]}</code>`)
            .join(', &nbsp;&nbsp;');

        showHuffmanResult('success', 
            `✅ <strong>Верно!</strong> Дерево построено правильно!<br><br>
             <strong>Коды символов:</strong><br>
             ${codesList}`
        );
    } else {
        showHuffmanResult('error', '❌ <strong>Неверно!</strong> При объединении узлов нужно каждый раз выбирать <strong>два узла с наименьшими частотами</strong>.<br> Попробуйте нажать «НОВАЯ ИГРА» и собрать дерево правильно.');
    }
}

function showHuffmanResult(type, html) {
    const result = document.getElementById('huffmanResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

function updateHuffmanViewBox() {
    const svg = document.getElementById('huffmanSvg');
    if (!svg) return;
    
    const isMobile = window.innerWidth < 992;
    if (isMobile) {
        // Мобильный: вертикальный layout (высокий SVG)
        svg.setAttribute('viewBox', '0 0 400 600');
    } else {
        // Десктоп: горизонтальный layout (широкий SVG)
        svg.setAttribute('viewBox', '0 0 800 400');
    }
}

// ========== ИНИЦИАЛИЗАЦИЯ ==========
document.addEventListener('DOMContentLoaded', () => {
    // Открываем первый блок в каждой вкладке
    document.querySelectorAll('.tab-content').forEach(tab => {
        const firstItem = tab.querySelector('.accordion-item');
        if (firstItem) firstItem.classList.add('open');
    });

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

    // Генерируем задания
    generateDecodingTask();
    generateTreeTask();
    startMahjongGame();
    generatePasswordTask();
    generateColorTask();
    generateImageTask();
    updateSoundPreview();
    generateAudioTask();
    generateNumTask();
    generateFloatTask();
    generateRLETask();
    generateHuffmanTask();

    // Перерисовка дерева при смене ориентации/размера окна
    window.addEventListener('resize', () => {
        if (treeRoot) renderTree();
        updateHuffmanViewBox();
    });
    
    // Устанавливаем начальный viewBox для кода Хаффмана
    updateHuffmanViewBox();
});
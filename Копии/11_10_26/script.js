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

// Префиксный ли код (ни одно слово не начало другого)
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
    const alphabet = [...wordLetters, ...shuffledRemaining.slice(0, 2)];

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
        alert('Сначала нажмите НОВОЕ СЛОВО');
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
        t.setAttribute('x', (from.x + to.x) / 2 + 8);
        t.setAttribute('y', (from.y + to.y) / 2);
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
            return showTreeResult('error', `❌ Буква <strong>${letter}</strong> не размещена.`);
        }
        if (studentCodes[letter] !== treeTaskData.codeMap[letter]) {
            return showTreeResult('error', `❌ Буква <strong>${letter}</strong> стоит не на своём месте.`);
        }
    }

    // 2. Новая буква размещена?
    if (!studentCodes[treeTaskData.newLetter]) {
        return showTreeResult('error', `❌ Буква <strong>${treeTaskData.newLetter}</strong> не размещена.`);
    }
    if (studentCodes[treeTaskData.newLetter] !== treeTaskData.correctAnswer) {
        return showTreeResult('error',
            `❌ Буква <strong>${treeTaskData.newLetter}</strong> стоит не на своём месте. ` +
            `Кратчайший код — <code>${treeTaskData.correctAnswer}</code>.`
        );
    }

    // 3. Код введён?
    if (!userCode) {
        return showTreeResult('warning', '⚠️ Введите код для новой буквы.');
    }

    // 4. Код верный?
    if (userCode !== treeTaskData.correctAnswer) {
        return showTreeResult('error',
            `❌ Код введён неверно. Посмотрите на дерево: буква ` +
            `<strong>${treeTaskData.newLetter}</strong> стоит на узле с кодом ` +
            `<code>${treeTaskData.correctAnswer}</code>.`
        );
    }

    showTreeResult('success',
        `✅ <strong>Верно!</strong> Кратчайший код для буквы ` +
        `<strong>${treeTaskData.newLetter}</strong> — <code>${treeTaskData.correctAnswer}</code>.`
    );
}

function showTreeResult(type, html) {
    const result = document.getElementById('treeResult');
    result.className = 'result-text visible ' + type;
    result.innerHTML = html;
}

// ========== ИНИЦИАЛИЗАЦИЯ ==========

document.addEventListener('DOMContentLoaded', () => {
    // Первый блок аккордеона открыт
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

    // Первые задания
    generateDecodingTask();
    generateTreeTask();
});
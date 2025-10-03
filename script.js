const textInput = document.getElementById('textInput');
const displayBtn = document.getElementById('displayBtn');
const textDisplay = document.getElementById('textDisplay');
const selectionRect = document.getElementById('selectionRect');

let chars = [];
let selected = new Set();
let isSelecting = false;
let isDragging = false;
let selectStart = { x: 0, y: 0 };

// Відображення тексту
displayBtn.addEventListener('click', displayText);
textInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') displayText();
});

function displayText() {
    const text = textInput.value;
    if (!text) return;

    textDisplay.innerHTML = '<div class="selection-rect" id="selectionRect"></div>';
    chars = [];
    selected.clear();

    for (let i = 0; i < text.length; i++) {
        const span = document.createElement('span');
        span.className = 'char';
        span.textContent = text[i];
        span.dataset.index = i;
        textDisplay.appendChild(span);
        chars.push(span);
    }
}

// Обробка кліків на символи
textDisplay.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('char')) {
        if (e.ctrlKey) {
            toggleSelect(e.target);
        } else if (selected.has(e.target)) {
            startDrag();
        } else {
            clearSelection();
            toggleSelect(e.target);
            startDrag();
        }
    } else {
        startRectSelect(e);
    }
});

// Рух миші
textDisplay.addEventListener('mousemove', (e) => {
    if (isSelecting) {
        updateRectSelect(e);
    } else if (isDragging) {
        e.preventDefault();
        showDropTarget(e);
    }
});

// Відпускання миші
textDisplay.addEventListener('mouseup', (e) => {
    if (isSelecting) {
        endRectSelect();
    } else if (isDragging) {
        const target = document.elementFromPoint(e.clientX, e.clientY);
        if (target && target.classList.contains('char')) {
            trySwap(target);
        }
        endDrag();
    }
});

document.addEventListener('mouseup', () => {
    if (isDragging) endDrag();
});

// Виділення символу
function toggleSelect(char) {
    if (selected.has(char)) {
        selected.delete(char);
        char.classList.remove('selected');
    } else {
        selected.add(char);
        char.classList.add('selected');
    }
}

function clearSelection() {
    selected.clear();
    chars.forEach(c => c.classList.remove('selected'));
}

// Виділення прямокутником
function startRectSelect(e) {
    isSelecting = true;
    clearSelection();
    
    const rect = textDisplay.getBoundingClientRect();
    selectStart.x = e.clientX - rect.left;
    selectStart.y = e.clientY - rect.top;
    
    selectionRect.style.left = selectStart.x + 'px';
    selectionRect.style.top = selectStart.y + 'px';
    selectionRect.style.width = '0px';
    selectionRect.style.height = '0px';
    selectionRect.style.display = 'block';
}

function updateRectSelect(e) {
    const rect = textDisplay.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const left = Math.min(selectStart.x, x);
    const top = Math.min(selectStart.y, y);
    const width = Math.abs(x - selectStart.x);
    const height = Math.abs(y - selectStart.y);
    
    selectionRect.style.left = left + 'px';
    selectionRect.style.top = top + 'px';
    selectionRect.style.width = width + 'px';
    selectionRect.style.height = height + 'px';
    
    selectCharsInRect(left, top, width, height);
}

function selectCharsInRect(left, top, width, height) {
    const displayRect = textDisplay.getBoundingClientRect();
    const right = left + width;
    const bottom = top + height;
    
    chars.forEach(char => {
        const charRect = char.getBoundingClientRect();
        const charLeft = charRect.left - displayRect.left;
        const charTop = charRect.top - displayRect.top;
        const charRight = charLeft + charRect.width;
        const charBottom = charTop + charRect.height;
        
        const intersects = !(charRight < left || charLeft > right || 
                           charBottom < top || charTop > bottom);
        
        if (intersects) {
            selected.add(char);
            char.classList.add('selected');
        }
    });
}

function endRectSelect() {
    isSelecting = false;
    selectionRect.style.display = 'none';
}

// Перетягування
function startDrag() {
    isDragging = true;
    selected.forEach(c => c.classList.add('dragging'));
    document.body.style.cursor = 'grabbing';
}

function endDrag() {
    isDragging = false;
    selected.forEach(c => c.classList.remove('dragging'));
    chars.forEach(c => c.classList.remove('drop-target'));
    document.body.style.cursor = 'default';
}

function showDropTarget(e) {
    chars.forEach(c => c.classList.remove('drop-target'));
    
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target || !target.classList.contains('char') || selected.has(target)) {
        return;
    }
    
    const targetIdx = chars.indexOf(target);
    const selectedCount = selected.size;
    
    // Рахуємо доступні невиділені символи
    let available = 0;
    for (let i = targetIdx; i < chars.length; i++) {
        if (!selected.has(chars[i])) available++;
    }
    
    if (available < selectedCount) return;
    
    // Підсвічуємо цільові позиції
    let count = 0;
    for (let i = targetIdx; count < selectedCount && i < chars.length; i++) {
        if (!selected.has(chars[i])) {
            chars[i].classList.add('drop-target');
            count++;
        }
    }
}

// Обмін символів
function trySwap(target) {
    if (selected.has(target)) return;
    
    const targetIdx = chars.indexOf(target);
    const selectedIndices = Array.from(selected).map(c => chars.indexOf(c)).sort((a, b) => a - b);
    const selectedCount = selectedIndices.length;
    
    // Перевірка чи достатньо місця
    let available = 0;
    for (let i = targetIdx; i < chars.length; i++) {
        if (!selectedIndices.includes(i)) available++;
    }
    
    if (available < selectedCount) return;
    
    // Знаходимо цільові індекси
    const targetIndices = [];
    for (let i = targetIdx; targetIndices.length < selectedCount && i < chars.length; i++) {
        if (!selectedIndices.includes(i)) {
            targetIndices.push(i);
        }
    }
    
    // Зберігаємо тексти
    const allTexts = chars.map(c => c.textContent);
    const selectedTexts = selectedIndices.map(i => allTexts[i]);
    const targetTexts = targetIndices.map(i => allTexts[i]);
    
    // Міняємо місцями
    const newTexts = [...allTexts];
    targetIndices.forEach((idx, i) => {
        newTexts[idx] = selectedTexts[i];
    });
    selectedIndices.forEach((idx, i) => {
        newTexts[idx] = targetTexts[i];
    });
    
    // Застосовуємо
    chars.forEach((char, i) => {
        char.textContent = newTexts[i];
    });
    
    // Оновлюємо виділення
    clearSelection();
    targetIndices.forEach(idx => {
        selected.add(chars[idx]);
        chars[idx].classList.add('selected');
    });
}
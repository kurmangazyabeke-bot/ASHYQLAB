const STORAGE_KEY = 'physics-codex-progress-v1';
const G = 6.6743e-11;

const gradeTopics = {
    8: ['Тепловые явления', 'Внутренняя энергия', 'Теплопередача', 'Электрические явления', 'Электрический ток', 'Магнитные явления', 'Световые явления'],
    9: ['Механическое движение', 'Законы Ньютона', 'Силы в природе', 'Гравитация', 'Импульс', 'Работа и энергия', 'Колебания и волны', 'Звук'],
    10: ['Кинематика', 'Динамика', 'Законы сохранения', 'Молекулярная физика', 'Термодинамика', 'Электростатика', 'Постоянный ток'],
    11: ['Магнитное поле', 'Электромагнитная индукция', 'Электромагнитные колебания', 'Оптика', 'Квантовая физика', 'Атомная физика', 'Ядерная физика']
};

const quizQuestions = [
    {
        text: 'Что такое гравитация?',
        options: ['Сила трения между поверхностями', 'Взаимное притяжение тел, имеющих массу', 'Давление воздуха на тело', 'Свойство только магнитов'],
        correct: 1,
        explanation: 'Гравитация действует между всеми телами с массой, хотя заметной становится для больших масс: планет, звёзд и спутников.'
    },
    {
        text: 'От чего зависит сила притяжения между двумя телами?',
        options: ['От масс тел и расстояния между ними', 'Только от цвета тел', 'Только от температуры', 'Только от формы поверхности'],
        correct: 0,
        explanation: 'По закону Ньютона сила растёт с массами и уменьшается как квадрат расстояния между телами.'
    },
    {
        text: 'Почему на Луне человек весит меньше, чем на Земле?',
        options: ['На Луне нет массы', 'Луна слабее притягивает тела', 'Человек становится легче по массе', 'На Луне нет инерции'],
        correct: 1,
        explanation: 'Масса человека почти не меняется, но вес зависит от гравитационного ускорения. На Луне оно примерно в 6 раз меньше.'
    },
    {
        text: 'Что произойдёт с силой притяжения, если расстояние между телами увеличить в 2 раза?',
        options: ['Сила увеличится в 2 раза', 'Сила уменьшится в 2 раза', 'Сила уменьшится в 4 раза', 'Сила не изменится'],
        correct: 2,
        explanation: 'Расстояние стоит в знаменателе в квадрате: если r увеличить в 2 раза, r² увеличится в 4 раза, а сила станет в 4 раза меньше.'
    },
    {
        text: 'Почему планеты не улетают от Солнца?',
        options: ['Их удерживает атмосфера', 'Они не имеют скорости', 'Солнечная гравитация постоянно изменяет направление их движения', 'Их толкают другие планеты'],
        correct: 2,
        explanation: 'Планеты движутся вперёд, но гравитация Солнца искривляет траекторию, поэтому получается орбита.'
    }
];

const planetData = {
    earth: { name: 'Земля', g: 9.81, color: '#38bdf8' },
    moon: { name: 'Луна', g: 1.62, color: '#d1d5db' },
    mars: { name: 'Марс', g: 3.71, color: '#fb7185' },
    jupiter: { name: 'Юпитер', g: 24.79, color: '#f59e0b' }
};

const state = {
    progress: loadProgress(),
    activeStep: 'theory',
    quizFilter: 'all',
    wrongQuestionIds: [],
    sim: {
        running: true,
        paused: false,
        objectY: 80,
        velocity: 0,
        lastTime: 0
    }
};

const els = {
    gradeGrid: document.querySelector('#gradeGrid'),
    completedSteps: document.querySelector('#completedSteps'),
    bestScore: document.querySelector('#bestScore'),
    simRuns: document.querySelector('#simRuns'),
    quizForm: document.querySelector('#quizForm'),
    quizResult: document.querySelector('#quizResult'),
    retryWrongBtn: document.querySelector('#retryWrongBtn'),
    canvas: document.querySelector('#gravityCanvas'),
    massOne: document.querySelector('#massOne'),
    massTwo: document.querySelector('#massTwo'),
    distance: document.querySelector('#distanceRange'),
    planet: document.querySelector('#planetSelect'),
    massOneLabel: document.querySelector('#massOneLabel'),
    massTwoLabel: document.querySelector('#massTwoLabel'),
    distanceLabel: document.querySelector('#distanceLabel'),
    forceValue: document.querySelector('#forceValue'),
    accelerationValue: document.querySelector('#accelerationValue')
};

const ctx = els.canvas.getContext('2d');

init();

function init() {
    renderCatalog();
    renderQuiz();
    bindEvents();
    updateProgressUi();
    updateSimulationLabels();
    requestAnimationFrame(animateGravity);
}

function bindEvents() {
    document.querySelectorAll('.pc-step').forEach((button) => {
        button.addEventListener('click', () => setStep(button.dataset.step));
    });

    document.querySelectorAll('[data-complete]').forEach((button) => {
        button.addEventListener('click', () => {
            markStepDone(button.dataset.complete);
            setStep('quiz');
        });
    });

    document.querySelector('#checkQuizBtn').addEventListener('click', checkQuiz);
    document.querySelector('#retryWrongBtn').addEventListener('click', () => {
        state.quizFilter = 'wrong';
        renderQuiz();
    });
    document.querySelector('#showAllQuestionsBtn').addEventListener('click', () => {
        state.quizFilter = 'all';
        renderQuiz();
    });
    document.querySelector('#resetProgressBtn').addEventListener('click', resetProgress);

    [els.massOne, els.massTwo, els.distance, els.planet].forEach((control) => {
        control.addEventListener('input', updateSimulationLabels);
        control.addEventListener('change', updateSimulationLabels);
    });

    document.querySelector('#runSimulationBtn').addEventListener('click', () => {
        state.sim.running = true;
        state.sim.paused = false;
        state.progress.simRuns += 1;
        markStepDone('simulation');
        resetFallingObject();
        saveProgress();
        updateProgressUi();
    });

    document.querySelector('#pauseSimulationBtn').addEventListener('click', (event) => {
        state.sim.paused = !state.sim.paused;
        event.currentTarget.textContent = state.sim.paused ? 'Продолжить' : 'Пауза';
    });

    document.querySelector('#resetSimulationBtn').addEventListener('click', resetFallingObject);
}

function renderCatalog() {
    els.gradeGrid.innerHTML = Object.entries(gradeTopics).map(([grade, topics]) => `
        <article class="pc-grade-card">
            <h3>${grade} класс</h3>
            <ul>
                ${topics.map((topic) => `
                    <li>
                        <span>${topic}</span>
                        <span class="pc-topic-pill ${topic === 'Гравитация' ? '' : 'muted'}">${topic === 'Гравитация' ? 'готово' : 'план'}</span>
                    </li>
                `).join('')}
            </ul>
        </article>
    `).join('');
}

function renderQuiz() {
    const visibleQuestions = state.quizFilter === 'wrong'
        ? quizQuestions.filter((_, index) => state.wrongQuestionIds.includes(index))
        : quizQuestions;

    if (!visibleQuestions.length) {
        els.quizForm.innerHTML = '<div class="pc-result active"><p>Ошибок для повторения нет. Можно пройти весь тест ещё раз.</p></div>';
        return;
    }

    els.quizForm.innerHTML = visibleQuestions.map((question) => {
        const realIndex = quizQuestions.indexOf(question);
        return `
            <fieldset class="pc-question" data-question="${realIndex}">
                <h3>${realIndex + 1}. ${question.text}</h3>
                <div class="pc-options">
                    ${question.options.map((option, optionIndex) => `
                        <label>
                            <input type="radio" name="question-${realIndex}" value="${optionIndex}">
                            <span>${option}</span>
                        </label>
                    `).join('')}
                </div>
            </fieldset>
        `;
    }).join('');

    els.quizResult.classList.remove('active');
    els.quizResult.innerHTML = '';
}

function checkQuiz() {
    const questionNodes = [...els.quizForm.querySelectorAll('.pc-question')];
    if (!questionNodes.length) return;

    let correct = 0;
    const wrong = [];

    questionNodes.forEach((node) => {
        const questionIndex = Number(node.dataset.question);
        const question = quizQuestions[questionIndex];
        const selected = node.querySelector('input:checked');
        const answer = selected ? Number(selected.value) : -1;
        const isCorrect = answer === question.correct;

        node.classList.toggle('correct', isCorrect);
        node.classList.toggle('wrong', !isCorrect);
        node.querySelector('.pc-explanation')?.remove();
        node.insertAdjacentHTML('beforeend', `
            <p class="pc-explanation">
                ${isCorrect ? 'Верно.' : `Правильный ответ: ${question.options[question.correct]}.`}
                ${question.explanation}
            </p>
        `);

        if (isCorrect) correct += 1;
        else wrong.push(questionIndex);
    });

    const score = Math.round((correct / questionNodes.length) * 100);
    state.wrongQuestionIds = wrong;
    state.progress.bestScore = Math.max(state.progress.bestScore, score);
    if (score >= 70) markStepDone('quiz');
    saveProgress();
    updateProgressUi();

    els.retryWrongBtn.disabled = wrong.length === 0;
    els.quizResult.classList.add('active');
    els.quizResult.innerHTML = `
        <h3>Результат: ${correct} из ${questionNodes.length} (${score}%)</h3>
        <p>${score >= 70 ? 'Отлично, можно переходить к симуляции.' : 'Повтори вопросы с ошибками, затем попробуй ещё раз.'}</p>
    `;
}

function setStep(step) {
    state.activeStep = step;
    document.querySelectorAll('.pc-step').forEach((button) => {
        button.classList.toggle('active', button.dataset.step === step);
    });
    document.querySelectorAll('.pc-stage').forEach((stage) => {
        stage.classList.toggle('active', stage.id === `${step}Stage`);
    });
}

function markStepDone(step) {
    state.progress.completed[step] = true;
    saveProgress();
    updateProgressUi();
}

function updateProgressUi() {
    const completed = Object.values(state.progress.completed).filter(Boolean).length;
    els.completedSteps.textContent = `${completed}/3`;
    els.bestScore.textContent = `${state.progress.bestScore}%`;
    els.simRuns.textContent = String(state.progress.simRuns);

    document.querySelectorAll('.pc-step').forEach((button) => {
        button.classList.toggle('done', Boolean(state.progress.completed[button.dataset.step]));
    });
}

function updateSimulationLabels() {
    const values = getSimulationValues();
    els.massOneLabel.textContent = formatMass(values.m1);
    els.massTwoLabel.textContent = formatMass(values.m2);
    els.distanceLabel.textContent = `${values.distance.toFixed(1)} млн км`;
    els.forceValue.textContent = `${formatScientific(values.force)} Н`;
    els.accelerationValue.textContent = `${values.planet.g.toFixed(2)} м/с² (${values.planet.name})`;
}

function animateGravity(timestamp) {
    const values = getSimulationValues();
    const delta = Math.min(0.033, (timestamp - state.sim.lastTime) / 1000 || 0.016);
    state.sim.lastTime = timestamp;

    if (state.sim.running && !state.sim.paused) {
        state.sim.velocity += values.planet.g * delta * 10;
        state.sim.objectY += state.sim.velocity * delta;
        if (state.sim.objectY > 395) {
            state.sim.objectY = 395;
            state.sim.velocity *= -0.42;
            if (Math.abs(state.sim.velocity) < 6) state.sim.velocity = 0;
        }
    }

    drawSimulation(values);
    requestAnimationFrame(animateGravity);
}

function drawSimulation(values) {
    const { width, height } = els.canvas;
    ctx.clearRect(0, 0, width, height);
    drawStars(width, height);

    const centerY = 225;
    const visualDistance = Math.min(480, Math.max(150, values.distance * 6));
    const x1 = 450 - visualDistance / 2;
    const x2 = 450 + visualDistance / 2;
    const r1 = 26 + Math.sqrt(values.m1 / 1e22) * 1.4;
    const r2 = 22 + Math.sqrt(values.m2 / 1e22) * 1.2;

    drawBody(x1, centerY, r1, '#38bdf8', 'm₁');
    drawBody(x2, centerY, r2, '#8b5cf6', 'm₂');
    drawForceLine(x1, x2, centerY);

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`r = ${values.distance.toFixed(1)} млн км`, 386, centerY + 56);

    drawPlanetGround(values.planet);
    drawFallingObject(values.planet);
}

function drawStars(width, height) {
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    for (let i = 0; i < 80; i += 1) {
        const x = (i * 97) % width;
        const y = (i * 53) % height;
        ctx.globalAlpha = 0.25 + ((i % 5) * 0.12);
        ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
}

function drawBody(x, y, radius, color, label) {
    const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, 4, x, y, radius);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.25, color);
    gradient.addColorStop(1, '#0f172a');

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.shadowColor = color;
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '900 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + radius + 26);
    ctx.textAlign = 'left';
}

function drawForceLine(x1, x2, y) {
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.58)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(x1 + 34, y);
    ctx.lineTo(x1 + 52, y - 8);
    ctx.lineTo(x1 + 52, y + 8);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x2 - 34, y);
    ctx.lineTo(x2 - 52, y - 8);
    ctx.lineTo(x2 - 52, y + 8);
    ctx.closePath();
    ctx.fill();
}

function drawPlanetGround(planet) {
    ctx.fillStyle = planet.color;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.ellipse(450, 500, 390, 68, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = planet.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(80, 420);
    ctx.quadraticCurveTo(450, 474, 820, 420);
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`Условия: ${planet.name}, g = ${planet.g.toFixed(2)} м/с²`, 72, 470);
}

function drawFallingObject(planet) {
    const x = 122;
    const y = state.sim.objectY;
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 70);
    ctx.lineTo(x, 408);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fillStyle = planet.color;
    ctx.shadowColor = planet.color;
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px Inter, sans-serif';
    ctx.fillText('падение', x + 24, y + 4);
}

function getSimulationValues() {
    const m1 = Number(els.massOne.value) * 1e22;
    const m2 = Number(els.massTwo.value) * 1e22;
    const distance = Number(els.distance.value);
    const meters = distance * 1e9;
    const force = G * (m1 * m2) / (meters * meters);
    const planet = planetData[els.planet.value] || planetData.earth;
    return { m1, m2, distance, force, planet };
}

function resetFallingObject() {
    state.sim.objectY = 80;
    state.sim.velocity = 0;
    state.sim.lastTime = performance.now();
}

function loadProgress() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved && saved.completed) return saved;
    } catch {
        // Ignore corrupted local progress.
    }
    return {
        completed: { theory: false, quiz: false, simulation: false },
        bestScore: 0,
        simRuns: 0
    };
}

function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
}

function resetProgress() {
    localStorage.removeItem(STORAGE_KEY);
    state.progress = loadProgress();
    state.wrongQuestionIds = [];
    state.quizFilter = 'all';
    renderQuiz();
    updateProgressUi();
}

function formatMass(value) {
    return `${(value / 1e22).toFixed(0)} × 10²² кг`;
}

function formatScientific(value) {
    if (!Number.isFinite(value) || value === 0) return '0';
    const exponent = Math.floor(Math.log10(Math.abs(value)));
    const mantissa = value / (10 ** exponent);
    return `${mantissa.toFixed(2)} × 10^${exponent}`;
}

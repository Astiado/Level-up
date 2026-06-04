// ─── Estado inicial ───────────────────────────────────────────────
let data = JSON.parse(localStorage.getItem("levelup_v2")) || {
    xp: 0,
    streak: 0,
    bestStreak: 0,
    completedCount: 0,
    todayCompleted: 0,
    lastDay: "",
    lastCompletedDate: "",
    habits: [],
    achievements: []
};

// ─── Logros disponibles ───────────────────────────────────────────
const ACHIEVEMENTS = [
    { id: "first_habit", title: "Primer Paso",    desc: "Completa tu primer hábito" },
    { id: "ten_habits",  title: "Constante",       desc: "Completa 10 hábitos en total" },
    { id: "streak7",     title: "Fuego Interior",  desc: "Consigue una racha de 7 días" },
    { id: "level10",     title: "Veterano",        desc: "Alcanza el nivel 10" }
];

// ─── Referencias DOM ──────────────────────────────────────────────
const homeView         = document.getElementById("homeView");
const achievementsView = document.getElementById("achievementsView");
const statsView        = document.getElementById("statsView");
const settingsView     = document.getElementById("settingsView");
const modal            = document.getElementById("modal");

// ─── Utilidades ───────────────────────────────────────────────────
function saveData() {
    localStorage.setItem("levelup_v2", JSON.stringify(data));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function getLevel() {
    return Math.floor(data.xp / 100) + 1;
}

function getRank() {
    const level = getLevel();
    if (level >= 50) return "👑 Leyenda";
    if (level >= 25) return "💎 Élite";
    if (level >= 10) return "🥇 Veterano";
    if (level >= 5)  return "🥈 Soldado";
    return "🥉 Recluta";
}

function getProgress() {
    return data.xp % 100;
}

function showToast(text) {
    const toast = document.getElementById("toast");
    toast.innerText = text;
    toast.style.opacity = "1";
    setTimeout(() => { toast.style.opacity = "0"; }, 2000);
}

// ─── Reset diario ─────────────────────────────────────────────────
function dailyReset() {
    const today = new Date().toDateString();
    if (data.lastDay !== today) {
        data.habits.forEach(h => { h.completed = false; });
        data.lastDay = today;
        data.todayCompleted = 0;
        saveData();
    }
}

// ─── Logros ───────────────────────────────────────────────────────
function unlockAchievement(id) {
    if (data.achievements.includes(id)) return;
    data.achievements.push(id);
    const achievement = ACHIEVEMENTS.find(a => a.id === id);
    if (achievement) showToast("🏆 " + achievement.title);
}

function updateAchievements() {
    if (data.completedCount >= 1)  unlockAchievement("first_habit");
    if (data.completedCount >= 10) unlockAchievement("ten_habits");
    if (data.streak >= 7)          unlockAchievement("streak7");
    if (getLevel() >= 10)          unlockAchievement("level10");
}

// ─── Render ───────────────────────────────────────────────────────
function render() {
    dailyReset();

    document.getElementById("level").textContent         = getLevel();
    document.getElementById("rankText").textContent      = getRank();
    document.getElementById("xpText").textContent        = data.xp + " XP";
    document.getElementById("streak").textContent        = data.streak;
    document.getElementById("completedToday").textContent = data.todayCompleted;
    document.getElementById("achievementCount").textContent = data.achievements.length;
    document.getElementById("statsXP").textContent       = data.xp;
    document.getElementById("statsCompleted").textContent = data.completedCount;
    document.getElementById("statsBest").textContent     = data.bestStreak;
    document.getElementById("statsLevel").textContent    = getLevel();
    document.getElementById("habitCounter").textContent  = data.habits.length + " hábitos";
    document.getElementById("xpBar").style.width         = getProgress() + "%";

    // ── Lista de hábitos ──
    // FIX: ordenar una copia, no el array original, para preservar IDs correctos
    const habitList = document.getElementById("habitList");
    habitList.innerHTML = "";

    const sorted = [...data.habits].sort((a, b) => a.completed - b.completed);

    sorted.forEach(habit => {
        const div = document.createElement("div");
        div.className = "habit";
        div.innerHTML = `
            <div class="habitHeader">
                <div>
                    <h3>${habit.icon} ${habit.name}</h3>
                    <p>XP: ${habit.xp}</p>
                    <p>${habit.completed ? "✅ Completado" : "⏳ Pendiente"}</p>
                </div>
                <button class="deleteBtn" data-id="${habit.id}">🗑️</button>
            </div>
            ${!habit.completed
                ? `<button class="completeBtn" data-id="${habit.id}">+${habit.xp} XP</button>`
                : ""}
        `;
        habitList.appendChild(div);
    });

    // FIX: eventos delegados por ID, no por índice de array
    habitList.querySelectorAll(".completeBtn").forEach(btn => {
        btn.addEventListener("click", () => completeHabit(btn.dataset.id));
    });
    habitList.querySelectorAll(".deleteBtn").forEach(btn => {
        btn.addEventListener("click", () => deleteHabit(btn.dataset.id));
    });

    // ── Logros ──
    updateAchievements();
    renderAchievements();

    saveData();
}

function renderAchievements() {
    const list = document.getElementById("achievementList");
    list.innerHTML = "";
    ACHIEVEMENTS.forEach(a => {
        const unlocked = data.achievements.includes(a.id);
        const div = document.createElement("div");
        div.className = "habit";
        div.innerHTML = `
            <h3>${unlocked ? "🏆" : "🔒"} ${a.title}</h3>
            <p>${a.desc}</p>
        `;
        list.appendChild(div);
    });
}

// ─── Completar hábito (por ID) ────────────────────────────────────
function completeHabit(id) {
    // FIX: buscar por ID único, no por índice
    const habit = data.habits.find(h => h.id === id);
    if (!habit || habit.completed) return;

    habit.completed = true;
    data.xp += habit.xp;
    data.completedCount++;
    data.todayCompleted++;

    const todayDate = new Date();
    const today = todayDate.toDateString();

    if (data.lastCompletedDate !== today) {
        if (data.lastCompletedDate) {
            const lastDate = new Date(data.lastCompletedDate);
            const diffDays = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));
            data.streak = diffDays === 1 ? data.streak + 1 : 1;
        } else {
            data.streak = 1;
        }
        if (data.streak > data.bestStreak) data.bestStreak = data.streak;
        data.lastCompletedDate = today;
    }

    navigator.vibrate?.(100);
    showToast("+" + habit.xp + " XP");
    render();
}

// ─── Eliminar hábito (por ID) ─────────────────────────────────────
function deleteHabit(id) {
    if (confirm("¿Eliminar hábito?")) {
        // FIX: buscar por ID único
        data.habits = data.habits.filter(h => h.id !== id);
        render();
    }
}

// ─── Modal: agregar hábito ────────────────────────────────────────
document.getElementById("addBtn").addEventListener("click", () => {
    modal.classList.remove("hidden");
});

document.getElementById("cancelHabit").addEventListener("click", () => {
    modal.classList.add("hidden");
});

document.getElementById("saveHabit").addEventListener("click", () => {
    const name = document.getElementById("habitName").value.trim();
    const icon = document.getElementById("habitIcon").value.trim() || "⭐";
    let xp = parseInt(document.getElementById("habitXP").value);

    if (!name) {
        alert("Escribe un nombre");
        return;
    }

    // FIX: validación de XP (mínimo 1, máximo 999)
    if (isNaN(xp) || xp < 1) xp = 10;
    if (xp > 999) xp = 999;

    // FIX: cada hábito recibe un ID único
    data.habits.push({ id: generateId(), name, icon, xp, completed: false });

    document.getElementById("habitName").value = "";
    document.getElementById("habitIcon").value = "";
    document.getElementById("habitXP").value = "";

    modal.classList.add("hidden");
    showToast("Hábito creado 🚀");
    render();
});

// ─── Exportar datos ───────────────────────────────────────────────
// FIX: implementado (antes no hacía nada)
document.getElementById("exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "levelup_backup.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Datos exportados 💾");
});

// ─── Importar datos ───────────────────────────────────────────────
// FIX: implementado (antes no hacía nada)
document.getElementById("importBtn").addEventListener("click", () => {
    document.getElementById("importFile").click();
});

document.getElementById("importFile").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        try {
            const imported = JSON.parse(ev.target.result);
            // Validación básica de estructura
            if (typeof imported.xp !== "number" || !Array.isArray(imported.habits)) {
                alert("Archivo inválido");
                return;
            }
            // FIX: asegurar que hábitos importados tengan ID
            imported.habits = imported.habits.map(h => ({
                ...h,
                id: h.id || generateId()
            }));
            data = imported;
            saveData();
            render();
            showToast("Datos importados 📂");
        } catch {
            alert("Error al leer el archivo");
        }
    };
    reader.readAsText(file);
    e.target.value = ""; // reset para permitir reimportar el mismo archivo
});

// ─── Reset ────────────────────────────────────────────────────────
document.getElementById("resetBtn").addEventListener("click", () => {
    if (confirm("¿Reiniciar todos los datos?")) {
        localStorage.clear();
        location.reload();
    }
});

// ─── Navegación ───────────────────────────────────────────────────
function showView(active) {
    [homeView, achievementsView, statsView, settingsView].forEach(v => v.classList.add("hidden"));
    active.classList.remove("hidden");
}

document.getElementById("homeTab").onclick         = () => showView(homeView);
document.getElementById("achievementsTab").onclick = () => showView(achievementsView);
document.getElementById("statsTab").onclick        = () => showView(statsView);
document.getElementById("settingsTab").onclick     = () => showView(settingsView);

// ─── Splash ───────────────────────────────────────────────────────
setTimeout(() => {
    document.getElementById("splash").style.display = "none";
    document.getElementById("app").classList.remove("hidden");
}, 2000);

// ─── Arranque ─────────────────────────────────────────────────────
render();

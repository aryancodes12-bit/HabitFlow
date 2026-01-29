// ===========================
// Habit Tracker Application
// ===========================

// Data Management
class HabitTracker {
    constructor() {
        this.habits = this.loadHabits();
        this.completedToday = this.loadCompletedToday();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateUI();
        this.updateDateDisplay();
        this.checkDailyReset();
    }

    // localStorage Management
    loadHabits() {
        const stored = localStorage.getItem('habits');
        return stored ? JSON.parse(stored) : [];
    }

    loadCompletedToday() {
        const today = new Date().toDateString();
        const stored = localStorage.getItem(`completed_${today}`);
        return stored ? JSON.parse(stored) : [];
    }

    saveHabits() {
        localStorage.setItem('habits', JSON.stringify(this.habits));
    }

    saveCompletedToday() {
        const today = new Date().toDateString();
        localStorage.setItem(`completed_${today}`, JSON.stringify(this.completedToday));
    }

    checkDailyReset() {
        const lastReset = localStorage.getItem('lastReset');
        const today = new Date().toDateString();

        if (lastReset !== today) {
            // New day - clear completed habits
            this.completedToday = [];
            this.saveCompletedToday();
            localStorage.setItem('lastReset', today);

            // Update streaks
            this.updateStreaks();
        }
    }

    // Habit Management
    addHabit(name, color = '#6366F1', icon = '⭐', time = '') {
        const habit = {
            id: Date.now(),
            name,
            color,
            icon,
            time,
            createdAt: new Date().toISOString(),
            streak: 0,
            lastCompletedDate: null,
            totalCompleted: 0,
        };

        this.habits.push(habit);
        this.saveHabits();
        return habit;
    }

    deleteHabit(id) {
        this.habits = this.habits.filter(h => h.id !== id);
        this.saveHabits();
    }

    editHabit(id, updates) {
        const habit = this.habits.find(h => h.id === id);
        if (habit) {
            Object.assign(habit, updates);
            this.saveHabits();
        }
    }

    toggleHabit(id) {
        const index = this.completedToday.indexOf(id);
        if (index > -1) {
            this.completedToday.splice(index, 1);
        } else {
            this.completedToday.push(id);
            // Update streak
            const habit = this.habits.find(h => h.id === id);
            if (habit) {
                habit.lastCompletedDate = new Date().toDateString();
                habit.totalCompleted = (habit.totalCompleted || 0) + 1;

                // Update streak
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toDateString();

                const lastCompleted = localStorage.getItem(`completed_${yesterdayStr}`) || '[]';
                const yesterdayCompleted = JSON.parse(lastCompleted);

                if (yesterdayCompleted.includes(id)) {
                    habit.streak = (habit.streak || 0) + 1;
                } else {
                    habit.streak = 1;
                }

                this.saveHabits();
            }
        }
        this.saveCompletedToday();
    }

    isHabitCompleted(id) {
        return this.completedToday.includes(id);
    }

    updateStreaks() {
        this.habits.forEach(habit => {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toDateString();

            const lastCompleted = localStorage.getItem(`completed_${yesterdayStr}`) || '[]';
            const yesterdayCompleted = JSON.parse(lastCompleted);

            // If not completed yesterday, reset streak
            if (!yesterdayCompleted.includes(habit.id) && habit.lastCompletedDate !== yesterdayStr) {
                habit.streak = 0;
            }
        });
        this.saveHabits();
    }

    getProgress() {
        if (this.habits.length === 0) return 0;
        return Math.round((this.completedToday.length / this.habits.length) * 100);
    }

    // Weekly Stats
    getWeeklyData() {
        const weekData = [];
        const today = new Date();

        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toDateString();
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });

            const completed = localStorage.getItem(`completed_${dateStr}`);
            const completedCount = completed ? JSON.parse(completed).length : 0;
            const percentage = this.habits.length > 0
                ? Math.round((completedCount / this.habits.length) * 100)
                : 0;

            weekData.push({
                day: dayName,
                completed: completedCount,
                total: this.habits.length,
                percentage,
                date: dateStr,
            });
        }

        return weekData;
    }

    // Event Listeners Setup
    setupEventListeners() {
        const modal = document.getElementById('habitModal');
        const addBtn = document.getElementById('addHabitBtn');
        const closeBtn = document.getElementById('closeModal');
        const cancelBtn = document.getElementById('cancelBtn');
        const form = document.getElementById('habitForm');
        const themeBtn = document.getElementById('themeBtn');

        // Add habit modal
        addBtn.addEventListener('click', () => this.openModal());
        closeBtn.addEventListener('click', () => this.closeModal());
        cancelBtn.addEventListener('click', () => this.closeModal());

        // Form submission
        form.addEventListener('submit', (e) => this.handleAddHabit(e));

        // Theme toggle
        themeBtn.addEventListener('click', () => this.toggleTheme());

        // Color picker
        const colorBtns = form.querySelectorAll('.color-btn');
        colorBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.selectColor(e, form));
        });

        // Icon picker
        const iconBtns = form.querySelectorAll('.icon-btn');
        iconBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.selectIcon(e, form));
        });

        // Edit modal
        const editForm = document.getElementById('editForm');
        const closeEditBtn = document.getElementById('closeEditModal');
        const cancelEditBtn = document.getElementById('cancelEditBtn');

        closeEditBtn.addEventListener('click', () => this.closeEditModal());
        cancelEditBtn.addEventListener('click', () => this.closeEditModal());

        editForm.addEventListener('submit', (e) => this.handleEditHabit(e));

        const editColorBtns = editForm.querySelectorAll('.color-btn');
        editColorBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.selectColor(e, editForm));
        });

        // Close modal on background click
        document.getElementById('habitModal').addEventListener('click', (e) => {
            if (e.target.id === 'habitModal') this.closeModal();
        });

        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') this.closeEditModal();
        });
    }

    // Modal Management
    openModal() {
        document.getElementById('habitModal').classList.add('open');
        document.getElementById('habitName').focus();
    }

    closeModal() {
        document.getElementById('habitModal').classList.remove('open');
        document.getElementById('habitForm').reset();
        this.resetColorSelection();
        this.resetIconSelection();
    }

    openEditModal(habitId) {
        const habit = this.habits.find(h => h.id === habitId);
        if (!habit) return;

        document.getElementById('editHabitName').value = habit.name;
        document.getElementById('editModal').classList.add('open');

        // Set color
        const editForm = document.getElementById('editForm');
        const colorBtns = editForm.querySelectorAll('.color-btn');
        colorBtns.forEach(btn => {
            if (btn.dataset.color === habit.color) {
                btn.classList.add('selected');
            } else {
                btn.classList.remove('selected');
            }
        });

        // Store the habit id for later use
        editForm.dataset.habitId = habitId;
    }

    closeEditModal() {
        document.getElementById('editModal').classList.remove('open');
        document.getElementById('editForm').reset();
        this.resetEditColorSelection();
    }

    // Form Handling
    handleAddHabit(e) {
        e.preventDefault();

        const name = document.getElementById('habitName').value;
        const colorBtn = document.querySelector('#habitForm .color-btn.selected');
        const color = colorBtn ? colorBtn.dataset.color : '#6366F1';
        const iconBtn = document.querySelector('#habitForm .icon-btn.selected');
        const icon = iconBtn ? iconBtn.dataset.icon : '⭐';
        const time = document.getElementById('habitTime').value;

        if (name.trim()) {
            this.addHabit(name, color, icon, time);
            this.updateUI();
            this.closeModal();
        }
    }

    handleEditHabit(e) {
        e.preventDefault();

        const habitId = parseInt(document.getElementById('editForm').dataset.habitId);
        const name = document.getElementById('editHabitName').value;
        const colorBtn = document.querySelector('#editForm .color-btn.selected');
        const color = colorBtn ? colorBtn.dataset.color : '#6366F1';

        if (name.trim()) {
            this.editHabit(habitId, { name, color });
            this.updateUI();
            this.closeEditModal();
        }
    }

    selectColor(e, form) {
        e.preventDefault();
        const colorBtns = form.querySelectorAll('.color-btn');
        colorBtns.forEach(btn => btn.classList.remove('selected'));
        e.target.closest('.color-btn').classList.add('selected');
    }

    resetColorSelection() {
        const colorBtns = document.querySelectorAll('#habitForm .color-btn');
        colorBtns.forEach(btn => btn.classList.remove('selected'));
        // Select first color by default
        if (colorBtns.length > 0) {
            colorBtns[0].classList.add('selected');
        }
    }

    resetEditColorSelection() {
        const colorBtns = document.querySelectorAll('#editForm .color-btn');
        colorBtns.forEach(btn => btn.classList.remove('selected'));
    }

    selectIcon(e, form) {
        e.preventDefault();
        const iconBtns = form.querySelectorAll('.icon-btn');
        iconBtns.forEach(btn => btn.classList.remove('selected'));
        e.target.closest('.icon-btn').classList.add('selected');
    }

    resetIconSelection() {
        const iconBtns = document.querySelectorAll('#habitForm .icon-btn');
        iconBtns.forEach(btn => btn.classList.remove('selected'));
    }

    // Theme Management
    toggleTheme() {
        const html = document.documentElement;
        const isDark = html.classList.toggle('dark');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    }

    loadTheme() {
        const theme = localStorage.getItem('theme');
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else if (!theme) {
            // Check system preference
            if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
                document.documentElement.classList.add('dark');
            }
        }
    }

    // UI Updates
    updateUI() {
        this.renderHabits();
        this.updateProgress();
        this.updateWeeklyChart();
    }

    renderHabits() {
        const habitsList = document.getElementById('habitsList');
        const emptyState = document.getElementById('emptyState');

        habitsList.innerHTML = '';

        if (this.habits.length === 0) {
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';

        this.habits.forEach(habit => {
            const isCompleted = this.isHabitCompleted(habit.id);
            const card = document.createElement('div');
            card.className = `habit-card ${isCompleted ? 'completed' : ''}`;
            card.style.borderColor = habit.color;

            card.innerHTML = `
                <div class="habit-icon">${habit.icon}</div>
                <div class="habit-info">
                    <div class="habit-name">${habit.name}</div>
                    <div class="habit-streak">
                        🔥 ${habit.streak || 0} day streak
                    </div>
                </div>
                <div class="habit-actions">
                    <input type="checkbox" class="checkbox" ${isCompleted ? 'checked' : ''} data-id="${habit.id}">
                    <button class="icon-btn-small" data-id="${habit.id}" title="Edit">✏️</button>
                    <button class="icon-btn-small delete" data-id="${habit.id}" title="Delete">🗑️</button>
                </div>
            `;

            // Checkbox listener
            const checkbox = card.querySelector('.checkbox');
            checkbox.addEventListener('change', () => {
                this.toggleHabit(habit.id);
                this.updateUI();
            });

            // Edit button listener
            const editBtn = card.querySelector('.icon-btn-small:not(.delete)');
            editBtn.addEventListener('click', () => this.openEditModal(habit.id));

            // Delete button listener
            const deleteBtn = card.querySelector('.icon-btn-small.delete');
            deleteBtn.addEventListener('click', () => {
                if (confirm(`Delete "${habit.name}"?`)) {
                    this.deleteHabit(habit.id);
                    this.updateUI();
                }
            });

            habitsList.appendChild(card);
        });
    }

    updateProgress() {
        const progress = this.getProgress();
        const percentage = document.getElementById('progressPercent');
        const completedCount = document.getElementById('completedCount');
        const totalCount = document.getElementById('totalCount');
        const progressCircle = document.querySelector('.progress-ring-circle');

        percentage.textContent = `${progress}%`;
        completedCount.textContent = this.completedToday.length;
        totalCount.textContent = this.habits.length;

        // Update SVG circle
        const radius = 45;
        const circumference = 2 * Math.PI * radius;
        const strokeDashoffset = circumference * (1 - progress / 100);

        progressCircle.style.stroke = this.habits.length > 0 ? '#6366F1' : '#E5E7EB';
        progressCircle.style.strokeDasharray = circumference;
        progressCircle.style.strokeDashoffset = strokeDashoffset;
    }

    updateWeeklyChart() {
        const weekData = this.getWeeklyData();
        const chartContainer = document.getElementById('chartContainer');
        chartContainer.innerHTML = '';

        weekData.forEach(day => {
            const column = document.createElement('div');
            column.className = 'day-column';

            const maxHeight = 150; // Max height in pixels
            const barHeight = (day.percentage / 100) * maxHeight;

            column.innerHTML = `
                <div class="day-bar" style="height: ${Math.max(barHeight, 10)}px;" title="${day.day}: ${day.percentage}%"></div>
                <span class="day-label">${day.day}</span>
                <span class="day-percent">${day.percentage}%</span>
            `;

            chartContainer.appendChild(column);
        });
    }

    updateDateDisplay() {
        const dateElement = document.getElementById('todayDate');
        const today = new Date();
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        dateElement.textContent = today.toLocaleDateString('en-US', options);
    }
}

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    const tracker = new HabitTracker();
    tracker.loadTheme();
});

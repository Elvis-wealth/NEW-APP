/**
 * TaskPulse - Productivity & To-Do Dashboard Logic
 * Full localStorage persistence, multi-view rendering, task CRUD, and search/filters.
 */

(function () {
    'use strict';

    // --- 1. Default Sample Data ---
    const DEFAULT_CATEGORIES = [
        { name: 'Work', color: '#6366f1' },
        { name: 'Personal', color: '#8b5cf6' },
        { name: 'Health', color: '#10b981' },
        { name: 'Finance', color: '#f59e0b' },
        { name: 'Tech', color: '#06b6d4' }
    ];

    const getTodayStr = (offsetDays = 0) => {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        return d.toISOString().split('T')[0];
    };

    const DEFAULT_TASKS = [
        {
            id: 'task-1',
            title: 'Complete Q3 Marketing Strategy & Roadmap',
            description: 'Define key metrics, acquire target audience insights, and align with design team on asset deliverables.',
            category: 'Work',
            priority: 'high',
            dueDate: getTodayStr(0), // Today
            status: 'in_progress',
            isStarred: true,
            createdAt: Date.now() - 86400000 * 2,
            subtasks: [
                { id: 'sub-1-1', text: 'Gather audience analytics data', completed: true },
                { id: 'sub-1-2', text: 'Draft slide deck presentation', completed: false },
                { id: 'sub-1-3', text: 'Schedule review meeting with lead', completed: false }
            ]
        },
        {
            id: 'task-2',
            title: 'Morning 5K Jog & Stretching',
            description: 'Maintain healthy cardio routine. Don\'t forget hydration and post-run stretch.',
            category: 'Health',
            priority: 'medium',
            dueDate: getTodayStr(0),
            status: 'completed',
            isStarred: false,
            createdAt: Date.now() - 86400000,
            subtasks: [
                { id: 'sub-2-1', text: '5km jog outdoor track', completed: true },
                { id: 'sub-2-2', text: '10 min full body stretch', completed: true }
            ]
        },
        {
            id: 'task-3',
            title: 'Review Monthly Budget & Investment Portfolio',
            description: 'Audit monthly expenses, optimize savings allocation, and check index fund rebalancing.',
            category: 'Finance',
            priority: 'high',
            dueDate: getTodayStr(1), // Tomorrow
            status: 'todo',
            isStarred: true,
            createdAt: Date.now() - 43200000,
            subtasks: [
                { id: 'sub-3-1', text: 'Download bank statements', completed: true },
                { id: 'sub-3-2', text: 'Log spending categories', completed: false }
            ]
        },
        {
            id: 'task-4',
            title: 'Refactor Application State Architecture',
            description: 'Clean up modular JS code, ensure localStorage sync efficiency, and optimize DOM render updates.',
            category: 'Tech',
            priority: 'medium',
            dueDate: getTodayStr(3),
            status: 'review',
            isStarred: false,
            createdAt: Date.now() - 172800000,
            subtasks: [
                { id: 'sub-4-1', text: 'Audit event listeners', completed: true },
                { id: 'sub-4-2', text: 'Add unit test coverage', completed: false }
            ]
        },
        {
            id: 'task-5',
            title: 'Pick up Grocery & Meal Prep Supplies',
            description: 'Buy fresh vegetables, lean protein, almond milk, and whole grains for the upcoming week.',
            category: 'Personal',
            priority: 'low',
            dueDate: getTodayStr(-1), // Overdue
            status: 'todo',
            isStarred: false,
            createdAt: Date.now() - 259200000,
            subtasks: []
        }
    ];

    // --- 2. State Management ---
    let state = {
        tasks: [],
        categories: [],
        activeView: 'grid',
        activeCategory: 'all',
        activeStatus: 'all',
        activePriority: 'all',
        searchQuery: '',
        sortBy: 'dueDate',
        lastDeletedTask: null,
        draftSubtasks: []
    };

    // --- 3. Storage Functions ---
    function loadState() {
        const savedTasks = localStorage.getItem('taskpulse_tasks');
        const savedCategories = localStorage.getItem('taskpulse_categories');

        if (savedTasks) {
            try { state.tasks = JSON.parse(savedTasks); } catch (e) { state.tasks = DEFAULT_TASKS; }
        } else {
            state.tasks = DEFAULT_TASKS;
            saveTasksToStorage();
        }

        if (savedCategories) {
            try { state.categories = JSON.parse(savedCategories); } catch (e) { state.categories = DEFAULT_CATEGORIES; }
        } else {
            state.categories = DEFAULT_CATEGORIES;
            saveCategoriesToStorage();
        }
    }

    function saveTasksToStorage() {
        localStorage.setItem('taskpulse_tasks', JSON.stringify(state.tasks));
    }

    function saveCategoriesToStorage() {
        localStorage.setItem('taskpulse_categories', JSON.stringify(state.categories));
    }

    // --- 4. DOM Elements ---
    const DOM = {
        greetingText: document.getElementById('greeting-text'),
        liveDate: document.getElementById('live-date'),
        searchInput: document.getElementById('search-input'),
        btnClearSearch: document.getElementById('btn-clear-search'),
        btnOpenModal: document.getElementById('btn-open-modal'),
        btnEmptyCreate: document.getElementById('btn-empty-create'),
        toolsToggle: document.getElementById('btn-tools-toggle'),
        toolsMenu: document.getElementById('tools-menu'),
        btnExport: document.getElementById('btn-export-data'),
        btnImportTrigger: document.getElementById('btn-import-trigger'),
        fileImportInput: document.getElementById('file-import-input'),
        btnClearCompleted: document.getElementById('btn-clear-completed'),

        // Stats
        statTotal: document.getElementById('stat-total'),
        statTotalSub: document.getElementById('stat-total-sub'),
        statCompleted: document.getElementById('stat-completed'),
        statCompletedSub: document.getElementById('stat-completed-sub'),
        statPending: document.getElementById('stat-pending'),
        statPendingSub: document.getElementById('stat-pending-sub'),
        statUrgent: document.getElementById('stat-urgent'),
        statUrgentSub: document.getElementById('stat-urgent-sub'),
        completionRingPath: document.getElementById('completion-ring-path'),
        completionRingText: document.getElementById('completion-ring-text'),

        // Sidebar counts & daily streak
        countAll: document.getElementById('count-all'),
        countStarred: document.getElementById('count-starred'),
        countToday: document.getElementById('count-today'),
        categoriesContainer: document.getElementById('categories-container'),
        dailyProgressText: document.getElementById('daily-progress-text'),
        dailyProgressFill: document.getElementById('daily-progress-fill'),

        // Filters & Toolbar
        statusFilter: document.getElementById('status-filter'),
        priorityFilter: document.getElementById('priority-filter'),
        sortSelect: document.getElementById('sort-select'),
        currentViewTitle: document.getElementById('current-view-title'),
        resultsCountText: document.getElementById('results-count-text'),

        // Views & Containers
        viewPanels: document.querySelectorAll('.view-panel'),
        gridContainer: document.getElementById('grid-tasks-container'),
        listContainer: document.getElementById('list-tasks-container'),
        emptyState: document.getElementById('empty-state'),

        // Kanban
        kanbanCardsTodo: document.getElementById('kanban-cards-todo'),
        kanbanCardsInProgress: document.getElementById('kanban-cards-in_progress'),
        kanbanCardsReview: document.getElementById('kanban-cards-review'),
        kanbanCardsCompleted: document.getElementById('kanban-cards-completed'),
        kanbanCountTodo: document.getElementById('kanban-count-todo'),
        kanbanCountInProgress: document.getElementById('kanban-count-in_progress'),
        kanbanCountReview: document.getElementById('kanban-count-review'),
        kanbanCountCompleted: document.getElementById('kanban-count-completed'),

        // Analytics
        chartCategories: document.getElementById('chart-categories'),
        chartPriorities: document.getElementById('chart-priorities'),
        analyticsEfficiency: document.getElementById('analytics-efficiency'),
        analyticsOverdue: document.getElementById('analytics-overdue'),
        analyticsSubtasksRatio: document.getElementById('analytics-subtasks-ratio'),
        analyticsStarredCount: document.getElementById('analytics-starred-count'),

        // Modal - Task
        taskModal: document.getElementById('task-modal'),
        taskForm: document.getElementById('task-form'),
        modalTitle: document.getElementById('modal-title'),
        formTaskId: document.getElementById('form-task-id'),
        formTitle: document.getElementById('form-title'),
        formDescription: document.getElementById('form-description'),
        formCategory: document.getElementById('form-category'),
        formPriority: document.getElementById('form-priority'),
        formDueDate: document.getElementById('form-due-date'),
        formStatus: document.getElementById('form-status'),
        formStarred: document.getElementById('form-starred'),
        formSubtaskInput: document.getElementById('form-subtask-input'),
        btnAddSubtask: document.getElementById('btn-add-subtask'),
        formSubtaskList: document.getElementById('form-subtask-list'),
        btnCloseModal: document.getElementById('btn-close-modal'),
        btnCancelModal: document.getElementById('btn-cancel-modal'),

        // Modal - Category
        categoryModal: document.getElementById('category-modal'),
        categoryForm: document.getElementById('category-form'),
        catNameInput: document.getElementById('cat-name-input'),
        btnAddCategoryPrompt: document.getElementById('btn-add-category-prompt'),
        btnCloseCategoryModal: document.getElementById('btn-close-category-modal'),
        btnCancelCat: document.getElementById('btn-cancel-cat'),
        toastContainer: document.getElementById('toast-container')
    };

    // --- 5. Clock & Date Initialization ---
    function updateClock() {
        const now = new Date();
        const hrs = now.getHours();
        let greeting = 'Good Evening';
        if (hrs >= 5 && hrs < 12) greeting = 'Good Morning';
        else if (hrs >= 12 && hrs < 18) greeting = 'Good Afternoon';

        DOM.greetingText.textContent = `${greeting}, Leader! 👋`;

        const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
        DOM.liveDate.textContent = `${now.toLocaleDateString('en-US', options)} • ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }

    // --- 6. Helper & Filter Logic ---
    function getFilteredTasks() {
        return state.tasks.filter(task => {
            // Category Filter
            if (state.activeCategory === 'starred') {
                if (!task.isStarred) return false;
            } else if (state.activeCategory === 'today') {
                if (task.dueDate !== getTodayStr(0)) return false;
            } else if (state.activeCategory !== 'all') {
                if (task.category.toLowerCase() !== state.activeCategory.toLowerCase()) return false;
            }

            // Status Filter
            if (state.activeStatus !== 'all' && task.status !== state.activeStatus) return false;

            // Priority Filter
            if (state.activePriority !== 'all' && task.priority !== state.activePriority) return false;

            // Search Query
            if (state.searchQuery.trim() !== '') {
                const q = state.searchQuery.toLowerCase();
                const matchTitle = task.title.toLowerCase().includes(q);
                const matchDesc = task.description && task.description.toLowerCase().includes(q);
                const matchCategory = task.category.toLowerCase().includes(q);
                const matchSubtasks = task.subtasks && task.subtasks.some(st => st.text.toLowerCase().includes(q));
                if (!matchTitle && !matchDesc && !matchCategory && !matchSubtasks) return false;
            }

            return true;
        }).sort((a, b) => {
            if (state.sortBy === 'dueDate') {
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                return new Date(a.dueDate) - new Date(b.dueDate);
            } else if (state.sortBy === 'priority') {
                const pOrder = { high: 1, medium: 2, low: 3 };
                return pOrder[a.priority] - pOrder[b.priority];
            } else if (state.sortBy === 'created') {
                return b.createdAt - a.createdAt;
            } else if (state.sortBy === 'title') {
                return a.title.localeCompare(b.title);
            }
            return 0;
        });
    }

    // --- 7. Render Operations ---
    function renderAll() {
        renderSidebarCategories();
        renderSidebarCounts();
        renderMetrics();
        renderActiveView();
    }

    function renderSidebarCategories() {
        DOM.categoriesContainer.innerHTML = '';
        state.categories.forEach(cat => {
            const count = state.tasks.filter(t => t.category.toLowerCase() === cat.name.toLowerCase()).length;
            const btn = document.createElement('button');
            btn.className = `category-btn ${state.activeCategory.toLowerCase() === cat.name.toLowerCase() ? 'active' : ''}`;
            btn.dataset.category = cat.name;
            btn.innerHTML = `
                <span class="dot" style="background: ${cat.color}"></span>
                <span>${cat.name}</span>
                <span class="count-badge">${count}</span>
            `;
            btn.addEventListener('click', () => {
                state.activeCategory = cat.name;
                updateActiveCategoryUI();
                renderAll();
            });
            DOM.categoriesContainer.appendChild(btn);
        });
    }

    function updateActiveCategoryUI() {
        document.querySelectorAll('.category-btn').forEach(btn => {
            if (btn.dataset.category.toLowerCase() === state.activeCategory.toLowerCase()) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    function renderSidebarCounts() {
        DOM.countAll.textContent = state.tasks.length;
        DOM.countStarred.textContent = state.tasks.filter(t => t.isStarred).length;
        DOM.countToday.textContent = state.tasks.filter(t => t.dueDate === getTodayStr(0)).length;

        // Daily Goal Progress
        const todayTasks = state.tasks.filter(t => t.dueDate === getTodayStr(0));
        const todayDone = todayTasks.filter(t => t.status === 'completed');
        const ratio = todayTasks.length > 0 ? Math.round((todayDone.length / todayTasks.length) * 100) : 0;

        DOM.dailyProgressText.textContent = `${todayDone.length}/${todayTasks.length}`;
        DOM.dailyProgressFill.style.width = `${ratio}%`;
    }

    function renderMetrics() {
        const total = state.tasks.length;
        const completed = state.tasks.filter(t => t.status === 'completed').length;
        const pending = state.tasks.filter(t => t.status !== 'completed').length;
        const urgent = state.tasks.filter(t => t.priority === 'high' && t.status !== 'completed').length;

        DOM.statTotal.textContent = total;
        DOM.statTotalSub.textContent = `${pending} pending action`;

        DOM.statCompleted.textContent = completed;
        const compPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
        DOM.statCompletedSub.textContent = `${compPercent}% overall complete`;

        DOM.completionRingText.textContent = `${compPercent}%`;
        DOM.completionRingPath.setAttribute('stroke-dasharray', `${compPercent}, 100`);

        DOM.statPending.textContent = pending;
        const dueSoon = state.tasks.filter(t => t.status !== 'completed' && t.dueDate && t.dueDate <= getTodayStr(1)).length;
        DOM.statPendingSub.textContent = `${dueSoon} due within 24h`;

        DOM.statUrgent.textContent = urgent;
        DOM.statUrgentSub.textContent = urgent > 0 ? 'Requires priority attention' : 'No urgent tasks';
    }

    function renderActiveView() {
        const tasks = getFilteredTasks();
        DOM.resultsCountText.textContent = `Showing ${tasks.length} task${tasks.length === 1 ? '' : 's'}`;

        // View panels visibility
        DOM.viewPanels.forEach(panel => {
            if (panel.id === `${state.activeView}-view`) {
                panel.classList.add('active');
            } else {
                panel.classList.remove('active');
            }
        });

        if (tasks.length === 0 && state.activeView !== 'analytics') {
            DOM.emptyState.style.display = 'flex';
        } else {
            DOM.emptyState.style.display = 'none';
        }

        switch (state.activeView) {
            case 'grid':
                renderGridView(tasks);
                break;
            case 'list':
                renderListView(tasks);
                break;
            case 'kanban':
                renderKanbanView(tasks);
                break;
            case 'analytics':
                renderAnalyticsView();
                break;
        }
    }

    // --- 8. Grid View Renderer ---
    function renderGridView(tasks) {
        DOM.gridContainer.innerHTML = '';
        tasks.forEach(task => {
            const card = document.createElement('div');
            card.className = `task-card ${task.status === 'completed' ? 'completed' : ''}`;

            const categoryObj = state.categories.find(c => c.name.toLowerCase() === task.category.toLowerCase()) || { color: '#6366f1' };

            // Subtask completion math
            const totalSub = task.subtasks ? task.subtasks.length : 0;
            const completedSub = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
            const subProgress = totalSub > 0 ? Math.round((completedSub / totalSub) * 100) : 0;

            // Due Date Formatting
            let dateClass = '';
            let dateLabel = task.dueDate || 'No due date';
            if (task.dueDate && task.status !== 'completed') {
                if (task.dueDate < getTodayStr(0)) {
                    dateClass = 'overdue';
                    dateLabel = `Overdue (${task.dueDate})`;
                } else if (task.dueDate === getTodayStr(0)) {
                    dateClass = 'today';
                    dateLabel = 'Due Today';
                }
            }

            card.innerHTML = `
                <div class="task-card-header">
                    <div class="task-card-tags">
                        <span class="badge priority-${task.priority}">${task.priority}</span>
                        <span class="badge category-tag" style="background: ${categoryObj.color}20; color: ${categoryObj.color}; border-color: ${categoryObj.color}40;">
                            ${task.category}
                        </span>
                    </div>
                    <button class="star-toggle-btn ${task.isStarred ? 'starred' : ''}" data-id="${task.id}">★</button>
                </div>

                <div class="task-card-body">
                    <div class="task-card-title-row">
                        <input type="checkbox" class="task-checkbox" data-id="${task.id}" ${task.status === 'completed' ? 'checked' : ''}>
                        <h3 class="task-card-title">${escapeHTML(task.title)}</h3>
                    </div>
                    ${task.description ? `<p class="task-card-desc">${escapeHTML(task.description)}</p>` : ''}
                </div>

                ${totalSub > 0 ? `
                    <div class="subtasks-mini-section">
                        <div class="subtask-meta">
                            <span>Subtasks</span>
                            <span>${completedSub}/${totalSub} (${subProgress}%)</span>
                        </div>
                        <div class="progress-bar-bg">
                            <div class="progress-bar-fill" style="width: ${subProgress}%"></div>
                        </div>
                    </div>
                ` : ''}

                <div class="task-card-footer">
                    <div class="due-date-tag ${dateClass}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                        <span>${dateLabel}</span>
                    </div>
                    <div class="card-actions">
                        <button class="action-icon-btn edit-task-btn" data-id="${task.id}" title="Edit Task">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                        </button>
                        <button class="action-icon-btn delete delete-task-btn" data-id="${task.id}" title="Delete Task">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </div>
                </div>
            `;

            // Card Event Listeners
            card.querySelector('.task-checkbox').addEventListener('change', () => toggleTaskComplete(task.id));
            card.querySelector('.star-toggle-btn').addEventListener('click', () => toggleTaskStar(task.id));
            card.querySelector('.edit-task-btn').addEventListener('click', () => openEditTaskModal(task.id));
            card.querySelector('.delete-task-btn').addEventListener('click', () => deleteTask(task.id));

            DOM.gridContainer.appendChild(card);
        });
    }

    // --- 9. List View Renderer ---
    function renderListView(tasks) {
        DOM.listContainer.innerHTML = '';
        tasks.forEach(task => {
            const row = document.createElement('div');
            row.className = `table-row ${task.status === 'completed' ? 'completed' : ''}`;

            row.innerHTML = `
                <div class="col-check">
                    <input type="checkbox" class="task-checkbox" data-id="${task.id}" ${task.status === 'completed' ? 'checked' : ''}>
                </div>
                <div class="col-star">
                    <button class="star-toggle-btn ${task.isStarred ? 'starred' : ''}">★</button>
                </div>
                <div class="col-title">
                    <span class="row-title">${escapeHTML(task.title)}</span>
                </div>
                <div class="col-category">
                    <span class="badge category-tag">${escapeHTML(task.category)}</span>
                </div>
                <div class="col-priority">
                    <span class="badge priority-${task.priority}">${task.priority}</span>
                </div>
                <div class="col-due">
                    <span class="due-date-tag">${task.dueDate || '-'}</span>
                </div>
                <div class="col-status">
                    <span class="status-pill ${task.status}">${task.status.replace('_', ' ')}</span>
                </div>
                <div class="col-actions">
                    <button class="action-icon-btn edit-task-btn" title="Edit">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="action-icon-btn delete delete-task-btn" title="Delete">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </div>
            `;

            row.querySelector('.task-checkbox').addEventListener('change', () => toggleTaskComplete(task.id));
            row.querySelector('.star-toggle-btn').addEventListener('click', () => toggleTaskStar(task.id));
            row.querySelector('.edit-task-btn').addEventListener('click', () => openEditTaskModal(task.id));
            row.querySelector('.delete-task-btn').addEventListener('click', () => deleteTask(task.id));

            DOM.listContainer.appendChild(row);
        });
    }

    // --- 10. Kanban View Renderer ---
    function renderKanbanView(tasks) {
        const cols = {
            todo: DOM.kanbanCardsTodo,
            in_progress: DOM.kanbanCardsInProgress,
            review: DOM.kanbanCardsReview,
            completed: DOM.kanbanCardsCompleted
        };

        // Clear columns
        Object.values(cols).forEach(c => c.innerHTML = '');

        const counts = { todo: 0, in_progress: 0, review: 0, completed: 0 };

        tasks.forEach(task => {
            counts[task.status] = (counts[task.status] || 0) + 1;
            const container = cols[task.status] || cols.todo;

            const card = document.createElement('div');
            card.className = 'kanban-card';
            card.draggable = true;
            card.dataset.id = task.id;

            card.innerHTML = `
                <div class="task-card-tags">
                    <span class="badge priority-${task.priority}">${task.priority}</span>
                    <span class="badge category-tag">${task.category}</span>
                </div>
                <h4 style="font-size:0.9rem; font-weight:700; color:#f8fafc;">${escapeHTML(task.title)}</h4>
                <div class="kanban-card-actions">
                    <span class="due-date-tag" style="font-size:0.75rem;">${task.dueDate || ''}</span>
                    <select class="move-status-select" data-id="${task.id}">
                        <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To Do</option>
                        <option value="in_progress" ${task.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                        <option value="review" ${task.status === 'review' ? 'selected' : ''}>Review</option>
                        <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Completed</option>
                    </select>
                </div>
            `;

            // Drag Events
            card.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', task.id);
                card.style.opacity = '0.5';
            });
            card.addEventListener('dragend', () => {
                card.style.opacity = '1';
            });

            // Select Status Change
            const select = card.querySelector('.move-status-select');
            select.addEventListener('change', (e) => {
                updateTaskStatus(task.id, e.target.value);
            });

            container.appendChild(card);
        });

        DOM.kanbanCountTodo.textContent = counts.todo;
        DOM.kanbanCountInProgress.textContent = counts.in_progress;
        DOM.kanbanCountReview.textContent = counts.review;
        DOM.kanbanCountCompleted.textContent = counts.completed;

        // Column Drop Listeners
        document.querySelectorAll('.kanban-column').forEach(col => {
            col.addEventListener('dragover', (e) => e.preventDefault());
            col.addEventListener('drop', (e) => {
                e.preventDefault();
                const taskId = e.dataTransfer.getData('text/plain');
                const targetStatus = col.dataset.status;
                if (taskId && targetStatus) {
                    updateTaskStatus(taskId, targetStatus);
                }
            });
        });
    }

    // --- 11. Analytics View Renderer ---
    function renderAnalyticsView() {
        // Category Bar Chart
        DOM.chartCategories.innerHTML = '';
        state.categories.forEach(cat => {
            const catTasks = state.tasks.filter(t => t.category.toLowerCase() === cat.name.toLowerCase());
            const percent = state.tasks.length > 0 ? Math.round((catTasks.length / state.tasks.length) * 100) : 0;

            const row = document.createElement('div');
            row.className = 'bar-chart-row';
            row.innerHTML = `
                <div class="bar-chart-meta">
                    <span>${cat.name} (${catTasks.length} tasks)</span>
                    <span>${percent}%</span>
                </div>
                <div class="bar-track">
                    <div class="bar-fill" style="width: ${percent}%; background: ${cat.color}"></div>
                </div>
            `;
            DOM.chartCategories.appendChild(row);
        });

        // Priority Breakdown Progress Bars
        DOM.chartPriorities.innerHTML = '';
        ['high', 'medium', 'low'].forEach(p => {
            const pTasks = state.tasks.filter(t => t.priority === p);
            const percent = state.tasks.length > 0 ? Math.round((pTasks.length / state.tasks.length) * 100) : 0;
            const pColors = { high: '#f43f5e', medium: '#f59e0b', low: '#10b981' };

            const row = document.createElement('div');
            row.className = 'bar-chart-row';
            row.innerHTML = `
                <div class="bar-chart-meta">
                    <span style="text-transform: capitalize;">${p} Priority (${pTasks.length})</span>
                    <span>${percent}%</span>
                </div>
                <div class="bar-track">
                    <div class="bar-fill" style="width: ${percent}%; background: ${pColors[p]}"></div>
                </div>
            `;
            DOM.chartPriorities.appendChild(row);
        });

        // Summary Statistics
        const total = state.tasks.length;
        const comp = state.tasks.filter(t => t.status === 'completed').length;
        const eff = total > 0 ? Math.round((comp / total) * 100) : 0;
        DOM.analyticsEfficiency.textContent = `${eff}%`;

        const overdue = state.tasks.filter(t => t.status !== 'completed' && t.dueDate && t.dueDate < getTodayStr(0)).length;
        DOM.analyticsOverdue.textContent = overdue;

        let totalSub = 0;
        let compSub = 0;
        state.tasks.forEach(t => {
            if (t.subtasks) {
                totalSub += t.subtasks.length;
                compSub += t.subtasks.filter(s => s.completed).length;
            }
        });
        DOM.analyticsSubtasksRatio.textContent = `${compSub}/${totalSub}`;

        const starred = state.tasks.filter(t => t.isStarred).length;
        DOM.analyticsStarredCount.textContent = starred;
    }

    // --- 12. CRUD Actions ---
    function toggleTaskComplete(id) {
        const task = state.tasks.find(t => t.id === id);
        if (task) {
            if (task.status === 'completed') {
                task.status = 'todo';
            } else {
                task.status = 'completed';
                showToast('Task marked as completed! 🎉');
            }
            saveTasksToStorage();
            renderAll();
        }
    }

    function toggleTaskStar(id) {
        const task = state.tasks.find(t => t.id === id);
        if (task) {
            task.isStarred = !task.isStarred;
            saveTasksToStorage();
            renderAll();
        }
    }

    function updateTaskStatus(id, newStatus) {
        const task = state.tasks.find(t => t.id === id);
        if (task && task.status !== newStatus) {
            task.status = newStatus;
            saveTasksToStorage();
            renderAll();
            showToast(`Task status updated to ${newStatus.replace('_', ' ')}`);
        }
    }

    function deleteTask(id) {
        const index = state.tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            state.lastDeletedTask = state.tasks[index];
            state.tasks.splice(index, 1);
            saveTasksToStorage();
            renderAll();
            showToast('Task deleted.', true);
        }
    }

    function undoDelete() {
        if (state.lastDeletedTask) {
            state.tasks.push(state.lastDeletedTask);
            state.lastDeletedTask = null;
            saveTasksToStorage();
            renderAll();
            showToast('Task restored successfully!');
        }
    }

    // --- 13. Modal & Form Handling ---
    function populateCategoryOptions() {
        DOM.formCategory.innerHTML = '';
        state.categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.name;
            opt.textContent = cat.name;
            DOM.formCategory.appendChild(opt);
        });
    }

    function openCreateTaskModal() {
        DOM.modalTitle.textContent = 'Create New Task';
        DOM.formTaskId.value = '';
        DOM.taskForm.reset();
        state.draftSubtasks = [];
        renderDraftSubtasks();
        populateCategoryOptions();
        DOM.formDueDate.value = getTodayStr(0);
        DOM.taskModal.classList.add('active');
    }

    function openEditTaskModal(id) {
        const task = state.tasks.find(t => t.id === id);
        if (!task) return;

        DOM.modalTitle.textContent = 'Edit Task';
        DOM.formTaskId.value = task.id;
        DOM.formTitle.value = task.title;
        DOM.formDescription.value = task.description || '';
        populateCategoryOptions();
        DOM.formCategory.value = task.category;
        DOM.formPriority.value = task.priority;
        DOM.formDueDate.value = task.dueDate || '';
        DOM.formStatus.value = task.status;
        DOM.formStarred.checked = !!task.isStarred;

        state.draftSubtasks = task.subtasks ? JSON.parse(JSON.stringify(task.subtasks)) : [];
        renderDraftSubtasks();

        DOM.taskModal.classList.add('active');
    }

    function closeModal() {
        DOM.taskModal.classList.remove('active');
    }

    function renderDraftSubtasks() {
        DOM.formSubtaskList.innerHTML = '';
        state.draftSubtasks.forEach((st, idx) => {
            const li = document.createElement('li');
            li.className = 'subtask-form-item';
            li.innerHTML = `
                <span>${escapeHTML(st.text)}</span>
                <button type="button" class="subtask-remove-btn" data-idx="${idx}">×</button>
            `;
            li.querySelector('.subtask-remove-btn').addEventListener('click', () => {
                state.draftSubtasks.splice(idx, 1);
                renderDraftSubtasks();
            });
            DOM.formSubtaskList.appendChild(li);
        });
    }

    DOM.btnAddSubtask.addEventListener('click', () => {
        const text = DOM.formSubtaskInput.value.trim();
        if (text) {
            state.draftSubtasks.push({
                id: 'sub-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
                text: text,
                completed: false
            });
            DOM.formSubtaskInput.value = '';
            renderDraftSubtasks();
        }
    });

    DOM.taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = DOM.formTaskId.value;
        const title = DOM.formTitle.value.trim();
        if (!title) return;

        if (id) {
            // Edit
            const task = state.tasks.find(t => t.id === id);
            if (task) {
                task.title = title;
                task.description = DOM.formDescription.value.trim();
                task.category = DOM.formCategory.value;
                task.priority = DOM.formPriority.value;
                task.dueDate = DOM.formDueDate.value;
                task.status = DOM.formStatus.value;
                task.isStarred = DOM.formStarred.checked;
                task.subtasks = state.draftSubtasks;
                showToast('Task updated successfully!');
            }
        } else {
            // Create
            const newTask = {
                id: 'task-' + Date.now(),
                title: title,
                description: DOM.formDescription.value.trim(),
                category: DOM.formCategory.value,
                priority: DOM.formPriority.value,
                dueDate: DOM.formDueDate.value,
                status: DOM.formStatus.value,
                isStarred: DOM.formStarred.checked,
                createdAt: Date.now(),
                subtasks: state.draftSubtasks
            };
            state.tasks.unshift(newTask);
            showToast('New task created! ✨');
        }

        saveTasksToStorage();
        closeModal();
        renderAll();
    });

    // Category Creation Modal
    DOM.btnAddCategoryPrompt.addEventListener('click', () => {
        DOM.categoryForm.reset();
        DOM.categoryModal.classList.add('active');
    });

    DOM.btnCloseCategoryModal.addEventListener('click', () => DOM.categoryModal.classList.remove('active'));
    DOM.btnCancelCat.addEventListener('click', () => DOM.categoryModal.classList.remove('active'));

    let selectedCatColor = '#6366f1';
    document.querySelectorAll('.color-dot').forEach(dot => {
        dot.addEventListener('click', () => {
            document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
            dot.classList.add('active');
            selectedCatColor = dot.dataset.color;
        });
    });

    DOM.categoryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = DOM.catNameInput.value.trim();
        if (name) {
            if (!state.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
                state.categories.push({ name: name, color: selectedCatColor });
                saveCategoriesToStorage();
                renderAll();
                showToast(`Category "${name}" created.`);
            }
        }
        DOM.categoryModal.classList.remove('active');
    });

    // --- 14. Toast System ---
    function showToast(msg, canUndo = false) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `
            <span class="toast-message">${msg}</span>
            ${canUndo ? '<button class="toast-undo-btn" id="toast-undo">Undo</button>' : ''}
        `;
        DOM.toastContainer.appendChild(toast);

        if (canUndo) {
            const undoBtn = toast.querySelector('#toast-undo');
            if (undoBtn) {
                undoBtn.addEventListener('click', () => {
                    undoDelete();
                    toast.remove();
                });
            }
        }

        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.opacity = '0';
                toast.style.transform = 'translateX(100%)';
                toast.style.transition = 'all 0.3s ease';
                setTimeout(() => toast.remove(), 300);
            }
        }, 4000);
    }

    // --- 15. Import & Export System ---
    DOM.btnExport.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
            tasks: state.tasks,
            categories: state.categories
        }, null, 2));
        const dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", dataStr);
        dlAnchor.setAttribute("download", `taskpulse_backup_${getTodayStr(0)}.json`);
        document.body.appendChild(dlAnchor);
        dlAnchor.click();
        dlAnchor.remove();
        showToast('Exported backup file.');
    });

    DOM.btnImportTrigger.addEventListener('click', () => DOM.fileImportInput.click());

    DOM.fileImportInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                if (imported.tasks && Array.isArray(imported.tasks)) {
                    state.tasks = imported.tasks;
                    saveTasksToStorage();
                }
                if (imported.categories && Array.isArray(imported.categories)) {
                    state.categories = imported.categories;
                    saveCategoriesToStorage();
                }
                renderAll();
                showToast('Backup imported successfully!');
            } catch (err) {
                showToast('Failed to parse backup JSON file.');
            }
        };
        reader.readAsText(file);
    });

    DOM.btnClearCompleted.addEventListener('click', () => {
        const beforeCount = state.tasks.length;
        state.tasks = state.tasks.filter(t => t.status !== 'completed');
        const cleared = beforeCount - state.tasks.length;
        saveTasksToStorage();
        renderAll();
        showToast(`Cleared ${cleared} completed task${cleared === 1 ? '' : 's'}.`);
    });

    // --- 16. Event Bindings ---
    // Search
    DOM.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        DOM.btnClearSearch.style.display = state.searchQuery ? 'block' : 'none';
        renderActiveView();
    });

    DOM.btnClearSearch.addEventListener('click', () => {
        DOM.searchInput.value = '';
        state.searchQuery = '';
        DOM.btnClearSearch.style.display = 'none';
        renderActiveView();
    });

    // View Switching Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.activeView = btn.dataset.view;
            DOM.currentViewTitle.textContent = btn.querySelector('span').textContent;
            renderActiveView();
        });
    });

    // Category Filter Navigation
    document.querySelectorAll('.category-btn[data-category="all"], .category-btn[data-category="starred"], .category-btn[data-category="today"]').forEach(btn => {
        btn.addEventListener('click', () => {
            state.activeCategory = btn.dataset.category;
            updateActiveCategoryUI();
            renderAll();
        });
    });

    // Filters & Sorting Dropdowns
    DOM.statusFilter.addEventListener('change', (e) => {
        state.activeStatus = e.target.value;
        renderActiveView();
    });

    DOM.priorityFilter.addEventListener('change', (e) => {
        state.activePriority = e.target.value;
        renderActiveView();
    });

    DOM.sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderActiveView();
    });

    // Modals
    DOM.btnOpenModal.addEventListener('click', openCreateTaskModal);
    DOM.btnEmptyCreate.addEventListener('click', openCreateTaskModal);
    DOM.btnCloseModal.addEventListener('click', closeModal);
    DOM.btnCancelModal.addEventListener('click', closeModal);

    // Tools Menu Toggle
    DOM.toolsToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        DOM.toolsMenu.classList.toggle('show');
    });

    document.addEventListener('click', () => {
        DOM.toolsMenu.classList.remove('show');
    });

    // Utility: HTML Escaper
    function escapeHTML(str) {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag));
    }

    // --- 17. App Initialization ---
    function init() {
        loadState();
        updateClock();
        setInterval(updateClock, 10000);
        renderAll();
    }

    init();

})();

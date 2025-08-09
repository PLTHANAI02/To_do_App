// Todo App JavaScript
class TodoApp {
    constructor() {
        this.todos = [];
        this.filter = 'all';
        this.editingId = null;
        this.storageKey = 'zen-todo-items';
        
        this.init();
    }
    
    init() {
        this.loadTodos();
        this.bindEvents();
        this.render();
    }
    
    // Event Bindings
    bindEvents() {
        const form = document.getElementById('todo-form');
        const clearBtn = document.getElementById('clear-completed');
        const filterButtons = document.querySelectorAll('[data-filter]');
        
        form.addEventListener('submit', (e) => this.handleAddTodo(e));
        clearBtn.addEventListener('click', () => this.clearCompleted());
        
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });
    }
    
    // Todo Operations
    addTodo(title) {
        const todo = {
            id: this.generateId(),
            title: title.trim(),
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        this.todos.unshift(todo);
        this.saveTodos();
        this.render();
    }
    
    toggleTodo(id) {
        this.todos = this.todos.map(todo =>
            todo.id === id ? { ...todo, completed: !todo.completed } : todo
        );
        this.saveTodos();
        this.render();
    }
    
    deleteTodo(id) {
        this.todos = this.todos.filter(todo => todo.id !== id);
        this.saveTodos();
        this.render();
    }
    
    editTodo(id, newTitle) {
        const trimmed = newTitle.trim();
        if (!trimmed) return;
        
        this.todos = this.todos.map(todo =>
            todo.id === id ? { ...todo, title: trimmed } : todo
        );
        this.saveTodos();
        this.render();
    }
    
    clearCompleted() {
        this.todos = this.todos.filter(todo => !todo.completed);
        this.saveTodos();
        this.render();
    }
    
    // Filter Operations
    setFilter(newFilter) {
        this.filter = newFilter;
        this.updateFilterButtons();
        this.render();
    }
    
    getFilteredTodos() {
        switch (this.filter) {
            case 'active':
                return this.todos.filter(todo => !todo.completed);
            case 'completed':
                return this.todos.filter(todo => todo.completed);
            default:
                return this.todos;
        }
    }
    
    updateFilterButtons() {
        const buttons = document.querySelectorAll('[data-filter]');
        buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === this.filter);
        });
    }
    
    // Storage Operations
    loadTodos() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            if (stored) {
                this.todos = JSON.parse(stored);
            }
        } catch (e) {
            console.error('Failed to load todos:', e);
        }
    }
    
    saveTodos() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.todos));
        } catch (e) {
            console.error('Failed to save todos:', e);
        }
    }
    
    // Rendering
    render() {
        this.renderTodoList();
        this.renderStats();
        this.updateFilterButtons();
    }
    
    renderTodoList() {
        const todoList = document.getElementById('todo-list');
        const emptyState = document.getElementById('empty-state');
        const filteredTodos = this.getFilteredTodos();
        
        if (filteredTodos.length === 0) {
            todoList.style.display = 'none';
            emptyState.style.display = 'flex';
            return;
        }
        
        todoList.style.display = 'flex';
        emptyState.style.display = 'none';
        
        todoList.innerHTML = filteredTodos.map(todo => this.createTodoHTML(todo)).join('');
        
        // Bind events for todo items
        this.bindTodoEvents();
    }
    
    createTodoHTML(todo) {
        return `
            <li class="todo-item" data-id="${todo.id}">
                <div class="todo-content">
                    <input 
                        type="checkbox" 
                        class="todo-checkbox" 
                        ${todo.completed ? 'checked' : ''}
                        aria-label="${todo.completed ? 'Mark as active' : 'Mark as completed'}"
                    />
                    <button 
                        class="todo-text ${todo.completed ? 'completed' : ''}" 
                        aria-label="Edit ${todo.title}"
                    >
                        ${this.escapeHtml(todo.title)}
                    </button>
                </div>
                <div class="todo-actions">
                    <button class="delete-btn" aria-label="Delete task">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M3 6h18"></path>
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </li>
        `;
    }
    
    bindTodoEvents() {
        const todoItems = document.querySelectorAll('.todo-item');
        
        todoItems.forEach(item => {
            const id = item.dataset.id;
            const checkbox = item.querySelector('.todo-checkbox');
            const textBtn = item.querySelector('.todo-text');
            const deleteBtn = item.querySelector('.delete-btn');
            
            checkbox.addEventListener('change', () => this.toggleTodo(id));
            textBtn.addEventListener('dblclick', () => this.startEdit(id, textBtn));
            deleteBtn.addEventListener('click', () => this.deleteTodo(id));
        });
    }
    
    startEdit(id, textElement) {
        if (this.editingId) return; // Prevent multiple edits
        
        this.editingId = id;
        const todo = this.todos.find(t => t.id === id);
        const todoContent = textElement.parentElement;
        
        // Create edit input
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'todo-edit-input';
        input.value = todo.title;
        input.setAttribute('aria-label', 'Edit task');
        
        // Replace text button with input
        todoContent.replaceChild(input, textElement);
        input.focus();
        input.select();
        
        // Handle save/cancel
        const finishEdit = () => {
            if (this.editingId !== id) return; // Ensure we're still editing this item
            
            const newTitle = input.value.trim();
            if (newTitle && newTitle !== todo.title) {
                this.editTodo(id, newTitle);
            } else {
                this.render(); // Just re-render to cancel
            }
            this.editingId = null;
        };
        
        const cancelEdit = () => {
            this.editingId = null;
            this.render();
        };
        
        input.addEventListener('blur', finishEdit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                finishEdit();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEdit();
            }
        });
    }
    
    renderStats() {
        const itemsLeft = this.todos.filter(todo => !todo.completed).length;
        const hasCompleted = this.todos.some(todo => todo.completed);
        
        const itemsLeftEl = document.getElementById('items-left');
        const clearBtn = document.getElementById('clear-completed');
        
        itemsLeftEl.textContent = `${itemsLeft} ${itemsLeft === 1 ? 'item' : 'items'} left`;
        clearBtn.disabled = !hasCompleted;
    }
    
    // Event Handlers
    handleAddTodo(e) {
        e.preventDefault();
        const input = document.getElementById('todo-input');
        const title = input.value.trim();
        
        if (!title) return;
        
        this.addTodo(title);
        input.value = '';
    }
    
    // Utilities
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});
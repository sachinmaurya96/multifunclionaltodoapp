document.addEventListener('DOMContentLoaded', function() {
    let todos = [];
    let currentYear, currentMonth;
    let modalDate = null;
    let detailsTask = null;

    const todoForm = document.getElementById('todo-form');
    const todoInput = document.getElementById('todo-input');
    const todoDesc = document.getElementById('todo-desc');
    const todoDatetime = document.getElementById('todo-datetime');
    const todoStatus = document.getElementById('todo-status');
    const calendarHeader = document.getElementById('calendar-header');
    const calendarGrid = document.getElementById('calendar-grid');
    const modalOverlay = document.getElementById('modal-overlay');
    const modalDateLabel = document.getElementById('modal-date-label');
    const modalClose = document.getElementById('modal-close');
    const modalTasksList = document.getElementById('modal-tasks-list');
    const detailsOverlay = document.getElementById('details-overlay');
    const detailsTitle = document.getElementById('details-title');
    const detailsBody = document.getElementById('details-body');
    const detailsExtra = document.getElementById('details-extra');
    const detailsClose = document.getElementById('details-close');

    function datetimeLocalToDateStr(v) {
        // v: 'YYYY-MM-DDTHH:mm', return { date: YYYY-MM-DD, time: HH:mm }
        if (!v) return {date:'', time:''};
        let [d, t] = v.split('T');
        return {date:d, time:t||''};
    }
    function displayDateTime(dt) {
        // dt: 'YYYY-MM-DDTHH:mm' or 'YYYY-MM-DDTHH:mm:ss'
        if (!dt) return '(none)';
        let date = new Date(dt);
        if (isNaN(date.getTime())) return dt; // fallback: raw
        return date.toLocaleString();
    }
    function displayTimeShort(dt) {
        if (!dt) return '';
        let d = new Date(dt);
        if (isNaN(d.getTime())) return '';
        return d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
    }

    function getStatusBadgeClass(status) {
        switch (status) {
            case 'pending': return 'status-badge status-pending-badge';
            case 'inprogress': return 'status-badge status-inprogress-badge';
            case 'completed': return 'status-badge status-completed-badge';
            default: return 'status-badge';
        }
    }
    function getStatusClass(status) {
        return 'status-' + status;
    }

    function renderCalendarHeader() {
        const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        calendarHeader.innerHTML = weekdays.map(d=>`<div>${d}</div>`).join('');
    }

    function renderCalendar() {
        calendarGrid.innerHTML = '';
        const today = new Date();
        today.setHours(0,0,0,0);
        const year = currentYear;
        const month = currentMonth;
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month+1, 0);
        const startDay = firstDay.getDay();
        const totalDays = lastDay.getDate();
        const totalCells = Math.ceil((startDay + totalDays) / 7) * 7;
        for(let cell=0; cell<totalCells; cell++) {
            const cellDay = cell - startDay + 1;
            let cellDateStr, isCurrentMonth = false;
            if(cellDay >= 1 && cellDay <= totalDays) {
                cellDateStr = year + '-' + String(month+1).padStart(2, '0') + '-' + String(cellDay).padStart(2, '0');
                isCurrentMonth = true;
            } else {
                cellDateStr = null;
            }
            const cellDiv = document.createElement('div');
            cellDiv.className = 'calendar-cell' + (isCurrentMonth ? '' : ' disabled');
            if (isCurrentMonth) {
                const localToday = (new Date()).toISOString().split('T')[0];
                if (cellDateStr === localToday) {
                    cellDiv.classList.add('today');
                }
                const span = document.createElement('span');
                span.className = 'cell-date';
                span.textContent = cellDay;
                cellDiv.appendChild(span);
                // Show preview tasks for that exact date
                const cellTodos = todos.filter(t=>t.date === cellDateStr);
                if (cellTodos.length) {
                    const previewList = document.createElement('ul');
                    previewList.className = 'cell-todos';
                    cellTodos.slice(0,2).forEach(todo => {
                        const li = document.createElement('li');
                        li.className = getStatusClass(todo.status);
                        const badge = document.createElement('span');
                        badge.className = getStatusBadgeClass(todo.status);
                        badge.textContent = todo.status==='inprogress'?'In Progress':todo.status.charAt(0).toUpperCase()+todo.status.slice(1);
                        li.appendChild(badge);
                        // If long, show trailing dots
                        let preview = todo.text.length > 24 ? todo.text.slice(0,21) + '...' : todo.text;
                        li.appendChild(document.createTextNode(preview));
                        // (Optional: show assign time preview)
                        if (todo.time) {
                            const timeSpan = document.createElement('span');
                            timeSpan.style.marginLeft = '8px';
                            timeSpan.style.color = '#8886cc';
                            timeSpan.style.fontSize = '.92em';
                            timeSpan.textContent = displayTimeShort(todo.datetime || todo.time);
                            li.appendChild(timeSpan);
                        }
                        previewList.appendChild(li);
                    });
                    cellDiv.appendChild(previewList);
                    if (cellTodos.length > 2) {
                        const more = document.createElement('div');
                        more.style.fontSize = '0.93em';
                        more.style.color = '#ab4dbe';
                        more.style.marginTop = '2px';
                        more.textContent = `+ ${cellTodos.length - 2} more...`;
                        cellDiv.appendChild(more);
                    }
                }
                cellDiv.style.cursor = 'pointer';
                cellDiv.addEventListener('click', function(e) {
                    if (cellDateStr) {
                        openModal(cellDateStr);
                    }
                });
            }
            calendarGrid.appendChild(cellDiv);
        }
    }

    todoForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const text = todoInput.value.trim();
        const desc = todoDesc.value.trim();
        const datetimeRaw = todoDatetime.value; // 'YYYY-MM-DDTHH:mm'
        const status = todoStatus.value;
        if (text && datetimeRaw) {
            const dtObj = datetimeLocalToDateStr(datetimeRaw);
            todos.push({
                text,
                desc,
                datetime: datetimeRaw,
                date: dtObj.date,
                time: dtObj.time,
                status,
                completedAt: status==="completed" ? new Date().toISOString() : null
            });
            todoInput.value = '';
            todoDesc.value = '';
            todoDatetime.value = '';
            todoStatus.value = 'pending';
            renderCalendar();
        }
    });

    function setToTodayMonth() {
        const now = new Date();
        currentYear = now.getFullYear();
        currentMonth = now.getMonth();
    }

    function renderMonthNav() {
        const wrapper = document.getElementById('calendar-wrapper');
        let nav = document.getElementById('month-nav-bar');
        if (!nav) {
            nav = document.createElement('div');
            nav.id = 'month-nav-bar';
            nav.style.display = 'flex';
            nav.style.justifyContent = 'center';
            nav.style.alignItems = 'center';
            nav.style.margin = '10px 0 6px 0';
            nav.style.gap = '20px';
            wrapper.insertBefore(nav, calendarHeader);
        }
        nav.innerHTML = '';
        const prevBtn = document.createElement('button');
        prevBtn.textContent = '◀';
        prevBtn.style.fontSize = '1.07em';
        prevBtn.className = 'delete-btn';
        prevBtn.onclick = function() {
            if(currentMonth === 0) {
                currentMonth = 11;
                currentYear--;
            } else {
                currentMonth--;
            }
            renderMonthNav();
            renderCalendar();
        };
        const nextBtn = document.createElement('button');
        nextBtn.textContent = '▶';
        nextBtn.style.fontSize = '1.07em';
        nextBtn.className = 'delete-btn';
        nextBtn.onclick = function() {
            if(currentMonth === 11) {
                currentMonth = 0;
                currentYear++;
            } else {
                currentMonth++;
            }
            renderMonthNav();
            renderCalendar();
        };
        const monthName = document.createElement('span');
        monthName.textContent = `${new Date(currentYear, currentMonth).toLocaleString(undefined, {month: 'long', year:'numeric'})}`;
        monthName.style.fontWeight = 'bold';
        monthName.style.color = '#4066ae';
        nav.appendChild(prevBtn);
        nav.appendChild(monthName);
        nav.appendChild(nextBtn);
    }

    function openModal(dateStr) {
        modalDate = dateStr;
        modalDateLabel.textContent = new Date(dateStr + 'T00:00').toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'});
        modalOverlay.classList.remove('hidden');
        renderModalTasks();
    }

    function renderModalTasks() {
        modalTasksList.innerHTML = '';
        let dayTodos = todos.filter(t=>t.date===modalDate);
        if(dayTodos.length === 0) {
            const li = document.createElement('li');
            li.textContent = 'No tasks for this date.';
            modalTasksList.appendChild(li);
            return;
        }
        dayTodos.forEach(todo => {
            const li = document.createElement('li');
            li.className = getStatusClass(todo.status);
            const badge = document.createElement('span');
            badge.className = getStatusBadgeClass(todo.status);
            badge.textContent = todo.status==='inprogress'?'In Progress':todo.status.charAt(0).toUpperCase()+todo.status.slice(1);
            // Task title (clickable for details if desc)
            const text = document.createElement('span');
            text.textContent = todo.text;
            text.style.flex = '1';
            text.className = todo.desc ? 'has-desc' : '';
            if (todo.desc || todo.datetime || todo.completedAt) {
                text.style.textDecoration = 'underline dotted #ab90d5';
                text.style.cursor = 'pointer';
                text.title = 'Click for details';
                text.addEventListener('click', function(e) {
                    e.stopPropagation();
                    openTaskDetails(todo);
                });
            }
            const statusSelect = document.createElement('select');
            statusSelect.className = 'status-select';
            ['pending', 'inprogress', 'completed'].forEach(function(opt) {
                const option = document.createElement('option');
                option.value = opt;
                option.textContent = opt==='inprogress'? 'In Progress' : opt.charAt(0).toUpperCase()+opt.slice(1);
                if(opt===todo.status)option.selected=true;
                statusSelect.appendChild(option);
            });
            statusSelect.addEventListener('change', function() {
                if (todo.status !== 'completed' && statusSelect.value === 'completed') {
                    todo.completedAt = new Date().toISOString();
                }
                if (statusSelect.value !== 'completed') {
                    todo.completedAt = null;
                }
                todo.status = statusSelect.value;
                renderModalTasks();
                renderCalendar();
            });
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = '✕';
            deleteBtn.className = 'delete-btn';
            deleteBtn.onclick = function() {
                const todoIdx = todos.indexOf(todo);
                if(todoIdx!==-1){ todos.splice(todoIdx, 1); renderModalTasks(); renderCalendar(); }
            };
            li.appendChild(badge);
            li.appendChild(text);
            li.appendChild(statusSelect);
            li.appendChild(deleteBtn);
            modalTasksList.appendChild(li);
        });
    }

    function openTaskDetails(task) {
        detailsTask = task;
        detailsTitle.textContent = task.text;
        detailsBody.textContent = task.desc || '(No description provided.)';
        let html = '<b>Assign:</b> ' + (task.datetime ? displayDateTime(task.datetime) : '(not set)');
        html += '<br/><b>Status:</b> ' + (task.status==='inprogress' ? 'In Progress' : task.status.charAt(0).toUpperCase()+task.status.slice(1));
        if (task.completedAt) {
            html += '<br/><b>Completed:</b> ' + displayDateTime(task.completedAt);
        }
        detailsExtra.innerHTML = html;
        detailsOverlay.classList.remove('hidden');
    }
    detailsClose.addEventListener('click', function() {
        detailsOverlay.classList.add('hidden');
        detailsTask = null;
    });
    detailsOverlay.addEventListener('click', function(e) {
        if (e.target === detailsOverlay) {
            detailsOverlay.classList.add('hidden');
            detailsTask = null;
        }
    });

    modalClose.addEventListener('click', function() {
        modalOverlay.classList.add('hidden');
        modalDate = null;
    });
    modalOverlay.addEventListener('click', function(e) {
        if (e.target === modalOverlay) {
            modalOverlay.classList.add('hidden');
            modalDate = null;
        }
    });

    function initCalendar() {
        setToTodayMonth();
        renderMonthNav();
        renderCalendarHeader();
        renderCalendar();
    }

    initCalendar();
});

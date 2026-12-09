# StudyFlow – Student Productivity Dashboard

A modern, responsive task dashboard for students. Organize academic and personal tasks, prioritize deadlines and track completion in one place.

Built with **HTML5, CSS3 and JavaScript** only. Tasks are saved in the browser's **Local Storage**, so there is no backend and nothing to install.

## Features

- Dashboard with total, pending, completed and overdue counts
- Overall completion percentage with an animated progress bar
- Upcoming deadlines panel
- Add, edit, delete tasks
- Mark tasks completed, or move them back to pending
- Task details: title, description, category (Academic / Personal), due date, priority (High / Medium / Low), status (Pending / Completed)
- Views: Dashboard, All Tasks, Pending Tasks, Completed Tasks, Add New Task
- Search by title, filter by category and priority, sort by due date / priority / newest
- Overdue tasks highlighted in red
- Automatic saving, tasks survive page refresh
- Responsive layout with a mobile slide-in menu
- Sample tasks added on first launch

## Project Structure

```
Student_Productivity_Dashboard/
├── index.html   (page structure)
├── style.css    (design and responsive layout)
├── script.js    (all logic and Local Storage)
└── README.md    (this file)
```

## How to Run

1. Open the `Student_Productivity_Dashboard` folder in VS Code.
2. Right-click `index.html` and choose **Open with Live Server** (install the "Live Server" extension if needed), **or** simply double-click `index.html` to open it in Chrome / Edge.

## How to Test

1. **Add:** Click *New Task*, fill the form, Save. The task appears in All Tasks.
2. **Edit:** Click the pencil icon on a task, change something, press Update Task.
3. **Complete:** Click the circle on the left of a task. It turns green. Click again to make it pending.
4. **Delete:** Click the bin icon, then confirm.
5. **Filter:** Use the search box and the category / priority dropdowns.
6. **Overdue:** The sample task "Submit DBMS assignment" is overdue and shown in red.
7. **Storage:** Refresh the page (F5). Your tasks must still be there.

## Resetting the Data

Open the browser console (F12) and run:

```js
localStorage.clear(); location.reload();
```

## Notes

- Data is stored per browser and per device. Clearing browser data removes the tasks.
- The Inter font is loaded from Google Fonts; if you are offline, a system font is used automatically.

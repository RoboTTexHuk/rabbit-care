import { getState } from '../state.js';

export function mount(){
  const ul = document.getElementById('tasks-list');
  if (!ul) return;
  const st = getState();
  ul.innerHTML = '';
  st.tasks.forEach(t=>{
    const li = document.createElement('li');
    const left = document.createElement('span');
    left.textContent = `${t.title}`;
    const note = document.createElement('input');
    note.placeholder = 'Note';
    li.append(left, note);
    ul.append(li);
  });
}


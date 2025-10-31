const subscribers = new Set();

const initialState = {
  rabbits: [{ id: 'default', name: 'Rabbyt' }],
  tasks: [
    { id: 'feed', code:'feed', title:'Feeding', weight: 3, mandatory:true },
    { id: 'water', code:'water', title:'Fresh water', weight: 3, mandatory:true },
    { id: 'clean', code:'clean', title:'Clean habitat', weight: 2, mandatory:true },
    { id: 'exercise', code:'exercise', title:'Exercise', weight: 1, mandatory:false },
    { id: 'groom', code:'groom', title:'Grooming', weight: 1, mandatory:false },
    { id: 'vaccine', code:'vaccine', title:'Vaccination', weight: 4, mandatory:false }
  ],
  careLogs: [],
  weights: [],
  settings: { hfToken: '', theme: 'light' },
  ui: { streak: 0, mood: 'happy', score: 0 }
};

let state = initialState;

export function getState(){ return state; }

export function setState(patch){
  state = { ...state, ...patch };
  subscribers.forEach(fn=>fn(state));
}

export function subscribe(fn){
  subscribers.add(fn);
  return ()=>subscribers.delete(fn);
}

export function update(path, value){
  state = { ...state, [path]: value };
  subscribers.forEach(fn=>fn(state));
}

export function reset(){ state = initialState; subscribers.forEach(fn=>fn(state)); }


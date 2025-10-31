import { getState } from '../state.js';

const FAQ = [
  { id:1, q:'What vegetables can rabbits eat?', a:'Base diet is hay. Vegetables: carrot as a treat, greens in moderation. Avoid onions/potatoes.' },
  { id:2, q:'How often to clean the habitat?', a:'Replace bedding and water daily; deep clean at least once a week.' },
  { id:3, q:'Dwarf rabbit normal weight?', a:'Typically 900–1600 g. Check breed/age specifics and body condition, not only weight.' },
  { id:4, q:'Signs of stress in rabbits', a:'Hiding, loss of appetite, teeth grinding, aggression. Provide shelter and calm environment.' }
];

let mini;
let initialized = false;

export function mount(){
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-text');
  const log = document.getElementById('chat-log');
  if (!form || !input || !log) return;

  if (!initialized) {
    mini = new MiniSearch({ fields:['q','a'], storeFields:['q','a'] });
    mini.addAll(FAQ);

    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      pushMsg('user', text);
      input.value='';

      const s = mini.search(text, { prefix:true, fuzzy:0.2 });
      if (s.length){
        pushMsg('bot', s[0].doc.a);
      } else if (getState().settings.hfToken){
        pushMsg('bot', 'Thinking… Meanwhile: base diet is hay, fresh water, and cleanliness.');
      } else {
        pushMsg('bot', 'Not in local tips yet. Try: "how to clean habitat?"');
      }
    });
    initialized = true;
  }
}

function pushMsg(role, text){
  const log = document.getElementById('chat-log');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.textContent = text;
  log.append(div);
  log.scrollTop = log.scrollHeight;
}


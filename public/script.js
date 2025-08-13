// Cliente para la pantalla de ranking (index.html)
const socket = io();
const listEl = document.getElementById('ranking');
const rewardEl = document.getElementById('reward');
const rewardTextEl = document.getElementById('rewardText');

function renderList(data){
  listEl.innerHTML = '';
  (data || []).forEach((a, idx) => {
    const li = document.createElement('li');
    li.className = 'item';
    li.innerHTML = `
      <div class="pos">#${idx + 1}</div>
      <div class="name">${a.name}</div>
      <div class="money">$${a.total.toLocaleString()}</div>
    `;
    listEl.appendChild(li);
  });
}

function showReward({ name, amount }){
  rewardTextEl.textContent = `${name} ganó una recompensa por $${Number(amount).toLocaleString()} 🎉`;
  rewardEl.classList.remove('hidden');
  rewardEl.classList.add('show');
  // Ocultar después de 6s
  setTimeout(() => {
    rewardEl.classList.remove('show');
    setTimeout(()=>rewardEl.classList.add('hidden'), 200);
  }, 6000);
}

socket.on('ranking:update', (data) => renderList(data));
socket.on('ranking:reward', (payload) => showReward(payload));

// Cargar al inicio
fetch('/api/asesores').then(r => r.json()).then(json => renderList(json.data || []));

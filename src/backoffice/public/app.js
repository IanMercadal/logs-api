// Los logs vienen de otras apps: se pintan siempre con textContent, nunca como HTML.
const $ = (id) => document.getElementById(id);
const form = $('filters');
let page = 1;
let lastRequest = 0;

async function api(path) {
  const res = await fetch(`/backoffice/api/${path}`);
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return res.json();
}

function buildQuery() {
  const params = new URLSearchParams();
  for (const [name, value] of new FormData(form)) {
    if (!value) continue;
    // Los días van en hora local e incluyen completo el día "hasta"
    if (name === 'from') {
      params.set(name, new Date(`${value}T00:00:00.000`).toISOString());
    } else if (name === 'to') {
      params.set(name, new Date(`${value}T23:59:59.999`).toISOString());
    } else {
      params.set(name, value);
    }
  }
  params.set('page', page);
  return params;
}

function addCell(row, text) {
  const cell = document.createElement('td');
  cell.textContent = text;
  row.append(cell);
  return cell;
}

function buildRow(log) {
  const row = document.createElement('tr');
  const user = [log.userLabel, log.userId && `#${log.userId}`];
  addCell(row, new Date(log.createdAt).toLocaleString());
  addCell(row, log.app);
  addCell(row, user.filter(Boolean).join(' ') || '—');
  addCell(row, log.action);
  addCell(row, [log.entity, log.entityId].filter(Boolean).join(' / ') || '—');

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.textContent = 'Ver';
  button.addEventListener('click', () => {
    $('detail-body').textContent = JSON.stringify(log, null, 2);
    $('detail').showModal();
  });
  addCell(row, '').append(button);
  return row;
}

async function load() {
  const request = ++lastRequest;
  $('status').textContent = 'Cargando…';
  try {
    const { items, total, limit } = await api(`logs?${buildQuery()}`);
    if (request !== lastRequest) return; // ya hay una búsqueda más reciente
    const pages = Math.max(1, Math.ceil(total / limit));
    $('rows').replaceChildren(...items.map(buildRow));
    $('status').textContent = total ? `${total} logs` : 'Sin resultados';
    $('page').textContent = `Página ${page} de ${pages}`;
    $('prev').disabled = page <= 1;
    $('next').disabled = page >= pages;
  } catch (error) {
    if (request !== lastRequest) return;
    $('rows').replaceChildren();
    $('status').textContent =
      `No se pudieron cargar los logs. ${error.message}`;
  }
}

function goTo(newPage) {
  page = newPage;
  load();
}

async function loadApps() {
  try {
    for (const app of await api('apps')) form.elements.app.add(new Option(app));
  } catch {
    // Sin la lista de apps se puede seguir usando el resto de filtros
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  goTo(1);
});
// El evento reset salta antes de vaciar los campos
form.addEventListener('reset', () => setTimeout(() => goTo(1)));
$('prev').addEventListener('click', () => goTo(page - 1));
$('next').addEventListener('click', () => goTo(page + 1));

loadApps();
load();

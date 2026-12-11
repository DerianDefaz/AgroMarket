async function iniciarPagina() {
  const [pedidos, productos] = await Promise.all([
    listarTodosPedidos(),
    listarProductos(false)
  ]);

  const validos = pedidos.filter(p => p.estado !== "cancelado");
  const ingresos = validos.reduce((acc, p) => acc + Number(p.total || 0), 0);
  const activos = pedidos.filter(p => !["entregado", "cancelado"].includes(p.estado)).length;
  const stockCritico = productos.filter(p => p.activo !== false && (p.stock_actual || 0) <= 5).length;

  document.getElementById("kpiContainer").innerHTML = `
    <div class="col-md-4">
      <div class="card p-3 border-start border-success border-4 shadow-sm">
        <span class="text-muted small fw-semibold text-uppercase">Ingresos Generados</span>
        <h3 class="fw-extrabold text-dark mb-0 mt-1">$${ingresos.toFixed(2)}</h3>
      </div>
    </div>
    <div class="col-md-4">
      <div class="card p-3 border-start border-warning border-4 shadow-sm">
        <span class="text-muted small fw-semibold text-uppercase">Pedidos Activos</span>
        <h3 class="fw-extrabold text-dark mb-0 mt-1">${activos}</h3>
      </div>
    </div>
    <div class="col-md-4">
      <div class="card p-3 border-start border-danger border-4 shadow-sm">
        <span class="text-muted small fw-semibold text-uppercase">Productos Stock Crítico (≤ 5)</span>
        <h3 class="fw-extrabold text-dark mb-0 mt-1">${stockCritico}</h3>
      </div>
    </div>
  `;

  const ultimos = pedidos.slice(0, 6);
  document.getElementById("ultimosPedidosAdmin").innerHTML = ultimos.length === 0
    ? `<p class="text-muted mb-0">No hay pedidos aún.</p>`
    : ultimos.map(p => `
      <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
        <div>
          <strong>#${p.id.slice(0, 6).toUpperCase()}</strong> — ${p.cliente_nombre}
          <small class="text-muted d-block">${p.direccion_entrega}</small>
        </div>
        <div class="text-end">
          <span class="badge bg-dark">${ETIQUETAS_ESTADO[p.estado] || p.estado}</span>
          <div class="fw-bold text-success small">$${Number(p.total).toFixed(2)}</div>
        </div>
      </div>
    `).join("");
}

protegerPagina(["administrador"]);

let PEDIDOS_ADMIN = [];
let REPARTIDORES_ADMIN = [];

async function iniciarPagina() {
  const [pedidos, usuarios] = await Promise.all([
    listarTodosPedidos(),
    listarUsuarios()
  ]);
  PEDIDOS_ADMIN = pedidos;
  REPARTIDORES_ADMIN = usuarios.filter(u => u.rol === "repartidor" && u.activo !== false);
  renderizarPedidosAdmin();
}

function renderizarPedidosAdmin() {
  const cont = document.getElementById("contenedorPedidosAdmin");
  if (PEDIDOS_ADMIN.length === 0) {
    cont.innerHTML = `<div class="alert alert-info">No hay pedidos registrados.</div>`;
    return;
  }

  cont.innerHTML = PEDIDOS_ADMIN.map(p => {
    const siguientes = TRANSICIONES_VALIDAS[p.estado] || [];
    const opcionesEstado = siguientes.map(est =>
      `<option value="${est}">${ETIQUETAS_ESTADO[est] || est}</option>`
    ).join("");

    const opcionesRep = REPARTIDORES_ADMIN.map(r =>
      `<option value="${r.id}" ${p.repartidor_id === r.id ? "selected" : ""}>${r.nombre} ${r.apellido}</option>`
    ).join("");

    const prods = (p.detalles || []).map(d => `${d.cantidad}x ${d.nombre_producto}`).join(", ");
    const compLink = p.comprobante_url
      ? `<a href="${p.comprobante_url}" target="_blank" class="small text-primary d-inline-block mt-1">📎 Ver Comprobante</a>`
      : "";

    const controlesHtml = siguientes.length > 0
      ? `<div class="row g-2 mt-2">
          <div class="col-md-4">
            <select id="est-${p.id}" class="form-select form-select-sm">${opcionesEstado}</select>
          </div>
          <div class="col-md-4">
            <select id="rep-${p.id}" class="form-select form-select-sm">
              <option value="">-- Asignar Repartidor --</option>
              ${opcionesRep}
            </select>
          </div>
          <div class="col-md-4">
            <button onclick="aplicarCambioEstado('${p.id}')" class="btn btn-sm btn-primary w-100">Actualizar Estado</button>
          </div>
        </div>`
      : `<small class="text-muted d-block mt-2">Estado final cerrado (Patrón State).</small>`;

    return `
      <div class="card p-3 mb-3 shadow-sm">
        <div class="d-flex justify-content-between align-items-center">
          <strong>Pedido #${p.id.slice(0, 6).toUpperCase()} — ${p.cliente_nombre} ($${Number(p.total).toFixed(2)})</strong>
          <span class="badge bg-dark">${ETIQUETAS_ESTADO[p.estado] || p.estado}</span>
        </div>
        <small class="text-muted">${p.direccion_entrega} | Pago: ${p.forma_pago}</small>
        <small class="text-muted">Detalle: ${prods}</small>
        ${compLink}
        ${controlesHtml}
      </div>
    `;
  }).join("");
}

async function aplicarCambioEstado(pedidoId) {
  const pedido = PEDIDOS_ADMIN.find(x => x.id === pedidoId);
  const nuevoEstado = document.getElementById(`est-${pedidoId}`).value;
  const repId = document.getElementById(`rep-${pedidoId}`).value;

  let repData = null;
  if (repId) {
    const rep = REPARTIDORES_ADMIN.find(r => r.id === repId);
    if (rep) repData = { id: rep.id, nombre: `${rep.nombre} ${rep.apellido}` };
  }

  try {
    await cambiarEstadoPedido(
      pedidoId,
      pedido,
      nuevoEstado,
      window.USUARIO_ACTUAL.uid,
      `Actualizado por Admin a ${ETIQUETAS_ESTADO[nuevoEstado]}`,
      repData
    );
    mostrarToast("Estado del pedido actualizado");
    PEDIDOS_ADMIN = await listarTodosPedidos();
    renderizarPedidosAdmin();
  } catch (err) {
    mostrarToast(err.message, "danger");
  }
}

protegerPagina(["administrador"]);

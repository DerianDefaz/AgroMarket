let PEDIDOS_REP = [];

async function iniciarPagina(usuario) {
  document.getElementById("repNombreBadge").textContent = `${usuario.nombre} ${usuario.apellido}`;
  PEDIDOS_REP = await listarTodosPedidos();
  renderizarEntregas();
}

function renderizarEntregas() {
  const uid = window.USUARIO_ACTUAL.uid;
  const esAdmin = window.USUARIO_ACTUAL.rol === "administrador";

  const disponibles = PEDIDOS_REP.filter(p =>
    p.tipo === "delivery" &&
    !p.repartidor_id &&
    ["pendiente", "confirmado", "en_preparacion"].includes(p.estado)
  );

  const activas = PEDIDOS_REP.filter(p =>
    p.estado === "en_camino" && (esAdmin || p.repartidor_id === uid)
  );

  const completadas = PEDIDOS_REP.filter(p =>
    p.estado === "entregado" && (esAdmin || p.repartidor_id === uid)
  );

  document.getElementById("countDisp").textContent = disponibles.length;
  document.getElementById("countAct").textContent = activas.length;
  document.getElementById("countComp").textContent = completadas.length;

  document.getElementById("tab-disponibles").innerHTML = disponibles.length === 0
    ? `<div class="alert alert-info">No hay pedidos pendientes en la bolsa en este momento.</div>`
    : disponibles.map(p => {
      const prods = (p.detalles || []).map(d => `${d.cantidad}x ${d.nombre_producto}`).join(", ");
      return `
        <div class="card p-3 mb-3 shadow-sm border-start border-warning border-4">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <h5 class="mb-1">Pedido #${p.id.slice(0, 6).toUpperCase()} — ${p.cliente_nombre}</h5>
              <p class="mb-1"><strong>📍 Destino:</strong> ${p.direccion_entrega}</p>
              <p class="mb-1"><strong>💰 Total:</strong> $${Number(p.total).toFixed(2)} (${p.forma_pago})</p>
              <small class="text-muted"><strong>Productos:</strong> ${prods}</small>
            </div>
            <button onclick="tomarPedido('${p.id}')" class="btn btn-success fw-bold">🛵 Tomar Pedido</button>
          </div>
        </div>
      `;
    }).join("");

  document.getElementById("tab-activas").innerHTML = activas.length === 0
    ? `<div class="alert alert-secondary">No tienes entregas en curso.</div>`
    : activas.map(p => `
      <div class="card p-3 mb-3 shadow-sm border-start border-primary border-4">
        <div class="d-flex justify-content-between">
          <h5>Pedido #${p.id.slice(0, 6).toUpperCase()} — ${p.cliente_nombre}</h5>
          <span class="badge bg-primary">En Camino</span>
        </div>
        <p class="mb-1"><strong>📍 Ubicación Exacta:</strong> ${p.direccion_entrega}</p>
        <p class="mb-2">
          <strong>Cobro:</strong>
          ${p.forma_pago === "efectivo"
            ? `<span class="text-danger fw-bold">Cobrar $${Number(p.total).toFixed(2)} en efectivo</span>`
            : `<span class="text-success fw-bold">Pagado por transferencia (No cobrar)</span>`}
        </p>
        <div class="d-flex flex-wrap gap-2">
          <select id="tiempo-${p.id}" class="form-select form-select-sm" style="width:auto;">
            <option value="5 min">5 min</option>
            <option value="10 min">10 min</option>
            <option value="15 min">15 min</option>
            <option value="20 min">20 min</option>
            <option value="30 min">30 min</option>
          </select>
          <button onclick="notificarTiempo('${p.id}')" class="btn btn-sm btn-outline-primary">⏱️ Tiempo Estimado</button>
          <button onclick="confirmarEntregado('${p.id}')" class="btn btn-sm btn-success fw-bold">✅ Entregado</button>
        </div>
      </div>
    `).join("");

  document.getElementById("tab-historial").innerHTML = completadas.length === 0
    ? `<p class="text-muted">Aún no has completado entregas.</p>`
    : completadas.map(p => `
      <div class="card p-2 mb-2 shadow-sm">
        <div class="d-flex justify-content-between align-items-center">
          <span><strong>#${p.id.slice(0, 6).toUpperCase()}</strong> — ${p.cliente_nombre} (${p.direccion_entrega})</span>
          <span class="badge bg-success">Entregado • $${Number(p.total).toFixed(2)}</span>
        </div>
      </div>
    `).join("");
}

async function tomarPedido(pedidoId) {
  const pedido = PEDIDOS_REP.find(x => x.id === pedidoId);
  const repData = {
    id: window.USUARIO_ACTUAL.uid,
    nombre: `${window.USUARIO_ACTUAL.nombre} ${window.USUARIO_ACTUAL.apellido}`
  };
  try {
    // Avanzar estados respetando estrictamente Patrón State
    if (pedido.estado === "pendiente") {
      await cambiarEstadoPedido(pedidoId, pedido, "confirmado", repData.id, "Confirmado por repartidor");
      pedido.estado = "confirmado";
    }
    if (pedido.estado === "confirmado") {
      await cambiarEstadoPedido(pedidoId, pedido, "en_preparacion", repData.id, "En preparación");
      pedido.estado = "en_preparacion";
    }
    await cambiarEstadoPedido(pedidoId, pedido, "en_camino", repData.id, `Tomado por ${repData.nombre}`, repData);
    mostrarToast("¡Pedido asignado a tus entregas!");
    PEDIDOS_REP = await listarTodosPedidos();
    renderizarEntregas();
  } catch (err) {
    mostrarToast(err.message, "danger");
  }
}

async function notificarTiempo(pedidoId) {
  const tiempo = document.getElementById(`tiempo-${pedidoId}`).value;
  await actualizarTiempoEstimado(pedidoId, tiempo);
  mostrarToast(`Tiempo estimado (${tiempo}) notificado al cliente`, "info");
}

async function confirmarEntregado(pedidoId) {
  const pedido = PEDIDOS_REP.find(x => x.id === pedidoId);
  try {
    await cambiarEstadoPedido(pedidoId, pedido, "entregado", window.USUARIO_ACTUAL.uid, "Entregado al cliente");
    mostrarToast("✅ Pedido marcado como ENTREGADO");
    PEDIDOS_REP = await listarTodosPedidos();
    renderizarEntregas();
  } catch (err) {
    mostrarToast(err.message, "danger");
  }
}

protegerPagina(["repartidor", "administrador"]);

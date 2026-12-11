// ── PATRÓN STATE: TRANSICIONES VÁLIDAS DE UN PEDIDO ───────────────
const TRANSICIONES_VALIDAS = {
  pendiente:          ["confirmado", "cancelado"],
  confirmado:         ["en_preparacion", "cancelado"],
  en_preparacion:     ["en_camino", "listo_para_retirar", "cancelado"],
  en_camino:          ["entregado", "cancelado"],
  listo_para_retirar: ["entregado", "cancelado"],
  entregado:          [],
  cancelado:          []
};

const ETIQUETAS_ESTADO = {
  pendiente:          "Pendiente",
  confirmado:         "Confirmado",
  en_preparacion:     "En Preparación",
  en_camino:          "En Camino",
  listo_para_retirar: "Listo para Retirar",
  entregado:          "Entregado",
  cancelado:          "Cancelado"
};

function puedeTransicionar(estadoActual, nuevoEstado) {
  return (TRANSICIONES_VALIDAS[estadoActual] || []).includes(nuevoEstado);
}

// ── UTILIDAD DE NOTIFICACIONES (TOAST BOOTSTRAP) ──────────────────
function mostrarToast(mensaje, tipo = "success") {
  let contenedor = document.getElementById("toastContainer");
  if (!contenedor) {
    contenedor = document.createElement("div");
    contenedor.id = "toastContainer";
    contenedor.className = "toast-container position-fixed top-0 end-0 p-3";
    contenedor.style.zIndex = "1055";
    document.body.appendChild(contenedor);
  }

  const colores = {
    success: "bg-success text-white",
    danger:  "bg-danger text-white",
    warning: "bg-warning text-dark",
    info:    "bg-primary text-white"
  };

  const toastEl = document.createElement("div");
  toastEl.className = `toast align-items-center border-0 rounded-4 shadow ${colores[tipo] || colores.success}`;
  toastEl.setAttribute("role", "alert");
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body fw-semibold">${mensaje}</div>
      <button type="button" class="btn-close ${tipo === 'warning' ? '' : 'btn-close-white'} me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>
  `;
  contenedor.appendChild(toastEl);
  const bsToast = new bootstrap.Toast(toastEl, { delay: 3500 });
  bsToast.show();
  toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
}

function ocultarLoader() {
  const loader = document.getElementById("globalLoader");
  if (loader) loader.remove();
}

// ── ATAJO OCULTO DEL ADMINISTRADOR: Ctrl + Shift + A ──────────────
document.addEventListener("keydown", async (e) => {
  if (e.ctrlKey && e.shiftKey && (e.key === "A" || e.key === "a")) {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;
    try {
      const datos = await obtenerUsuario(user.uid);
      if (datos && datos.rol === "administrador") {
        window.location.href = "/admin/dashboard.html";
      }
    } catch (err) {
      console.error(err);
    }
  }
});

// ── RENDERIZAR NAVBAR DINÁMICO SEGÚN ROL ──────────────────────────
function renderizarNavbar(usuario) {
  const navContainer = document.getElementById("navbarContainer");
  if (!navContainer || !usuario) return;

  const carrito = JSON.parse(localStorage.getItem("agromarket_carrito") || "[]");
  const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);

  let linksHtml = "";
  if (usuario.rol !== "repartidor") {
    linksHtml += `
      <li class="nav-item">
        <a href="/catalogo.html" class="nav-link text-white nav-pill-custom">
          <i class="bi bi-shop me-1"></i> Catálogo
        </a>
      </li>
      <li class="nav-item">
        <a href="/carrito.html" class="nav-link text-white nav-pill-custom">
          <i class="bi bi-bag-check me-1"></i> Carrito
          <span id="badgeCarritoNav" class="badge bg-warning text-dark rounded-pill ms-1">${totalItems}</span>
        </a>
      </li>
      <li class="nav-item">
        <a href="/mis-pedidos.html" class="nav-link text-white nav-pill-custom">
          <i class="bi bi-receipt me-1"></i> Mis Pedidos
        </a>
      </li>
    `;
  }

  if (usuario.rol === "repartidor" || usuario.rol === "administrador") {
    linksHtml += `
      <li class="nav-item">
        <a href="/repartidor/entregas.html" class="nav-link text-white nav-pill-custom">
          <i class="bi bi-bicycle me-1"></i> Entregas
        </a>
      </li>
    `;
  }

  navContainer.innerHTML = `
    <nav class="navbar navbar-expand-lg navbar-dark navbar-agro sticky-top mb-4">
      <div class="container">
        <a class="navbar-brand d-flex align-items-center gap-2" href="${usuario.rol === 'repartidor' ? '/repartidor/entregas.html' : '/catalogo.html'}">
          <span class="bg-white text-success rounded-circle d-inline-flex align-items-center justify-content-center" style="width:36px;height:36px;">
            <i class="bi bi-flower1"></i>
          </span>
          <span>AgroMarket <span class="text-warning">ULEAM</span></span>
        </a>
        <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#menuPrincipal">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="menuPrincipal">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-1 ms-lg-3">
            ${linksHtml}
          </ul>
          <div class="d-flex align-items-center gap-2 mt-2 mt-lg-0">
            <span class="btn btn-sm profile-pill-btn rounded-pill px-3 py-1 d-inline-flex align-items-center gap-2">
              <i class="bi bi-person-circle text-warning fs-6"></i>
              <span>${usuario.nombre} <strong class="text-warning text-uppercase">(${usuario.rol})</strong></span>
            </span>
            <button onclick="cerrarSesion()" class="btn btn-sm btn-outline-light rounded-pill px-3">
              <i class="bi bi-box-arrow-right"></i> Salir
            </button>
          </div>
        </div>
      </div>
    </nav>
  `;
}

// ── POLIMORFISMO: PROTECCIÓN DE PÁGINAS POR ROL ───────────────────
window.USUARIO_ACTUAL = null;

function protegerPagina(rolesPermitidos = []) {
  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      window.location.href = "/login.html";
      return;
    }
    try {
      const datos = await obtenerUsuario(user.uid);
      if (!datos || datos.activo === false) {
        await auth.signOut();
        window.location.href = "/login.html";
        return;
      }

      if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(datos.rol)) {
        if (datos.rol === "repartidor") {
          window.location.href = "/repartidor/entregas.html";
        } else {
          window.location.href = "/catalogo.html";
        }
        return;
      }

      window.USUARIO_ACTUAL = { uid: user.uid, ...datos };
      renderizarNavbar(window.USUARIO_ACTUAL);
      ocultarLoader();

      if (typeof iniciarPagina === "function") {
        await iniciarPagina(window.USUARIO_ACTUAL);
      }
    } catch (error) {
      console.error("Error verificando sesión:", error);
      ocultarLoader();
      mostrarToast("Error cargando perfil: " + error.message, "danger");
    }
  });
}

async function cerrarSesion() {
  await auth.signOut();
  localStorage.removeItem("agromarket_carrito");
  window.location.href = "/login.html";
}

let PRODUCTOS_ADMIN = [];
let CATEGORIAS_ADMIN = [];

async function iniciarPagina() {
  const [prods, cats] = await Promise.all([
    listarProductos(false),
    listarCategorias(true)
  ]);
  PRODUCTOS_ADMIN = prods;
  CATEGORIAS_ADMIN = cats;

  document.getElementById("np-cat").innerHTML = cats.map(c =>
    `<option value="${c.id}">${c.nombre}</option>`
  ).join("");

  renderizarProductosAdmin();
}

function renderizarProductosAdmin() {
  document.getElementById("tablaProductosAdmin").innerHTML = PRODUCTOS_ADMIN.map(p => `
    <tr>
      <td>
        <strong>${p.nombre}</strong><br>
        <small class="text-muted">${p.categoria_nombre || ""} (${p.unidad})</small>
      </td>
      <td style="width:95px;">
        <input type="number" step="0.01" id="precio-${p.id}" value="${Number(p.precio).toFixed(2)}" class="form-control form-control-sm">
      </td>
      <td style="width:85px;">
        <input type="number" min="0" id="stock-${p.id}" value="${p.stock_actual}" class="form-control form-control-sm">
      </td>
      <td style="width:160px;">
        <input type="file" id="img-${p.id}" class="form-control form-control-sm" accept="image/*">
      </td>
      <td>
        <button onclick="guardarEdicionProducto('${p.id}')" class="btn btn-sm btn-success">Guardar</button>
      </td>
    </tr>
  `).join("");
}

async function guardarEdicionProducto(prodId) {
  const prod = PRODUCTOS_ADMIN.find(x => x.id === prodId);
  const precio = document.getElementById(`precio-${prodId}`).value;
  const stock_actual = document.getElementById(`stock-${prodId}`).value;
  const archivo = document.getElementById(`img-${prodId}`).files[0];

  try {
    let imagen_url = null;
    if (archivo) {
      imagen_url = await subirImagen(archivo, "productos");
    }
    await actualizarProducto(prodId, { precio, stock_actual, imagen_url }, prod.stock_actual, window.USUARIO_ACTUAL.uid);
    mostrarToast(`Producto ${prod.nombre} actualizado`);
    PRODUCTOS_ADMIN = await listarProductos(false);
    renderizarProductosAdmin();
  } catch (err) {
    mostrarToast(err.message, "danger");
  }
}

document.getElementById("formNuevoProducto").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("btnCrearProd");
  btn.disabled = true;

  try {
    const catId = document.getElementById("np-cat").value;
    const catObj = CATEGORIAS_ADMIN.find(c => c.id === catId);
    const archivo = document.getElementById("np-img").files[0];
    let imagen_url = null;
    if (archivo) {
      imagen_url = await subirImagen(archivo, "productos");
    }

    await crearProducto({
      nombre: document.getElementById("np-nombre").value,
      categoria_id: catId,
      categoria_nombre: catObj ? catObj.nombre : "General",
      precio: document.getElementById("np-precio").value,
      stock_actual: document.getElementById("np-stock").value,
      unidad: document.getElementById("np-unidad").value,
      imagen_url
    }, window.USUARIO_ACTUAL.uid);

    e.target.reset();
    mostrarToast("Producto creado exitosamente");
    PRODUCTOS_ADMIN = await listarProductos(false);
    renderizarProductosAdmin();
  } catch (err) {
    mostrarToast(err.message, "danger");
  } finally {
    btn.disabled = false;
  }
});

protegerPagina(["administrador"]);

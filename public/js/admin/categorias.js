async function iniciarPagina() {
  const cats = await listarCategorias(false);
  document.getElementById("listaCategoriasAdmin").innerHTML = cats.map(c =>
    `<li class="list-group-item d-flex justify-content-between"><strong>${c.nombre}</strong><span class="badge bg-success">Activa</span></li>`
  ).join("");
}

document.getElementById("formNuevaCategoria").addEventListener("submit", async (e) => {
  e.preventDefault();
  const nombre = document.getElementById("catNombre").value;
  await crearCategoria(nombre);
  e.target.reset();
  mostrarToast("Categoría agregada");
  iniciarPagina();
});

protegerPagina(["administrador"]);

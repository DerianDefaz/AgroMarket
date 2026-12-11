async function iniciarPagina() {
  const zonas = await listarZonas(false);
  document.getElementById("tablaZonasAdmin").innerHTML = zonas.map(z => `
    <tr>
      <td><strong>${z.nombre}</strong></td>
      <td style="width:120px;"><input type="number" step="0.01" id="ztarifa-${z.id}" value="${Number(z.tarifa).toFixed(2)}" class="form-control form-control-sm"></td>
      <td><input type="checkbox" id="zactivo-${z.id}" class="form-check-input" ${z.activo !== false ? "checked" : ""}></td>
      <td><button onclick="guardarZona('${z.id}')" class="btn btn-sm btn-primary">Actualizar</button></td>
    </tr>
  `).join("");
}

async function guardarZona(zonaId) {
  const tarifa = document.getElementById(`ztarifa-${zonaId}`).value;
  const activo = document.getElementById(`zactivo-${zonaId}`).checked;
  await actualizarZona(zonaId, tarifa, activo);
  mostrarToast("Zona actualizada");
}

document.getElementById("formNuevaZona").addEventListener("submit", async (e) => {
  e.preventDefault();
  await crearZona(document.getElementById("zonaNombre").value, document.getElementById("zonaTarifa").value);
  e.target.reset();
  mostrarToast("Zona creada");
  iniciarPagina();
});

protegerPagina(["administrador"]);

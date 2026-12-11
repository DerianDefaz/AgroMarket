async function iniciarPagina() {
  const usuarios = await listarUsuarios();
  document.getElementById("tablaUsuariosAdmin").innerHTML = usuarios.map(u => {
    const badgeClass = u.rol === "administrador" ? "bg-danger" : (u.rol === "repartidor" ? "bg-warning text-dark" : "bg-success");
    return `
      <tr>
        <td><strong>${u.nombre} ${u.apellido}</strong></td>
        <td><small>${u.email}</small></td>
        <td><span class="badge ${badgeClass}">${u.rol}</span></td>
        <td class="d-flex gap-1">
          <select id="rol-${u.id}" class="form-select form-select-sm">
            <option value="cliente" ${u.rol === "cliente" ? "selected" : ""}>Cliente</option>
            <option value="repartidor" ${u.rol === "repartidor" ? "selected" : ""}>Repartidor</option>
            <option value="administrador" ${u.rol === "administrador" ? "selected" : ""}>Administrador</option>
          </select>
          <button onclick="cambiarRol('${u.id}', '${u.email}')" class="btn btn-sm btn-dark">Aplicar</button>
        </td>
      </tr>
    `;
  }).join("");
}

async function cambiarRol(uid, email) {
  const nuevoRol = document.getElementById(`rol-${uid}`).value;
  try {
    await actualizarRolUsuario(uid, email, nuevoRol);
    mostrarToast("Rol actualizado");
    iniciarPagina();
  } catch (err) {
    mostrarToast(err.message, "danger");
  }
}

document.getElementById("formCrearUsuario").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("uEmail").value.trim().toLowerCase();
  const pass = document.getElementById("uPass").value;
  const nombre = document.getElementById("uNombre").value.trim();
  const apellido = document.getElementById("uApellido").value.trim();
  const rol = document.getElementById("uRol").value;

  try {
    const cred = await auth.createUserWithEmailAndPassword(email, pass);
    await crearUsuarioDB(cred.user.uid, { nombre, apellido, email, rol });
    alert("Cuenta creada. Vuelve a iniciar sesión con tus credenciales de administrador.");
    window.location.href = "/login.html";
  } catch (err) {
    mostrarToast(err.message, "danger");
  }
});

protegerPagina(["administrador"]);

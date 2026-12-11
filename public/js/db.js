// ── ENCAPSULAMIENTO: TODAS LAS OPERACIONES DE FIRESTORE Y STORAGE ──

// 1. USUARIOS (HERENCIA DE ESTRUCTURA BASE DIFERENCIADA POR ROL)
async function crearUsuarioDB(uid, { nombre, apellido, email, rol = "cliente" }) {
  await db.collection("usuarios").doc(uid).set({
    nombre,
    apellido,
    email: email.toLowerCase().trim(),
    rol,
    activo: true,
    created_at: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function obtenerUsuario(uid) {
  const doc = await db.collection("usuarios").doc(uid).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

async function listarUsuarios() {
  const snap = await db.collection("usuarios").get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
}

async function actualizarRolUsuario(uid, email, nuevoRol) {
  if (email === ADMIN_PRINCIPAL_EMAIL) {
    throw new Error("No se puede cambiar el rol al administrador principal.");
  }
  await db.collection("usuarios").doc(uid).update({ rol: nuevoRol });
}

async function toggleEstadoUsuario(uid, email, activo) {
  if (email === ADMIN_PRINCIPAL_EMAIL) {
    throw new Error("No se puede desactivar al administrador principal.");
  }
  await db.collection("usuarios").doc(uid).update({ activo });
}

// 2. CATEGORÍAS
async function listarCategorias(soloActivas = true) {
  const snap = await db.collection("categorias").get();
  let lista = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if (soloActivas) lista = lista.filter(c => c.activo !== false);
  return lista.sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
}

async function crearCategoria(nombre) {
  return await db.collection("categorias").add({
    nombre: nombre.trim(),
    activo: true
  });
}

// 3. ZONAS DE DELIVERY
async function listarZonas(soloActivas = true) {
  const snap = await db.collection("zonas_delivery").get();
  let lista = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if (soloActivas) lista = lista.filter(z => z.activo !== false);
  return lista.sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
}

async function crearZona(nombre, tarifa) {
  return await db.collection("zonas_delivery").add({
    nombre: nombre.trim(),
    tarifa: parseFloat(tarifa),
    activo: true
  });
}

async function actualizarZona(zonaId, tarifa, activo) {
  await db.collection("zonas_delivery").doc(zonaId).update({
    tarifa: parseFloat(tarifa),
    activo: Boolean(activo)
  });
}

// 4. PRODUCTOS E INVENTARIO
async function listarProductos(soloActivos = true) {
  const snap = await db.collection("productos").get();
  let lista = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if (soloActivos) lista = lista.filter(p => p.activo !== false);
  return lista.sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
}

async function crearProducto(datos, usuarioId) {
  const ref = await db.collection("productos").add({
    nombre: datos.nombre.trim(),
    categoria_id: datos.categoria_id,
    categoria_nombre: datos.categoria_nombre || "General",
    precio: parseFloat(datos.precio),
    stock_actual: parseInt(datos.stock_actual, 10),
    unidad: datos.unidad.trim(),
    imagen_url: datos.imagen_url || null,
    activo: true,
    created_at: firebase.firestore.FieldValue.serverTimestamp()
  });

  await db.collection("movimientos_stock").add({
    producto_id: ref.id,
    producto_nombre: datos.nombre.trim(),
    tipo: "entrada",
    cantidad: parseInt(datos.stock_actual, 10),
    motivo: "Creación de producto",
    usuario_id: usuarioId,
    created_at: firebase.firestore.FieldValue.serverTimestamp()
  });
  return ref;
}

async function actualizarProducto(productoId, datos, stockAnterior, usuarioId) {
  const nuevoStock = parseInt(datos.stock_actual, 10);
  const updateData = {
    precio: parseFloat(datos.precio),
    stock_actual: nuevoStock
  };
  if (datos.imagen_url) {
    updateData.imagen_url = datos.imagen_url;
  }

  await db.collection("productos").doc(productoId).update(updateData);

  const diferencia = nuevoStock - stockAnterior;
  if (diferencia !== 0) {
    await db.collection("movimientos_stock").add({
      producto_id: productoId,
      tipo: diferencia > 0 ? "entrada" : "salida",
      cantidad: Math.abs(diferencia),
      motivo: "Ajuste manual desde Panel Admin",
      usuario_id: usuarioId,
      created_at: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
}

// 5. SUBIDA DE IMÁGENES (SOPORTA CLOUDINARY GRATIS O FIREBASE STORAGE)
async function subirImagen(archivo, carpeta) {
  if (!archivo) return null;

  // Opción A: Cloudinary (Plan gratuito sin tarjeta de crédito)
  if (typeof CLOUDINARY_CONFIG !== "undefined" && CLOUDINARY_CONFIG.habilitado) {
    const formData = new FormData();
    formData.append("file", archivo);
    formData.append("upload_preset", CLOUDINARY_CONFIG.uploadPreset);
    formData.append("folder", "agromarket_uleam/" + carpeta);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`,
      { method: "POST", body: formData }
    );
    if (!res.ok) throw new Error("Error subiendo imagen a Cloudinary");
    const data = await res.json();
    return data.secure_url;
  }

  // Opción B: Firebase Storage
  const nombreUnico = `${carpeta}/${Date.now()}_${archivo.name}`;
  const ref = storage.ref(nombreUnico);
  await ref.put(archivo);
  return await ref.getDownloadURL();
}

// 6. TRANSACCIONES DE STOCK (EVITA STOCK NEGATIVO CON CONCURRENCIA)
async function descontarStock(productoId, cantidad, motivo, usuarioId) {
  await db.runTransaction(async (transaction) => {
    const ref = db.collection("productos").doc(productoId);
    const doc = await transaction.get(ref);
    if (!doc.exists) throw new Error("Producto no encontrado");

    const stockActual = doc.data().stock_actual || 0;
    if (stockActual < cantidad) {
      throw new Error(`Stock insuficiente para ${doc.data().nombre} (disponible: ${stockActual})`);
    }
    transaction.update(ref, { stock_actual: stockActual - cantidad });
  });

  await db.collection("movimientos_stock").add({
    producto_id: productoId,
    tipo: "salida",
    cantidad,
    motivo,
    usuario_id: usuarioId,
    created_at: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function devolverStock(productoId, cantidad, motivo, usuarioId) {
  await db.runTransaction(async (transaction) => {
    const ref = db.collection("productos").doc(productoId);
    const doc = await transaction.get(ref);
    if (!doc.exists) return;
    const stockActual = doc.data().stock_actual || 0;
    transaction.update(ref, { stock_actual: stockActual + cantidad });
  });

  await db.collection("movimientos_stock").add({
    producto_id: productoId,
    tipo: "entrada",
    cantidad,
    motivo,
    usuario_id: usuarioId,
    created_at: firebase.firestore.FieldValue.serverTimestamp()
  });
}

// 7. PEDIDOS (DETALLES EMBEBIDOS + HISTORIAL APPEND-ONLY + PATRÓN STATE)
async function crearPedido(datosPedido) {
  // Primero descontar stock de forma atómica
  for (const item of datosPedido.detalles) {
    await descontarStock(
      item.producto_id,
      item.cantidad,
      `Venta Pedido de ${datosPedido.cliente_nombre}`,
      datosPedido.cliente_id
    );
  }

  const ahoraIso = new Date().toISOString();
  const pedidoDoc = {
    cliente_id: datosPedido.cliente_id,
    cliente_nombre: datosPedido.cliente_nombre,
    tipo: datosPedido.tipo,
    estado: "pendiente",
    subtotal: parseFloat(datosPedido.subtotal.toFixed(2)),
    tarifa_envio: parseFloat(datosPedido.tarifa_envio.toFixed(2)),
    total: parseFloat(datosPedido.total.toFixed(2)),
    zona_id: datosPedido.zona_id || null,
    zona_nombre: datosPedido.zona_nombre || null,
    direccion_entrega: datosPedido.direccion_entrega,
    forma_pago: datosPedido.forma_pago,
    comprobante_url: datosPedido.comprobante_url || null,
    repartidor_id: null,
    repartidor_nombre: null,
    tiempo_estimado: null,
    notas: datosPedido.notas || "",
    detalles: datosPedido.detalles,
    historial: [
      {
        estado_nuevo: "pendiente",
        fecha: ahoraIso,
        nota: "Pedido creado por el cliente"
      }
    ],
    created_at: firebase.firestore.FieldValue.serverTimestamp(),
    created_at_iso: ahoraIso
  };

  return await db.collection("pedidos").add(pedidoDoc);
}

async function listarPedidosCliente(clienteId) {
  const snap = await db.collection("pedidos")
    .where("cliente_id", "==", clienteId)
    .get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.created_at_iso || "").localeCompare(a.created_at_iso || ""));
}

async function listarTodosPedidos() {
  const snap = await db.collection("pedidos").get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.created_at_iso || "").localeCompare(a.created_at_iso || ""));
}

async function obtenerPedido(pedidoId) {
  const doc = await db.collection("pedidos").doc(pedidoId).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

async function cambiarEstadoPedido(pedidoId, pedido, nuevoEstado, usuarioId, nota = "", repartidorData = null) {
  if (!puedeTransicionar(pedido.estado, nuevoEstado)) {
    throw new Error(`Transición inválida: no se puede cambiar de "${pedido.estado}" a "${nuevoEstado}".`);
  }

  const nuevoRegistroHistorial = {
    estado_nuevo: nuevoEstado,
    fecha: new Date().toISOString(),
    nota: nota || `Cambio de ${pedido.estado} a ${nuevoEstado}`
  };

  const updateData = {
    estado: nuevoEstado,
    historial: firebase.firestore.FieldValue.arrayUnion(nuevoRegistroHistorial)
  };

  if (repartidorData && repartidorData.id) {
    updateData.repartidor_id = repartidorData.id;
    updateData.repartidor_nombre = repartidorData.nombre;
  }

  await db.collection("pedidos").doc(pedidoId).update(updateData);

  // Si se cancela, devolver automáticamente el stock al inventario
  if (nuevoEstado === "cancelado" && pedido.estado !== "cancelado") {
    for (const det of (pedido.detalles || [])) {
      await devolverStock(
        det.producto_id,
        det.cantidad,
        `Cancelación Pedido #${pedidoId.slice(0, 6)}`,
        usuarioId
      );
    }
  }
}

async function actualizarTiempoEstimado(pedidoId, tiempo) {
  await db.collection("pedidos").doc(pedidoId).update({
    tiempo_estimado: tiempo
  });
}

// 8. CARGA DE DATOS INICIALES (EJECUTAR UNA VEZ DESDE CONSOLA F12)
async function cargarDatosIniciales() {
  console.log("Iniciando carga de datos de Finca Lodana...");

  const categoriasBase = ["Verduras", "Frutas", "Lácteos", "Huevos y Granos"];
  const catMap = {};

  const catSnap = await db.collection("categorias").get();
  if (catSnap.empty) {
    for (const nombre of categoriasBase) {
      const ref = await db.collection("categorias").add({ nombre, activo: true });
      catMap[nombre] = ref.id;
    }
  } else {
    catSnap.docs.forEach(d => { catMap[d.data().nombre] = d.id; });
  }

  const zonasSnap = await db.collection("zonas_delivery").get();
  if (zonasSnap.empty) {
    await db.collection("zonas_delivery").add({ nombre: "Bloque A - Ingeniería", tarifa: 0.50, activo: true });
    await db.collection("zonas_delivery").add({ nombre: "Bloque B - Ciencias", tarifa: 0.50, activo: true });
    await db.collection("zonas_delivery").add({ nombre: "Bloque C - Administrativo", tarifa: 0.75, activo: true });
  }

  const prodSnap = await db.collection("productos").get();
  if (prodSnap.empty) {
    const productosDemo = [
      { nombre: "Brócoli Fresco", cat: "Verduras", precio: 0.75, stock: 25, unidad: "unidad" },
      { nombre: "Tomate Riñón", cat: "Verduras", precio: 1.10, stock: 40, unidad: "kg" },
      { nombre: "Plátano Verde", cat: "Frutas", precio: 0.25, stock: 60, unidad: "unidad" },
      { nombre: "Queso Fresco Lodana", cat: "Lácteos", precio: 2.50, stock: 15, unidad: "libra" },
      { nombre: "Cubeta de Huevos Criollos", cat: "Huevos y Granos", precio: 3.75, stock: 10, unidad: "cubeta" }
    ];

    for (const p of productosDemo) {
      await db.collection("productos").add({
        nombre: p.nombre,
        categoria_id: catMap[p.cat] || "",
        categoria_nombre: p.cat,
        precio: p.precio,
        stock_actual: p.stock,
        unidad: p.unidad,
        imagen_url: null,
        activo: true,
        created_at: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
  }

  console.log("✅ Datos iniciales de Agro Market ULEAM cargados correctamente.");
  alert("✅ Categorías, zonas y productos iniciales creados. Recarga la página.");
}

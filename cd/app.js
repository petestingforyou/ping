
"use strict";

const CLAVE_PRODUCTOS = "desplazamiento_productos";
const CLAVE_MOVIMIENTOS = "desplazamiento_movimientos";
const CLAVE_META_GENERAL = "desplazamiento_meta_general";

let productos = [];
let movimientos = [];
let metaGeneral = 0;

const elemento = (id) => document.getElementById(id);

function leerDatos() {
    try {
        const datosProductos = JSON.parse(localStorage.getItem(CLAVE_PRODUCTOS) || "[]");
        const datosMovimientos = JSON.parse(localStorage.getItem(CLAVE_MOVIMIENTOS) || "[]");
        const datoMeta = Number(localStorage.getItem(CLAVE_META_GENERAL) || 0);

        if (!Array.isArray(datosProductos) || !Array.isArray(datosMovimientos)) {
            throw new Error("Los datos guardados tienen un formato incorrecto.");
        }

        productos = datosProductos.map((p) => ({
            ...p,
            meta: Number.isSafeInteger(Number(p.meta)) && Number(p.meta) >= 0
                ? Number(p.meta)
                : 0
        }));

        movimientos = datosMovimientos;
        metaGeneral = Number.isSafeInteger(datoMeta) && datoMeta >= 0 ? datoMeta : 0;
    } catch (error) {
        console.error("No se pudieron leer los datos guardados:", error);
        productos = [];
        movimientos = [];
        metaGeneral = 0;
    }
}

function guardarDatos() {
    localStorage.setItem(CLAVE_PRODUCTOS, JSON.stringify(productos));
    localStorage.setItem(CLAVE_MOVIMIENTOS, JSON.stringify(movimientos));
    localStorage.setItem(CLAVE_META_GENERAL, String(metaGeneral));
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

function formatearMoneda(valor) {
    return Number(valor || 0).toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

function numeroValido(valor) {
    const numero = Number(valor);
    return Number.isSafeInteger(numero) && numero > 0;
}

function fechaLocal() {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, "0");
    const dia = String(ahora.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
}

function formatearFecha(fecha) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha))) {
        return String(fecha || "Sin fecha");
    }

    const [anio, mes, dia] = fecha.split("-");
    return `${dia}/${mes}/${anio}`;
}

function cambiarSeccion(nombre) {
    document.querySelectorAll(".seccion").forEach((seccion) => {
        seccion.classList.toggle("activa", seccion.id === nombre);
    });

    document.querySelectorAll(".boton-menu").forEach((boton) => {
        boton.classList.toggle("activo", boton.dataset.seccion === nombre);
    });

    if (nombre === "reportes") {
        mostrarReporte();
    }
}

function mostrarProductos() {
    const contenedor = elemento("listaProductos");

    if (productos.length === 0) {
        contenedor.innerHTML = '<div class="vacio">Todavía no hay productos registrados.</div>';
        return;
    }

    contenedor.innerHTML = productos.map((producto) => `
        <article class="elemento-lista">
            <div class="elemento-cabecera">
                <strong>${escaparHTML(producto.nombre)}</strong>
                <div class="acciones-elemento">
                    <button type="button" class="boton secundario boton-pequeno"
                        data-editar-producto="${escaparHTML(producto.id)}">
                        Editar producto
                    </button>
                    <button type="button" class="boton peligro boton-pequeno"
                        data-eliminar-producto="${escaparHTML(producto.id)}">
                        Eliminar
                    </button>
                </div>
            </div>
            <p>Meta individual: <strong>${producto.meta.toLocaleString("es-MX")} piezas</strong></p>
            <p>Precio de venta: <strong>${formatearMoneda(producto.precio || 0)}</strong></p>
            <p>Ganancia por pieza (10%): <strong>${formatearMoneda((producto.precio || 0) * 0.10)}</strong></p>
        </article>
    `).join("");
}

function actualizarSelector() {
    const selector = elemento("productoMovimiento");
    const valorAnterior = selector.value;

    selector.innerHTML = '<option value="">Selecciona un producto</option>';

    productos.forEach((producto) => {
        const opcion = document.createElement("option");
        opcion.value = producto.id;
        opcion.textContent = producto.nombre;
        selector.appendChild(opcion);
    });

    if (productos.some((producto) => producto.id === valorAnterior)) {
        selector.value = valorAnterior;
    }
}

function mostrarMovimientos() {
    const contenedor = elemento("listaMovimientos");

    const recientes = [...movimientos]
        .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
        .slice(0, 10);

    if (recientes.length === 0) {
        contenedor.innerHTML = '<div class="vacio">Todavía no hay desplazamientos registrados.</div>';
        return;
    }

    contenedor.innerHTML = recientes.map((movimiento) => `
        <article class="elemento-lista">
            <strong>${escaparHTML(movimiento.nombreProducto)}</strong>
            <p>Piezas desplazadas: <strong>${Number(movimiento.cantidad).toLocaleString("es-MX")}</strong></p>
            <p>Fecha: ${escaparHTML(formatearFecha(movimiento.fecha))}</p>
        </article>
    `).join("");
}

function obtenerMovimientosPeriodo(inicio, fin) {
    return movimientos.filter((movimiento) =>
        movimiento.fecha >= inicio && movimiento.fecha <= fin
    );
}

function calcularPorcentaje(piezas, meta) {
    if (!meta || meta <= 0) {
        return null;
    }

    return (piezas / meta) * 100;
}

function textoPorcentaje(porcentaje) {
    if (porcentaje === null) {
        return "Sin meta";
    }

    return `${porcentaje.toLocaleString("es-MX", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    })}%`;
}

function crearTarjeta(titulo, valor, detalle) {
    return `
        <article class="tarjeta-resumen">
            <p class="etiqueta">${escaparHTML(titulo)}</p>
            <p class="valor">${escaparHTML(valor)}</p>
            <p class="detalle">${escaparHTML(detalle)}</p>
        </article>
    `;
}

function crearBarra(porcentaje, general = false) {
    if (porcentaje === null) {
        return '<p class="nota">Configura una meta para calcular el cumplimiento.</p>';
    }

    const ancho = Math.max(0, Math.min(100, porcentaje));
    let clase = general ? "general" : "incompleto";

    if (porcentaje >= 100) {
        clase = "completo";
    }

    return `
        <div class="progreso" role="progressbar"
            aria-valuemin="0" aria-valuemax="100"
            aria-valuenow="${Math.min(100, porcentaje)}"
            aria-label="Cumplimiento ${escaparHTML(textoPorcentaje(porcentaje))}">
            <div class="progreso-barra ${clase}" style="width:${ancho}%"></div>
        </div>
    `;
}

function mostrarMetaGeneral() {
    elemento("metaGeneral").value = metaGeneral > 0 ? metaGeneral : "";
}

function mostrarReporte() {
    const contenedor = elemento("resultadoReporte");
    const inicio = elemento("fechaInicio").value;
    const fin = elemento("fechaFin").value;

    if (!inicio || !fin) {
        contenedor.innerHTML = '<p class="nota">Selecciona una fecha inicial y una fecha final para consultar el reporte.</p>';
        return;
    }

    if (inicio > fin) {
        contenedor.innerHTML = '<p class="mensaje error">La fecha inicial no puede ser posterior a la fecha final.</p>';
        return;
    }

    const movimientosPeriodo = obtenerMovimientosPeriodo(inicio, fin);

    const totalPiezas = movimientosPeriodo.reduce((total, movimiento) =>
        total + Number(movimiento.cantidad), 0
    );

    const porcentajeGeneral = calcularPorcentaje(totalPiezas, metaGeneral);
    const gananciaTotal = movimientosPeriodo.reduce((total, m) => total + Number(m.cantidad) * Number(m.precioVenta ?? (productos.find(p => p.id === m.productoId)?.precio || 0)) * 0.10, 0);
    const pendientesGenerales = metaGeneral > 0
        ? Math.max(0, metaGeneral - totalPiezas)
        : null;

    let html = `
        <h3>Resumen general</h3>
        <p class="nota">Periodo: ${escaparHTML(formatearFecha(inicio))} al ${escaparHTML(formatearFecha(fin))}</p>

        <div class="resumen-grid">
            ${crearTarjeta("Meta general", metaGeneral > 0 ? metaGeneral.toLocaleString("es-MX") : "No definida", "Piezas objetivo")}
            ${crearTarjeta("Piezas desplazadas", totalPiezas.toLocaleString("es-MX"), "Todos los productos del periodo")}
            ${crearTarjeta("Cumplimiento general", textoPorcentaje(porcentajeGeneral), "Respecto a la meta general")}
            ${crearTarjeta("Piezas pendientes", pendientesGenerales === null ? "—" : pendientesGenerales.toLocaleString("es-MX"), "Para alcanzar la meta")}
            ${crearTarjeta("Ganancia generada (10%)", formatearMoneda(gananciaTotal), "Comisión por piezas desplazadas")}
        </div>

        ${crearBarra(porcentajeGeneral, true)}

        <h3>Cumplimiento individual por producto</h3>
        <p class="nota">Las piezas de cada producto se calculan únicamente dentro del periodo seleccionado. Los productos eliminados del catálogo pueden seguir apareciendo si tienen movimientos históricos en ese periodo.</p>
    `;

    const productosReporte = new Map();

    productos.forEach((producto) => {
        productosReporte.set(producto.id, {
            id: producto.id,
            nombre: producto.nombre,
            meta: Number(producto.meta) || 0,
            precio: Number(producto.precio) || 0,
            piezas: 0,
            ganancia: 0
        });
    });

    movimientosPeriodo.forEach((movimiento) => {
        const id = movimiento.productoId;

        if (!productosReporte.has(id)) {
            productosReporte.set(id, {
                id,
                nombre: movimiento.nombreProducto || "Producto eliminado",
                meta: 0,
                precio: 0,
                piezas: 0,
                ganancia: 0
            });
        }

        productosReporte.get(id).piezas += Number(movimiento.cantidad);
        const precioMovimiento = Number(movimiento.precioVenta ?? productosReporte.get(id).precio ?? 0);
        productosReporte.get(id).ganancia += Number(movimiento.cantidad) * precioMovimiento * 0.10;
    });

    const filas = [...productosReporte.values()]
        .filter((producto) => producto.piezas > 0 || productos.some((p) => p.id === producto.id))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

    if (filas.length === 0) {
        html += '<div class="vacio">No hay productos ni movimientos para mostrar en este periodo.</div>';
    } else {
        html += `
            <div class="tabla-contenedor">
                <table class="tabla-reporte">
                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Meta</th>
                            <th>Precio venta</th>
                            <th>Desplazadas</th>
                            <th>Ganancia 10%</th>
                            <th>Pendientes</th>
                            <th>Cumplimiento</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        filas.forEach((producto) => {
            const porcentaje = calcularPorcentaje(producto.piezas, producto.meta);
            const pendientes = producto.meta > 0
                ? Math.max(0, producto.meta - producto.piezas)
                : null;

            html += `
                <tr>
                    <td>${escaparHTML(producto.nombre)}</td>
                    <td>${producto.meta > 0 ? producto.meta.toLocaleString("es-MX") : "Sin meta"}</td>
                    <td>${formatearMoneda(producto.precio)}</td>
                    <td>${producto.piezas.toLocaleString("es-MX")}</td>
                    <td><strong>${formatearMoneda(producto.ganancia)}</strong></td>
                    <td>${pendientes === null ? "—" : pendientes.toLocaleString("es-MX")}</td>
                    <td class="cumplimiento-celda">
                        <strong class="porcentaje">${escaparHTML(textoPorcentaje(porcentaje))}</strong>
                        ${crearBarra(porcentaje)}
                    </td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        `;
    }

    contenedor.innerHTML = html;
}

function mostrarMensaje(id, mensaje, tipo) {
    const destino = elemento(id);
    destino.textContent = mensaje;
    destino.className = `mensaje ${tipo || ""}`;
}

async function altaProducto(evento) {
    evento.preventDefault();

    const nombre = elemento("nombreProducto").value.trim();
    const meta = Number(elemento("metaProducto").value);
    const precio = Number(elemento("precioProducto").value);

    if (!nombre) {
        await mostrarAlerta("Escribe el nombre del producto.", "warning");
        return;
    }

    if (!numeroValido(meta)) {
        await mostrarAlerta("La meta individual debe ser un número entero mayor que cero.", "warning");
        return;
    }
    if (!Number.isFinite(precio) || precio < 0) {
        await mostrarAlerta("El precio de venta debe ser un número igual o mayor que cero.", "warning");
        return;
    }

    if (productos.some((producto) =>
        producto.nombre.trim().toLocaleLowerCase() === nombre.toLocaleLowerCase()
    )) {
        await mostrarAlerta("Ya existe un producto con ese nombre.", "warning");
        return;
    }

    productos.push({
        id: crypto.randomUUID(),
        nombre,
        meta,
        precio
    });

    try {
        guardarDatos();
    } catch (error) {
        productos.pop();
        await mostrarAlerta("No se pudo guardar el producto. Revisa el espacio disponible del navegador.", "error");
        return;
    }

    elemento("formProducto").reset();
    mostrarProductos();
    actualizarSelector();
    mostrarReporte();
}

async function cambiarMetaProducto(id) {
    const producto = productos.find((p) => p.id === id);
    if (!producto) return;
    const respuesta = await solicitarDatosProducto(producto);
    if (!respuesta) return;
    const anterior = { nombre: producto.nombre, meta: producto.meta, precio: producto.precio };
    producto.nombre = respuesta.nombre;
    producto.meta = respuesta.meta;
    producto.precio = respuesta.precio;
    try { guardarDatos(); }
    catch (error) {
        Object.assign(producto, anterior);
        await mostrarAlerta("No se pudieron guardar los cambios del producto.", "error");
        return;
    }
    mostrarProductos();
    mostrarReporte();
}

async function registrarMovimiento(evento) {
    evento.preventDefault();

    const productoId = elemento("productoMovimiento").value;
    const cantidad = Number(elemento("cantidadMovimiento").value);
    const producto = productos.find((p) => p.id === productoId);

    if (!producto) {
        await mostrarAlerta("Selecciona un producto registrado.", "warning");
        return;
    }

    if (!numeroValido(cantidad)) {
        await mostrarAlerta("La cantidad debe ser un número entero mayor que cero.", "warning");
        return;
    }

    const movimiento = {
        id: crypto.randomUUID(),
        productoId: producto.id,
        nombreProducto: producto.nombre,
        cantidad,
        precioVenta: Number(producto.precio) || 0,
        fecha: fechaLocal()
    };

    movimientos.push(movimiento);

    try {
        guardarDatos();
    } catch (error) {
        movimientos.pop();
        await mostrarAlerta("No se pudo guardar el movimiento. Revisa el espacio disponible del navegador.", "error");
        return;
    }

    elemento("formMovimiento").reset();
    mostrarMovimientos();
    actualizarSelector();
    mostrarReporte();
}

async function eliminarProducto(id) {
    const producto = productos.find((p) => p.id === id);
    if (!producto) return;

    const confirmar = await mostrarConfirmacion(`¿Deseas eliminar "${producto.nombre}" del catálogo? Sus movimientos históricos se conservarán.`);

    if (!confirmar) return;

    const copia = [...productos];
    productos = productos.filter((p) => p.id !== id);

    try {
        guardarDatos();
    } catch (error) {
        productos = copia;
        await mostrarAlerta("No se pudo eliminar el producto.", "error");
        return;
    }

    mostrarProductos();
    actualizarSelector();
    mostrarReporte();
}

async function eliminarTodosProductos() {
    if (productos.length === 0) {
        await mostrarAlerta("No hay productos registrados.", "info");
        return;
    }

    const confirmar = await mostrarConfirmacion("¿Eliminar todos los productos del catálogo? Los movimientos históricos se conservarán.");

    if (!confirmar) return;

    const copia = [...productos];
    productos = [];

    try {
        guardarDatos();
    } catch (error) {
        productos = copia;
        await mostrarAlerta("No se pudieron eliminar los productos.", "error");
        return;
    }

    mostrarProductos();
    actualizarSelector();
    mostrarReporte();
}

function guardarMetaGeneral(evento) {
    evento.preventDefault();

    const nuevaMeta = Number(elemento("metaGeneral").value);

    if (!numeroValido(nuevaMeta)) {
        mostrarMensaje("estadoMetaGeneral", "La meta general debe ser un número entero mayor que cero.", "error");
        return;
    }

    const anterior = metaGeneral;
    metaGeneral = nuevaMeta;

    try {
        guardarDatos();
    } catch (error) {
        metaGeneral = anterior;
        mostrarMensaje("estadoMetaGeneral", "No se pudo guardar la meta general.", "error");
        return;
    }

    mostrarMensaje("estadoMetaGeneral", "Meta general guardada correctamente.", "exito");
    mostrarReporte();
}

function descargarRespaldo() {
    const respaldo = {
        aplicacion: "Control de Desplazamiento",
        version: 3,
        fechaRespaldo: new Date().toISOString(),
        metaGeneral,
        productos,
        movimientos
    };

    const contenido = JSON.stringify(respaldo, null, 2);
    const archivo = new Blob([contenido], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `respaldo_desplazamiento_${fechaLocal()}.json`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    mostrarMensaje("estadoRespaldo", "Respaldo descargado. Guárdalo en un lugar seguro.", "exito");
}

function validarRespaldo(datos) {
    if (!datos || typeof datos !== "object" ||
        !Array.isArray(datos.productos) ||
        !Array.isArray(datos.movimientos)) {
        throw new Error("El archivo no tiene la estructura de un respaldo válido.");
    }

    const idsProductos = new Set();

    const productosValidos = datos.productos.map((producto) => {
        if (!producto || typeof producto.id !== "string" ||
            typeof producto.nombre !== "string" ||
            !producto.nombre.trim()) {
            throw new Error("Se encontró un producto con información inválida.");
        }

        if (idsProductos.has(producto.id)) {
            throw new Error("El respaldo contiene identificadores de producto duplicados.");
        }
        idsProductos.add(producto.id);

        const meta = producto.meta === undefined ? 0 : Number(producto.meta);

        if (!Number.isSafeInteger(meta) || meta < 0) {
            throw new Error(`La meta del producto "${producto.nombre}" no es válida.`);
        }

        const precio = producto.precio === undefined ? 0 : Number(producto.precio);
        if (!Number.isFinite(precio) || precio < 0) {
            throw new Error(`El precio del producto "${producto.nombre}" no es válido.`);
        }
        return {
            id: producto.id,
            nombre: producto.nombre.trim(),
            meta,
            precio
        };
    });

    const idsMovimientos = new Set();

    const movimientosValidos = datos.movimientos.map((movimiento) => {
        if (!movimiento || typeof movimiento.id !== "string" ||
            typeof movimiento.productoId !== "string" ||
            typeof movimiento.nombreProducto !== "string" ||
            !Number.isSafeInteger(Number(movimiento.cantidad)) ||
            Number(movimiento.cantidad) <= 0 ||
            !/^\d{4}-\d{2}-\d{2}$/.test(String(movimiento.fecha))) {
            throw new Error("Se encontró un movimiento con información inválida.");
        }

        if (idsMovimientos.has(movimiento.id)) {
            throw new Error("El respaldo contiene identificadores de movimiento duplicados.");
        }
        if (movimiento.precioVenta !== undefined && movimiento.precioVenta !== null &&
            (!Number.isFinite(Number(movimiento.precioVenta)) || Number(movimiento.precioVenta) < 0)) {
            throw new Error("Se encontró un movimiento con precio de venta inválido.");
        }

        idsMovimientos.add(movimiento.id);

        return {
            id: movimiento.id,
            productoId: movimiento.productoId,
            nombreProducto: movimiento.nombreProducto,
            cantidad: Number(movimiento.cantidad),
            precioVenta: movimiento.precioVenta === undefined ? null : Number(movimiento.precioVenta),
            fecha: movimiento.fecha
        };
    });

    const meta = datos.metaGeneral === undefined ? 0 : Number(datos.metaGeneral);

    if (!Number.isSafeInteger(meta) || meta < 0) {
        throw new Error("La meta general del respaldo no es válida.");
    }

    return {
        productos: productosValidos,
        movimientos: movimientosValidos,
        metaGeneral: meta
    };
}

async function restaurarRespaldo() {
    const archivoInput = elemento("archivoRespaldo");
    const archivo = archivoInput.files[0];

    if (!archivo) {
        mostrarMensaje("estadoRespaldo", "Primero selecciona un archivo JSON.", "error");
        return;
    }

    if (archivo.size > 20 * 1024 * 1024) {
        mostrarMensaje("estadoRespaldo", "El archivo supera el límite de 20 MB.", "error");
        return;
    }

    try {
        const texto = await archivo.text();
        const datos = JSON.parse(texto);
        const validados = validarRespaldo(datos);

        const confirmar = await mostrarConfirmacion("Restaurar este respaldo reemplazará los productos, movimientos y metas actuales.");

        if (!confirmar) return;

        const copiaAnterior = {
            productos,
            movimientos,
            metaGeneral
        };

        productos = validados.productos;
        movimientos = validados.movimientos;
        metaGeneral = validados.metaGeneral;

        try {
            guardarDatos();
        } catch (error) {
            productos = copiaAnterior.productos;
            movimientos = copiaAnterior.movimientos;
            metaGeneral = copiaAnterior.metaGeneral;

            try {
                guardarDatos();
            } catch (errorRestauracion) {
                console.error("No fue posible recuperar todos los datos anteriores:", errorRestauracion);
            }

            throw new Error("No se pudo guardar el respaldo en el navegador. Los datos anteriores se han recuperado cuando fue posible.");
        }

        mostrarProductos();
        actualizarSelector();
        mostrarMovimientos();
        mostrarMetaGeneral();
        mostrarReporte();

        mostrarMensaje("estadoMetaGeneral", "Meta general cargada desde el respaldo.", "exito");
        mostrarMensaje("estadoRespaldo", "Respaldo restaurado correctamente.", "exito");
        archivoInput.value = "";
    } catch (error) {
        mostrarMensaje("estadoRespaldo", `No se pudo restaurar el respaldo: ${error.message}`, "error");
    }
}



async function reiniciarAplicacion() {
    const confirmar = await mostrarConfirmacion("Se eliminarán todos los productos, precios, metas, movimientos e historial guardados por esta aplicación en este navegador. Esta acción no se puede deshacer. ¿Deseas continuar?", "Reinicio completo");
    if (!confirmar) return;
    try {
        localStorage.removeItem(CLAVE_PRODUCTOS);
        localStorage.removeItem(CLAVE_MOVIMIENTOS);
        localStorage.removeItem(CLAVE_META_GENERAL);
        productos = [];
        movimientos = [];
        metaGeneral = 0;
        mostrarProductos();
        actualizarSelector();
        mostrarMovimientos();
        mostrarMetaGeneral();
        mostrarReporte();
        await mostrarAlerta("La aplicación se reinició. Todos los datos locales fueron eliminados.", "success");
    } catch (error) {
        await mostrarAlerta("No fue posible borrar los datos del navegador.", "error");
    }
}

function establecerFechasIniciales() {
    const hoy = fechaLocal();
    elemento("fechaInicio").value = hoy;
    elemento("fechaFin").value = hoy;
}



function abrirVentana({ titulo = "Aviso", mensaje = "", tipo = "info", confirmar = false, entrada = false, valor = "", tipoEntrada = "text" }) {
    return new Promise((resolve) => {
        const modal = elemento("modalApp");
        const tituloEl = elemento("modalTitulo");
        const mensajeEl = elemento("modalMensaje");
        const input = elemento("modalEntrada");
        const aceptar = elemento("modalAceptar");
        const cancelar = elemento("modalCancelar");
        const icono = elemento("modalIcono");

        // Si falta alguna pieza del modal, evitar que el botón quede bloqueado.
        if (!modal || !tituloEl || !mensajeEl || !input || !aceptar || !cancelar || !icono) {
            if (confirmar) resolve(window.confirm(mensaje));
            else if (entrada) resolve(window.prompt(mensaje, valor));
            else { window.alert(mensaje); resolve(true); }
            return;
        }

        tituloEl.textContent = titulo;
        mensajeEl.textContent = mensaje;
        icono.textContent = tipo === "error" ? "!" : tipo === "warning" ? "⚠" : tipo === "success" ? "✓" : "i";
        icono.className = "modal-icono " + tipo;
        input.hidden = !entrada;
        input.type = tipoEntrada;
        input.value = valor;
        aceptar.textContent = entrada ? "Guardar cambios" : confirmar ? "Sí, continuar" : "Entendido";
        cancelar.hidden = !confirmar && !entrada;
        modal.classList.add("visible");
        modal.setAttribute("aria-hidden", "false");

        const cerrar = (resultado) => {
            modal.classList.remove("visible");
            modal.setAttribute("aria-hidden", "true");
            aceptar.removeEventListener("click", alAceptar);
            cancelar.removeEventListener("click", alCancelar);
            modal.removeEventListener("click", alFondo);
            document.removeEventListener("keydown", alTecla);
            input.type = "text";
            resolve(resultado);
        };
        const alAceptar = () => cerrar(entrada ? input.value.trim() : true);
        const alCancelar = () => cerrar(false);
        const alFondo = (e) => { if (e.target === modal) cerrar(false); };
        const alTecla = (e) => {
            if (e.key === "Escape") cerrar(false);
            if (entrada && e.key === "Enter") { e.preventDefault(); alAceptar(); }
        };
        aceptar.addEventListener("click", alAceptar);
        cancelar.addEventListener("click", alCancelar);
        modal.addEventListener("click", alFondo);
        document.addEventListener("keydown", alTecla);
        if (entrada) { input.focus(); input.select(); } else aceptar.focus();
    });
}

function mostrarAlerta(mensaje, tipo = "info") {
    return abrirVentana({ titulo: tipo === "error" ? "Ocurrió un problema" : tipo === "success" ? "¡Listo!" : tipo === "warning" ? "Revisa la información" : "Aviso", mensaje, tipo });
}
function mostrarConfirmacion(mensaje, titulo = "Confirmar acción") {
    return abrirVentana({ titulo, mensaje, tipo: "warning", confirmar: true });
}
async function solicitarDatosProducto(producto) {
    const nombre = await abrirVentana({ titulo: "Editar producto · Nombre", mensaje: "Modifica el nombre del producto.", tipo: "info", entrada: true, valor: producto.nombre });
    if (nombre === false || nombre === null) return null;
    if (!nombre.trim()) {
        await mostrarAlerta("El nombre del producto no puede quedar vacío.", "warning");
        return null;
    }
    const duplicado = productos.some((p) => p.id !== producto.id && p.nombre.trim().toLocaleLowerCase() === nombre.trim().toLocaleLowerCase());
    if (duplicado) {
        await mostrarAlerta("Ya existe otro producto con ese nombre.", "warning");
        return null;
    }
    const meta = await abrirVentana({ titulo: "Editar producto · Meta", mensaje: "Escribe la nueva meta individual en piezas.", tipo: "info", entrada: true, tipoEntrada: "number", valor: String(producto.meta || "") });
    if (meta === false || meta === null) return null;
    const precio = await abrirVentana({ titulo: "Editar producto · Precio", mensaje: "Escribe el precio de venta en pesos mexicanos.", tipo: "info", entrada: true, tipoEntrada: "number", valor: String(producto.precio || 0) });
    if (precio === false || precio === null) return null;
    const nMeta = Number(meta), nPrecio = Number(precio);
    if (!Number.isSafeInteger(nMeta) || nMeta <= 0 || !Number.isFinite(nPrecio) || nPrecio < 0) {
        await mostrarAlerta("La meta debe ser un entero mayor que cero y el precio no puede ser negativo.", "warning");
        return null;
    }
    return { nombre: nombre.trim(), meta: nMeta, precio: nPrecio };
}

function iniciarAplicacion() {
    leerDatos();

    document.querySelectorAll(".boton-menu").forEach((boton) => {
        boton.addEventListener("click", () => cambiarSeccion(boton.dataset.seccion));
    });

    elemento("formProducto").addEventListener("submit", altaProducto);
    elemento("formMovimiento").addEventListener("submit", registrarMovimiento);
    elemento("formMetaGeneral").addEventListener("submit", guardarMetaGeneral);
    elemento("formReporte").addEventListener("submit", (evento) => {
        evento.preventDefault();
        mostrarReporte();
    });

    elemento("listaProductos").addEventListener("click", (evento) => {
        const botonEliminar = evento.target.closest("[data-eliminar-producto]");
        const botonMeta = evento.target.closest("[data-editar-producto]");

        if (botonEliminar) {
            eliminarProducto(botonEliminar.dataset.eliminarProducto);
        } else if (botonMeta) {
            cambiarMetaProducto(botonMeta.dataset.editarProducto);
        }
    });

    elemento("eliminarTodosProductos").addEventListener("click", eliminarTodosProductos);
    elemento("descargarRespaldo").addEventListener("click", descargarRespaldo);
    elemento("restaurarRespaldo").addEventListener("click", restaurarRespaldo);
    elemento("reiniciarAplicacion").addEventListener("click", reiniciarAplicacion);

    mostrarProductos();
    actualizarSelector();
    mostrarMovimientos();
    mostrarMetaGeneral();
    establecerFechasIniciales();
    mostrarReporte();
}

document.addEventListener("DOMContentLoaded", iniciarAplicacion);

const API_URL =
    new URLSearchParams(window.location.search).get("api") ||
    "https://proyecto-fullstack-sara-tatiana-4.onrender.com";
const ALLIED_API_URL =
    "https://proyecto-web-panaderia.onrender.com/pedidos";
const ADMIN_PASSWORD = "admin2026";

// ==========================================
// 1. REFERENCIAS A LOS ELEMENTOS DEL HTML
// ==========================================

// Formulario
const form = document.getElementById("form-plato");
const inputNombre = document.getElementById("nombre_plato");
const inputCategoria = document.getElementById("categoria");
const inputPrecio = document.getElementById("precio");
const inputDisponible = document.getElementById("disponible_hoy");
const inputImagen = document.getElementById("imagen_url");
const btnGuardar = document.getElementById("btn-guardar");
const btnCancelar = document.getElementById("btn-cancelar");
const tituloForm = document.getElementById("titulo-form");
const mensaje = document.getElementById("mensaje");
const lista = document.getElementById("lista-platos");
const estadoLista = document.getElementById("estado-lista");
const filtroCategoria = document.getElementById("filtro-categoria");
const panelAdmin = document.getElementById("panel-admin");
const btnModoGestion = document.getElementById("btn-modo-gestion");
const btnCerrarGestion = document.getElementById("btn-cerrar-gestion");
const selectorPlato = document.getElementById("pedido-plato");
const inputMesa = document.getElementById("pedido-mesa");
const inputCantidad = document.getElementById("pedido-cantidad");
const totalPedido = document.getElementById("pedido-total");
const formPedido = document.getElementById("form-pedido");
const mensajePedido = document.getElementById("mensaje-pedido");

let platos = [];
let idEnEdicion = null;
let filtroEstado = "todos";
let modoGestion = false;

function mostrarMensaje(elemento, texto, tipo = "error") {
    if (!elemento) return;
    elemento.textContent = texto;
    elemento.className = `mensaje ${tipo}`;
    elemento.hidden = false;
}

function formatoCOP(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(valor);
}

async function solicitar(url, options = {}) {
    const response = await fetch(url, options);
    if (!response.ok) {
        let detail = `La solicitud falló (HTTP ${response.status}).`;
        try {
            const body = await response.json();
            detail = body.detail || detail;
        } catch {
            // Conserva el mensaje HTTP cuando la respuesta no es JSON.
        }
        throw new Error(detail);
    }
    return response.status === 204 ? null : response.json();
}

function obtenerId(plato) {
    return plato.id || plato._id;
}

function mostrarImagenNoDisponible(imagen) {
    const placeholder = document.createElement("div");
    placeholder.className = "plato-imagen-fallback";
    placeholder.textContent = "Imagen no disponible";
    imagen.replaceWith(placeholder);
}

function renderizar() {
    if (!lista) return;
    lista.replaceChildren();

    const visibles = platos.filter(plato => {
        const estadoCoincide =
            filtroEstado === "todos" ||
            (filtroEstado === "disponibles" && plato.disponible_hoy) ||
            (filtroEstado === "agotados" && !plato.disponible_hoy);
        const categoria = filtroCategoria ? filtroCategoria.value : "";
        const categoriaCoincide = !categoria ||
            (Array.isArray(plato.categoria) && plato.categoria.includes(categoria));
        return estadoCoincide && categoriaCoincide;
    });

    if (estadoLista) {
        estadoLista.textContent = visibles.length
            ? ""
            : "No hay platos para mostrar con este filtro.";
        estadoLista.hidden = Boolean(visibles.length);
    }

    visibles.forEach(plato => {
        const item = document.createElement("li");
        item.className = "plato-item";

        const imagen = document.createElement("img");
        imagen.className = "plato-imagen";
        imagen.alt = plato.nombre_plato || "Imagen del plato";
        imagen.loading = "lazy";
        if (plato.imagen_url) {
            imagen.src = plato.imagen_url;
            imagen.addEventListener("error", () => {
                mostrarImagenNoDisponible(imagen);
            }, { once: true });
        } else {
            mostrarImagenNoDisponible(imagen);
        }

        const info = document.createElement("div");
        info.className = "plato-info";
        const nombre = document.createElement("h3");
        nombre.textContent = plato.nombre_plato;
        const categoria = document.createElement("p");
        categoria.textContent = `Categoría: ${(plato.categoria || []).join(", ")}`;
        const precio = document.createElement("p");
        precio.textContent = `Precio: ${formatoCOP(plato.precio)}`;
        const estado = document.createElement("span");
        estado.className = plato.disponible_hoy
            ? "badge disponible"
            : "badge no-disponible";
        estado.textContent = plato.disponible_hoy ? "Disponible" : "No disponible";
        info.append(nombre, categoria, precio, estado);
        item.append(imagen, info);

        if (modoGestion) {
            const acciones = document.createElement("div");
            acciones.className = "plato-acciones";

            const editar = document.createElement("button");
            editar.type = "button";
            editar.textContent = "Editar";
            editar.addEventListener("click", () => iniciarEdicion(plato));

            const cambiarEstado = document.createElement("button");
            cambiarEstado.type = "button";
            cambiarEstado.textContent = plato.disponible_hoy
                ? "Marcar no disponible"
                : "Marcar disponible";
            cambiarEstado.addEventListener("click", () => cambiarDisponibilidad(plato));

            const eliminar = document.createElement("button");
            eliminar.type = "button";
            eliminar.textContent = "Eliminar";
            eliminar.addEventListener("click", () => eliminarPlato(plato));

            acciones.append(cambiarEstado, editar, eliminar);
            item.append(acciones);
        }
        lista.append(item);
    });
}

async function cargarPlatos() {
    if (!lista) return;
    if (estadoLista) {
        estadoLista.textContent = "Cargando menú...";
        estadoLista.hidden = false;
    }
    try {
        platos = await solicitar(`${API_URL}/Menu_completo`);
        renderizar();
        cargarOpcionesPlatos();
    } catch (error) {
        console.error("Error al cargar platos:", error);
        if (estadoLista) {
            estadoLista.textContent = `No fue posible cargar el menú: ${error.message}`;
            estadoLista.hidden = false;
        }
    }
}

function cargarOpcionesPlatos() {
    if (!selectorPlato) return;
    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Selecciona un plato";
    selectorPlato.replaceChildren(opcionInicial);

    platos.forEach(plato => {
        const opcion = document.createElement("option");
        opcion.value = obtenerId(plato);
        opcion.dataset.precio = String(plato.precio);
        opcion.textContent = `${plato.nombre_plato} — ${formatoCOP(plato.precio)}`;
        selectorPlato.append(opcion);
    });
    actualizarTotalPedido();
}

function actualizarTotalPedido() {
    if (!selectorPlato || !inputCantidad || !totalPedido) return;
    const seleccion = selectorPlato.selectedOptions[0];
    const precio = Number(seleccion && seleccion.dataset.precio) || 0;
    const cantidad = Number(inputCantidad.value) || 0;
    totalPedido.textContent = formatoCOP(precio * cantidad);
}

function reiniciarFormulario() {
    if (!form) return;
    form.reset();
    idEnEdicion = null;
    if (inputImagen) inputImagen.dispatchEvent(new Event("input"));
    if (tituloForm) tituloForm.textContent = "Registrar un plato";
    if (btnGuardar) btnGuardar.textContent = "Guardar plato";
    if (btnCancelar) btnCancelar.hidden = true;
    if (mensaje) mensaje.hidden = true;
}

function iniciarEdicion(plato) {
    if (!form) return;
    idEnEdicion = obtenerId(plato);
    inputNombre.value = plato.nombre_plato || "";
    inputCategoria.value = plato.categoria && plato.categoria[0] || "";
    inputPrecio.value = plato.precio;
    inputDisponible.checked = Boolean(plato.disponible_hoy);
    inputImagen.value = plato.imagen_url || "";
    inputImagen.dispatchEvent(new Event("input"));
    if (tituloForm) tituloForm.textContent = "Editar plato";
    if (btnGuardar) btnGuardar.textContent = "Actualizar plato";
    if (btnCancelar) btnCancelar.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
}

if (form) {
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const datos = {
            nombre_plato: inputNombre.value.trim(),
            categoria: [inputCategoria.value],
            precio: Number(inputPrecio.value),
            disponible_hoy: inputDisponible.checked,
            imagen_url: inputImagen.value.trim()
        };
        const esEdicion = idEnEdicion !== null;
        const url = esEdicion
            ? `${API_URL}/Menu_completo/${encodeURIComponent(idEnEdicion)}`
            : `${API_URL}/Nuevo_plato`;

        try {
            btnGuardar.disabled = true;
            await solicitar(url, {
                method: esEdicion ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(datos)
            });
            reiniciarFormulario();
            mostrarMensaje(mensaje, esEdicion
                ? "Plato actualizado correctamente."
                : "Plato registrado correctamente.", "ok");
            await cargarPlatos();
            if (panelAdmin) await cargarEstadisticas();
        } catch (error) {
            console.error("Error al guardar plato:", error);
            mostrarMensaje(mensaje, error.message);
        } finally {
            btnGuardar.disabled = false;
        }
    });
}

if (btnCancelar) {
    btnCancelar.addEventListener("click", reiniciarFormulario);
}

async function cambiarDisponibilidad(plato) {
    try {
        await solicitar(`${API_URL}/Menu_completo/${encodeURIComponent(obtenerId(plato))}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ disponible_hoy: !plato.disponible_hoy })
        });
        await cargarPlatos();
        await cargarEstadisticas();
    } catch (error) {
        console.error("Error al cambiar disponibilidad:", error);
        alert(error.message);
    }
}

async function eliminarPlato(plato) {
    if (!window.confirm(`¿Eliminar ${plato.nombre_plato}?`)) return;
    try {
        await solicitar(`${API_URL}/Menu_completo/${encodeURIComponent(obtenerId(plato))}`, {
            method: "DELETE"
        });
        await cargarPlatos();
        await cargarEstadisticas();
    } catch (error) {
        console.error("Error al eliminar plato:", error);
        alert(error.message);
    }
}

async function cargarEstadisticas() {
    const estado = document.getElementById("estado-estadisticas");
    try {
        const datos = await solicitar(`${API_URL}/estadisticas`);
        const campos = {
            "stat-total": datos.total_catalogo,
            "stat-disponibles": datos.activos_disponibles,
            "stat-agotados": datos.inactivos_agotados,
            "stat-pedidos": datos.total_operaciones
        };
        Object.entries(campos).forEach(([id, valor]) => {
            const elemento = document.getElementById(id);
            if (elemento) elemento.textContent = String(valor);
        });
        if (estado) estado.textContent = "";
    } catch (error) {
        console.error("Error al cargar estadísticas:", error);
        if (estado) estado.textContent = `No se pudieron cargar las estadísticas: ${error.message}`;
    }
}

async function cargarPedidos() {
    const listado = document.getElementById("lista-pedidos");
    const estado = document.getElementById("estado-pedidos");
    if (!listado) return;
    try {
        const pedidos = await solicitar(`${API_URL}/pedidos_mesa`);
        listado.replaceChildren();
        pedidos.forEach(pedido => {
            const plato = platos.find(item => obtenerId(item) === pedido.plato_id);
            const fila = document.createElement("li");
            fila.textContent =
                `Mesa ${pedido.numero_mesa}: ${pedido.cantidad} × ${plato ? plato.nombre_plato : "Plato"} — ${formatoCOP(pedido.total)}`;
            listado.append(fila);
        });
        if (estado) estado.textContent = pedidos.length ? "" : "Aún no hay pedidos.";
    } catch (error) {
        console.error("Error al cargar pedidos:", error);
        if (estado) estado.textContent = `No se pudieron cargar los pedidos: ${error.message}`;
    }
}

if (formPedido) {
    formPedido.addEventListener("submit", async event => {
        event.preventDefault();
        const platoId = selectorPlato.value;
        const plato = platos.find(item => obtenerId(item) === platoId);
        if (!plato) {
            mostrarMensaje(mensajePedido, "Selecciona un plato del menú.");
            return;
        }
        const pedido = {
            plato_id: platoId,
            numero_mesa: Number(inputMesa.value),
            cantidad: Number(inputCantidad.value)
        };
        try {
            await solicitar(`${API_URL}/pedidos_mesa`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(pedido)
            });
            formPedido.reset();
            inputCantidad.value = "1";
            actualizarTotalPedido();
            mostrarMensaje(mensajePedido, "Pedido registrado correctamente.", "ok");
            await cargarPedidos();
            await cargarEstadisticas();
        } catch (error) {
            console.error("Error al registrar pedido:", error);
            mostrarMensaje(mensajePedido, error.message);
        }
    });
}

if (selectorPlato) selectorPlato.addEventListener("change", actualizarTotalPedido);
if (inputCantidad) inputCantidad.addEventListener("input", actualizarTotalPedido);
if (filtroCategoria) filtroCategoria.addEventListener("change", renderizar);

async function cargarServiciosAliados() {
    const listadoModerno = document.getElementById("contenedor-aliados");
    const estadoModerno = document.getElementById("estado-aliados");
    const listado = listadoModerno || document.getElementById("lista-aliados");
    const estado = estadoModerno || document.getElementById("estado-aliado");
    if (!estado || !listado) return;

    estado.textContent = "Consultando los productos del aliado...";
    try {
        const response = await solicitar(ALLIED_API_URL);
        const servicios = Array.isArray(response)
            ? response
            : response && typeof response === "object"
                ? [response.pedidos, response.entregas_domicilio, response.data]
                    .find(Array.isArray) || []
                : [];
        listado.replaceChildren();
        const productos = listadoModerno ? servicios : servicios.slice(0, 3);

        productos.forEach(servicio => {
            const moderno = Boolean(listadoModerno);
            const item = document.createElement(moderno ? "article" : "li");
            item.className = moderno ? "card tarjeta-aliada" : "tarjeta-aliado";

            const imagenUrl = typeof servicio.imagen_url === "string"
                ? servicio.imagen_url.trim()
                : "";
            if (imagenUrl) {
                const imagen = document.createElement("img");
                imagen.className = moderno ? "card-img" : "aliado-imagen";
                imagen.src = new URL(imagenUrl, ALLIED_API_URL).href;
                imagen.alt = servicio.producto || "Producto de la panadería aliada";
                imagen.loading = "lazy";
                imagen.addEventListener("error", () => {
                    const placeholder = document.createElement("div");
                    placeholder.className = moderno
                        ? "card-img aliado-imagen-fallback"
                        : "aliado-imagen-fallback";
                    placeholder.textContent = "Imagen no disponible";
                    imagen.replaceWith(placeholder);
                }, { once: true });
                item.append(imagen);
            } else {
                const placeholder = document.createElement("div");
                placeholder.className = moderno
                    ? "card-img aliado-imagen-fallback"
                    : "aliado-imagen-fallback";
                placeholder.textContent = "Imagen no disponible";
                item.append(placeholder);
            }

            const detalles = document.createElement("div");
            detalles.className = moderno ? "card-body" : "tarjeta-aliado-info";
            const nombre = document.createElement("h3");
            nombre.textContent = servicio.producto || "Producto de panadería";
            detalles.append(nombre);

            if (moderno && servicio.cliente) {
                const cliente = document.createElement("p");
                cliente.textContent = `Cliente: ${servicio.cliente}`;
                detalles.append(cliente);
            }

            if (moderno && servicio.fecha_creacion) {
                const fecha = document.createElement("p");
                fecha.textContent = `Fecha: ${servicio.fecha_creacion}`;
                detalles.append(fecha);
            }

            if (servicio.precio !== undefined) {
                const precio = document.createElement("p");
                precio.className = moderno ? "precio" : "";
                const valor = Number(servicio.precio);
                precio.textContent = `Precio: ${
                    Number.isFinite(valor) ? formatoCOP(valor) : servicio.precio
                }`;
                detalles.append(precio);
            }
            if (servicio.entregado !== undefined) {
                const entregado = servicio.entregado === true ||
                    servicio.entregado === "true";
                const estadoPedido = document.createElement("p");
                estadoPedido.textContent = moderno
                    ? `Entregada: ${entregado ? "Sí" : "No"}`
                    : entregado ? "Entregado" : "Pendiente";
                detalles.append(estadoPedido);
            }
            item.append(detalles);
            listado.append(item);
        });

        estado.textContent = servicios.length
            ? `Productos recibidos: ${productos.length} mostrados.`
            : "La API aliada no devolvió registros.";
    } catch (error) {
        console.error("Error al consultar API aliada:", error);
        estado.textContent =
            `No fue posible cargar los productos del aliado: ${error.message}`;
    }
}

async function cargarPlatoParaEditar() {
    if (!form) return;
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    try {
        const plato = await solicitar(
            `${API_URL}/Menu_completo/${encodeURIComponent(id)}`
        );
        iniciarEdicion(plato);
    } catch (error) {
        mostrarMensaje(mensaje, error.message);
    }
}

if (btnModoGestion) {
    btnModoGestion.addEventListener("click", async () => {
        const clave = window.prompt("Ingresa la clave de acceso administrativo:");
        if (clave !== ADMIN_PASSWORD) {
            if (clave !== null) window.alert("Clave incorrecta.");
            return;
        }
        modoGestion = true;
        if (panelAdmin) panelAdmin.hidden = false;
        btnModoGestion.hidden = true;
        if (btnCerrarGestion) btnCerrarGestion.hidden = false;
        renderizar();
        await cargarPlatos();
        await cargarEstadisticas();
        await cargarPedidos();
        await cargarPlatoParaEditar();
    });
}

if (btnCerrarGestion) {
    btnCerrarGestion.addEventListener("click", () => {
        modoGestion = false;
        if (panelAdmin) panelAdmin.hidden = true;
        btnCerrarGestion.hidden = true;
        if (btnModoGestion) btnModoGestion.hidden = false;
        reiniciarFormulario();
        renderizar();
    });
}

document.querySelectorAll("[data-estado]").forEach(boton => {
    boton.addEventListener("click", () => {
        filtroEstado = boton.dataset.estado;
        document.querySelectorAll("[data-estado]").forEach(opcion => {
            const activo = opcion === boton;
            opcion.classList.toggle("filtro-activo", activo);
            opcion.setAttribute("aria-pressed", String(activo));
        });
        renderizar();
    });
});

const vistaPrevia = document.getElementById("vista-previa");
const vistaPreviaContenedor = document.getElementById("vista-previa-contenedor");
if (inputImagen && vistaPrevia && vistaPreviaContenedor) {
    inputImagen.addEventListener("input", () => {
        const url = inputImagen.value.trim();
        const errorVistaPrevia = document.getElementById("error-vista-previa");
        if (!url) {
            vistaPrevia.removeAttribute("src");
            vistaPreviaContenedor.hidden = true;
            if (errorVistaPrevia) errorVistaPrevia.hidden = true;
            return;
        }
        vistaPrevia.src = url;
        vistaPreviaContenedor.hidden = false;
        if (errorVistaPrevia) errorVistaPrevia.hidden = true;
    });
    vistaPrevia.addEventListener("error", () => {
        const errorVistaPrevia = document.getElementById("error-vista-previa");
        if (errorVistaPrevia) {
            errorVistaPrevia.textContent = "No se pudo cargar la imagen. Usa un enlace directo a un archivo de imagen.";
            errorVistaPrevia.hidden = false;
        }
    });
    vistaPrevia.addEventListener("load", () => {
        const errorVistaPrevia = document.getElementById("error-vista-previa");
        if (errorVistaPrevia) errorVistaPrevia.hidden = true;
    });
}

if (lista) cargarPlatos();
cargarServiciosAliados();

// ========================================================================= 
// CONSUMO DE API EXTERNA (INTEROPERABILIDAD ENTRE SERVICIOS) 
// ========================================================================= 
async function cargarServiciosAliadosIndex() {
    const contenedorAliados = document.getElementById("contenedor-aliados"); 
    const estadoAliados = document.getElementById("estado-aliados"); 
 
    if (!contenedorAliados || !estadoAliados) return; 
 
    estadoAliados.style.display = "block"; 
    estadoAliados.textContent = "Consultando catálogo en vivo del servidor aliado..."; 
    contenedorAliados.innerHTML = ""; 
 
    try { 
        // Petición HTTP GET al servidor externo en Render 
        const respuesta = await fetch(ALLIED_API_URL);
 
        // Validar que el servidor externo responda con código 200 OK 
        if (!respuesta.ok) { 
            throw new Error(`El servidor aliado respondió con estado HTTP ${respuesta.status}`); 
        } 
 
        const datosExternos = await respuesta.json(); 
 
        // Validar si el aliado aún no tiene registros cargados 
        if (!Array.isArray(datosExternos) || datosExternos.length === 0) { 
            estadoAliados.textContent = "El servicio aliado está en línea, pero aún no tiene registros publicados."; 
            return; 
        } 
 
        // Ocultar mensaje de carga si la respuesta fue exitosa 
        estadoAliados.style.display = "none"; 
 
        const muestraAliados = datosExternos; 
 
        muestraAliados.forEach((item) => { 
            // Llaves devueltas por el Swagger del servicio aliado
            const producto = item.producto || "Servicio Aliado";
            const cliente = item.cliente || "Cliente no informado";
            const valor = item.precio ?? "";
            const entregada = item.entregado;
            const fecha = item.fecha_creacion || "";
            const imagen = item.imagen_url?.trim() || "https://via.placeholder.com/300x180?text=Servicio+Aliado";
 
            const tarjeta = document.createElement("article"); 
            tarjeta.className = "card tarjeta-aliada"; 
            tarjeta.innerHTML = ` 
                <span class="etiqueta-origen">Aliado Externo</span> 
                <img src="${imagen}" alt="${producto}" class="card-img" 
                     onerror="this.src='https://via.placeholder.com/300x180?text=Sin+Imagen'"> 
                <div class="card-body"> 
                    <h3>${producto}</h3> 
                    <p><strong>Cliente:</strong> ${cliente}</p> 
                    ${fecha ? `<p><strong>Fecha:</strong> ${fecha}</p>` : ""} 
                    ${entregada !== undefined ? `<p><strong>Entregada:</strong> ${entregada ? "Sí" : "No"}</p>` : ""} 
                    ${valor ? `<p class="precio"><strong>Valor:</strong> $${valor}</p>` : ""} 
                </div> 
            `; 
            contenedorAliados.appendChild(tarjeta); 
        }); 
 
    } catch (error) { 
        // Aislamiento de fallos: Si el servidor externo falla, la app propia NO se rompe 
        console.error("Error de interoperabilidad con API aliada:", error); 
        estadoAliados.style.display = "block"; 
        estadoAliados.innerHTML = ` 
            No fue posible cargar los servicios aliados en este momento  
            (el servidor externo puede estar iniciando).  
            <br><small>Detalle técnico: ${error.message}</small> 
        `; 
    } 
} 

document.addEventListener("DOMContentLoaded", () => {
    const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
    if (btnRecargarAliados) {
        btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
    }
});


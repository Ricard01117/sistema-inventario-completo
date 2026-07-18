const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const API_URL = `${BASE_URL}/productos`;

async function procesarRespuesta(respuesta) {
  const tipoContenido = respuesta.headers.get("content-type");

  const datos = tipoContenido?.includes("application/json")
    ? await respuesta.json()
    : null;

  if (!respuesta.ok) {
    throw new Error(
      datos?.mensaje ||
        datos?.error ||
        `Error del servidor: ${respuesta.status}`
    );
  }

  return datos;
}

export async function obtenerProductos() {
  const respuesta = await fetch(API_URL);
  return procesarRespuesta(respuesta);
}

export async function obtenerProducto(id) {
  const respuesta = await fetch(`${API_URL}/${id}`);
  return procesarRespuesta(respuesta);
}

export async function crearProducto(producto) {
  const respuesta = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(producto),
  });

  return procesarRespuesta(respuesta);
}

export async function actualizarProducto(id, producto) {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(producto),
  });

  return procesarRespuesta(respuesta);
}

export async function eliminarProducto(id) {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });

  return procesarRespuesta(respuesta);
}
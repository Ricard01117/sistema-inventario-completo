import { useEffect, useMemo, useState } from "react";
import {
  actualizarProducto,
  crearProducto,
  eliminarProducto,
  obtenerProductos,
} from "./services/productosApi";
import "./App.css";

const formularioInicial = {
  codigo: "",
  nombre: "",
  categoria: "",
  proveedor: "",
  stock: "",
  stock_minimo: "",
  precio: "",
};

function App() {
  const [productos, setProductos] = useState([]);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [productoEditando, setProductoEditando] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  async function cargarProductos() {
    try {
      setCargando(true);
      setError("");

      const datos = await obtenerProductos();
      setProductos(datos);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarProductos();
  }, []);

  const resumen = useMemo(() => {
    const unidades = productos.reduce(
      (total, producto) => total + Number(producto.stock),
      0
    );

    const bajoStock = productos.filter(
      (producto) =>
        Number(producto.stock) <= Number(producto.stock_minimo)
    ).length;

    const agotados = productos.filter(
      (producto) => Number(producto.stock) === 0
    ).length;

    const valorInventario = productos.reduce(
      (total, producto) =>
        total + Number(producto.stock) * Number(producto.precio),
      0
    );

    return {
      productos: productos.length,
      unidades,
      bajoStock,
      agotados,
      valorInventario,
    };
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return productos.filter((producto) => {
      const bajoStock =
        Number(producto.stock) <= Number(producto.stock_minimo);

      const coincideTexto =
        !texto ||
        producto.codigo.toLowerCase().includes(texto) ||
        producto.nombre.toLowerCase().includes(texto) ||
        (producto.categoria || "").toLowerCase().includes(texto) ||
        (producto.proveedor || "").toLowerCase().includes(texto);

      const coincideEstado =
        filtroEstado === "todos" ||
        (filtroEstado === "disponible" && !bajoStock) ||
        (filtroEstado === "bajo" && bajoStock) ||
        (filtroEstado === "agotado" && Number(producto.stock) === 0);

      return coincideTexto && coincideEstado;
    });
  }, [productos, busqueda, filtroEstado]);

  function manejarCambio(evento) {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  function limpiarFormulario() {
    setFormulario(formularioInicial);
    setProductoEditando(null);
  }

  async function manejarEnvio(evento) {
    evento.preventDefault();

    setMensaje("");
    setError("");

    if (!formulario.codigo.trim() || !formulario.nombre.trim()) {
      setError("El código y el nombre son obligatorios.");
      return;
    }

    const datosProducto = {
      codigo: formulario.codigo.trim(),
      nombre: formulario.nombre.trim(),
      categoria: formulario.categoria.trim(),
      proveedor: formulario.proveedor.trim(),
      stock: Number(formulario.stock || 0),
      stock_minimo: Number(formulario.stock_minimo || 0),
      precio: Number(formulario.precio || 0),
    };

    try {
      setGuardando(true);

      if (productoEditando) {
        await actualizarProducto(productoEditando, datosProducto);
        setMensaje("Producto actualizado correctamente.");
      } else {
        await crearProducto(datosProducto);
        setMensaje("Producto registrado correctamente.");
      }

      limpiarFormulario();
      await cargarProductos();
    } catch (error) {
      setError(error.message);
    } finally {
      setGuardando(false);
    }
  }

  function editarProducto(producto) {
    setProductoEditando(producto.id);

    setFormulario({
      codigo: producto.codigo,
      nombre: producto.nombre,
      categoria: producto.categoria || "",
      proveedor: producto.proveedor || "",
      stock: producto.stock,
      stock_minimo: producto.stock_minimo,
      precio: producto.precio,
    });

    setMensaje("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function cambiarStock(producto, cantidad) {
    const nuevoStock = Math.max(0, Number(producto.stock) + cantidad);

    try {
      setMensaje("");
      setError("");

      await actualizarProducto(producto.id, {
        codigo: producto.codigo,
        nombre: producto.nombre,
        categoria: producto.categoria || "",
        proveedor: producto.proveedor || "",
        stock: nuevoStock,
        stock_minimo: Number(producto.stock_minimo),
        precio: Number(producto.precio),
      });

      await cargarProductos();
    } catch (error) {
      setError(error.message);
    }
  }

  async function borrarProducto(producto) {
    const confirmado = window.confirm(
      `¿Eliminar el producto "${producto.nombre}"?`
    );

    if (!confirmado) {
      return;
    }

    try {
      setMensaje("");
      setError("");

      await eliminarProducto(producto.id);

      if (productoEditando === producto.id) {
        limpiarFormulario();
      }

      setMensaje("Producto eliminado correctamente.");
      await cargarProductos();
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <div className="app">
      <header className="encabezado">
        <span className="etiqueta">Panel de inventario</span>
        <h1>Sistema de Inventario</h1>
        <p>Registra productos, controla existencias y detecta stock bajo.</p>
      </header>

      <section className="resumen">
        <article className="resumen-tarjeta tarjeta-cyan">
          <strong>{resumen.productos}</strong>
          <span>Productos</span>
        </article>

        <article className="resumen-tarjeta tarjeta-verde">
          <strong>{resumen.unidades}</strong>
          <span>Unidades en stock</span>
        </article>

        <article
          className={`resumen-tarjeta tarjeta-rosa ${
            resumen.agotados > 0 ? "stock-agotado" : ""
          }`}
        >
          <strong>{resumen.bajoStock}</strong>
          <span>Stock bajo</span>
        </article>

        <article className="resumen-tarjeta tarjeta-amarilla">
          <strong>${resumen.valorInventario.toFixed(2)}</strong>
          <span>Valor del inventario</span>
        </article>
      </section>

      {mensaje && <div className="alerta exito">{mensaje}</div>}
      {error && <div className="alerta error">{error}</div>}

      <section className="panel formulario-panel">
        <div className="panel-titulo">
          <div>
            <h2>
              {productoEditando ? "Editar producto" : "Agregar producto"}
            </h2>
            <p>Ingresa la información del producto.</p>
          </div>
        </div>

        <form onSubmit={manejarEnvio}>
          <div className="formulario-grid">
            <div className="campo">
              <label htmlFor="codigo">Código</label>
              <input
                id="codigo"
                name="codigo"
                value={formulario.codigo}
                onChange={manejarCambio}
                placeholder="Código"
                required
              />
            </div>

            <div className="campo">
              <label htmlFor="nombre">Producto</label>
              <input
                id="nombre"
                name="nombre"
                value={formulario.nombre}
                onChange={manejarCambio}
                placeholder="Nombre del producto"
                required
              />
            </div>

            <div className="campo">
              <label htmlFor="categoria">Categoría</label>
              <input
                id="categoria"
                name="categoria"
                value={formulario.categoria}
                onChange={manejarCambio}
                placeholder="Categoría"
              />
            </div>

            <div className="campo">
              <label htmlFor="proveedor">Proveedor</label>
              <input
                id="proveedor"
                name="proveedor"
                value={formulario.proveedor}
                onChange={manejarCambio}
                placeholder="Proveedor"
              />
            </div>

            <div className="campo">
              <label htmlFor="stock">Stock</label>
              <input
                id="stock"
                name="stock"
                type="number"
                min="0"
                value={formulario.stock}
                onChange={manejarCambio}
                placeholder="Stock"
              />
            </div>

            <div className="campo">
              <label htmlFor="stock_minimo">Stock mínimo</label>
              <input
                id="stock_minimo"
                name="stock_minimo"
                type="number"
                min="0"
                value={formulario.stock_minimo}
                onChange={manejarCambio}
                placeholder="Stock mínimo"
              />
            </div>

            <div className="campo">
              <label htmlFor="precio">Precio</label>
              <input
                id="precio"
                name="precio"
                type="number"
                min="0"
                step="0.01"
                value={formulario.precio}
                onChange={manejarCambio}
                placeholder="Precio"
              />
            </div>
          </div>

          <div className="acciones-formulario">
            <button
              className="boton primario"
              type="submit"
              disabled={guardando}
            >
              {guardando
                ? "Guardando..."
                : productoEditando
                  ? "Guardar cambios"
                  : "Agregar producto"}
            </button>

            {productoEditando && (
              <button
                className="boton secundario"
                type="button"
                onClick={limpiarFormulario}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="barra-filtros">
        <input
          type="search"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
          placeholder="Buscar por producto, código, categoría o proveedor..."
        />

        <select
          value={filtroEstado}
          onChange={(evento) => setFiltroEstado(evento.target.value)}
        >
          <option value="todos">Todos</option>
          <option value="disponible">Disponibles</option>
          <option value="bajo">Stock bajo</option>
          <option value="agotado">Agotados</option>
        </select>
      </section>

      <section className="panel tabla-panel">
        {cargando ? (
          <p className="estado">Cargando productos...</p>
        ) : productosFiltrados.length === 0 ? (
          <p className="estado">No se encontraron productos.</p>
        ) : (
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>Proveedor</th>
                  <th>Stock</th>
                  <th>Mínimo</th>
                  <th>Precio</th>
                  <th>Valor</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {productosFiltrados.map((producto) => {
                  const stockActual = Number(producto.stock);

                  const bajoStock =
                    stockActual <= Number(producto.stock_minimo);

                  const agotado = stockActual === 0;

                  const valor =
                    stockActual * Number(producto.precio);

                  return (
                    <tr
                      key={producto.id}
                      className={agotado ? "fila-agotada" : ""}
                    >
                      <td>{producto.codigo}</td>

                      <td>
                        <strong>{producto.nombre}</strong>
                        <small>{producto.categoria || "Sin categoría"}</small>
                      </td>

                      <td>{producto.proveedor || "Sin proveedor"}</td>

                      <td>
                        <div className="control-stock">
                          <button
                            type="button"
                            onClick={() => cambiarStock(producto, -1)}
                          >
                            −
                          </button>

                          <strong>{producto.stock}</strong>

                          <button
                            type="button"
                            onClick={() => cambiarStock(producto, 1)}
                          >
                            +
                          </button>
                        </div>
                      </td>

                      <td>{producto.stock_minimo}</td>

                      <td>${Number(producto.precio).toFixed(2)}</td>

                      <td>${valor.toFixed(2)}</td>

                      <td>
                        <span
                          className={
                            agotado
                              ? "estado-stock agotado"
                              : bajoStock
                                ? "estado-stock bajo"
                                : "estado-stock disponible"
                          }
                        >
                          {agotado
                            ? "Agotado"
                            : bajoStock
                              ? "Stock bajo"
                              : "Disponible"}
                        </span>
                      </td>

                      <td>
                        <div className="acciones-tabla">
                          <button
                            className="boton editar"
                            type="button"
                            onClick={() => editarProducto(producto)}
                          >
                            Editar
                          </button>

                          <button
                            className="boton eliminar"
                            type="button"
                            onClick={() => borrarProducto(producto)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default App;
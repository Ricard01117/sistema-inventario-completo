const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const productosRutas = require("./routes/productos.routes");


const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use("/api/productos", productosRutas);
app.get("/", (req, res) => {
  res.json({
    mensaje: "Backend del sistema de inventario funcionando",
  });
});

app.get("/api/estado", async (req, res) => {
  try {
    const [resultado] = await pool.query(
      "SELECT DATABASE() AS base_datos"
    );

    res.json({
      conectado: true,
      baseDatos: resultado[0].base_datos,
    });
  } catch (error) {
    res.status(500).json({
      conectado: false,
      error: error.message,
    });
  }
});

async function iniciarServidor() {
  try {
    const conexion = await pool.getConnection();
    console.log("Conexión con MySQL establecida correctamente");
    conexion.release();

    app.listen(PORT, () => {
      console.log(`Servidor funcionando en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("No se pudo conectar con MySQL:");
    console.error(error.message);
    process.exit(1);
  }
}

iniciarServidor();
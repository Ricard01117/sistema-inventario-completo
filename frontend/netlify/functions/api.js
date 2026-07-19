import express from "express";
import serverless from "serverless-http";
import { getConnectionString } from "@netlify/database";
import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  connectionString: getConnectionString(),
});

const app = express();

app.use(express.json());

app.get("/api/estado", async (req, res) => {
  try {
    const resultado = await pool.query(
      "SELECT current_database() AS base_datos"
    );

    res.json({
      conectado: true,
      baseDatos: resultado.rows[0].base_datos,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      conectado: false,
      mensaje: "No se pudo conectar con la base de datos",
    });
  }
});

app.get("/api/productos", async (req, res) => {
  try {
    const resultado = await pool.query(`
      SELECT
        id,
        codigo,
        nombre,
        categoria,
        proveedor,
        stock,
        stock_minimo,
        precio,
        creado_en,
        actualizado_en
      FROM productos
      ORDER BY id DESC
    `);

    res.json(resultado.rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "No se pudieron consultar los productos",
    });
  }
});

app.get("/api/productos/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const resultado = await pool.query(
      "SELECT * FROM productos WHERE id = $1",
      [id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        mensaje: "Producto no encontrado",
      });
    }

    res.json(resultado.rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "No se pudo consultar el producto",
    });
  }
});

app.post("/api/productos", async (req, res) => {
  try {
    const {
      codigo,
      nombre,
      categoria = "",
      proveedor = "",
      stock = 0,
      stock_minimo = 0,
      precio = 0,
    } = req.body;

    if (!codigo || !nombre) {
      return res.status(400).json({
        mensaje: "El código y el nombre son obligatorios",
      });
    }

    const resultado = await pool.query(
      `
        INSERT INTO productos
        (
          codigo,
          nombre,
          categoria,
          proveedor,
          stock,
          stock_minimo,
          precio
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `,
      [
        codigo.trim(),
        nombre.trim(),
        categoria.trim(),
        proveedor.trim(),
        Number(stock),
        Number(stock_minimo),
        Number(precio),
      ]
    );

    res.status(201).json({
      mensaje: "Producto registrado correctamente",
      id: resultado.rows[0].id,
    });
  } catch (error) {
    console.error(error);

    if (error.code === "23505") {
      return res.status(409).json({
        mensaje: "Ya existe un producto con ese código",
      });
    }

    res.status(500).json({
      mensaje: "No se pudo registrar el producto",
    });
  }
});

app.put("/api/productos/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const {
      codigo,
      nombre,
      categoria = "",
      proveedor = "",
      stock = 0,
      stock_minimo = 0,
      precio = 0,
    } = req.body;

    if (!codigo || !nombre) {
      return res.status(400).json({
        mensaje: "El código y el nombre son obligatorios",
      });
    }

    const resultado = await pool.query(
      `
        UPDATE productos
        SET
          codigo = $1,
          nombre = $2,
          categoria = $3,
          proveedor = $4,
          stock = $5,
          stock_minimo = $6,
          precio = $7,
          actualizado_en = CURRENT_TIMESTAMP
        WHERE id = $8
      `,
      [
        codigo.trim(),
        nombre.trim(),
        categoria.trim(),
        proveedor.trim(),
        Number(stock),
        Number(stock_minimo),
        Number(precio),
        id,
      ]
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensaje: "Producto no encontrado",
      });
    }

    res.json({
      mensaje: "Producto actualizado correctamente",
    });
  } catch (error) {
    console.error(error);

    if (error.code === "23505") {
      return res.status(409).json({
        mensaje: "Ya existe otro producto con ese código",
      });
    }

    res.status(500).json({
      mensaje: "No se pudo actualizar el producto",
    });
  }
});

app.delete("/api/productos/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const resultado = await pool.query(
      "DELETE FROM productos WHERE id = $1",
      [id]
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensaje: "Producto no encontrado",
      });
    }

    res.json({
      mensaje: "Producto eliminado correctamente",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "No se pudo eliminar el producto",
    });
  }
});

export const handler = serverless(app);

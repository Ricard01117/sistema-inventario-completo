const express = require("express");
const pool = require("../config/db");

const router = express.Router();

// Consultar todos los productos
router.get("/", async (req, res) => {
  try {
    const [productos] = await pool.query(`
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

    res.json(productos);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "No se pudieron consultar los productos",
    });
  }
});

// Consultar un producto
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [productos] = await pool.query(
      "SELECT * FROM productos WHERE id = ?",
      [id]
    );

    if (productos.length === 0) {
      return res.status(404).json({
        mensaje: "Producto no encontrado",
      });
    }

    res.json(productos[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "No se pudo consultar el producto",
    });
  }
});

// Registrar un producto
router.post("/", async (req, res) => {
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

    const [resultado] = await pool.query(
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
        VALUES (?, ?, ?, ?, ?, ?, ?)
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
      id: resultado.insertId,
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensaje: "Ya existe un producto con ese código",
      });
    }

    res.status(500).json({
      mensaje: "No se pudo registrar el producto",
    });
  }
});

// Editar un producto
router.put("/:id", async (req, res) => {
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

    const [resultado] = await pool.query(
      `
        UPDATE productos
        SET
          codigo = ?,
          nombre = ?,
          categoria = ?,
          proveedor = ?,
          stock = ?,
          stock_minimo = ?,
          precio = ?
        WHERE id = ?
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

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: "Producto no encontrado",
      });
    }

    res.json({
      mensaje: "Producto actualizado correctamente",
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensaje: "Ya existe otro producto con ese código",
      });
    }

    res.status(500).json({
      mensaje: "No se pudo actualizar el producto",
    });
  }
});

// Eliminar un producto
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [resultado] = await pool.query(
      "DELETE FROM productos WHERE id = ?",
      [id]
    );

    if (resultado.affectedRows === 0) {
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

module.exports = router;
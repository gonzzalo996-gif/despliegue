const express = require('express');
const router = express.Router();
const pool = require('../db/connection');

async function ensureProductsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS product (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      description TEXT,
      category VARCHAR(50) NOT NULL DEFAULT 'General',
      price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
      stock INT NOT NULL DEFAULT 0,
      status VARCHAR(20) NOT NULL DEFAULT 'Disponible',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

function requireManageProducts(req, res, next) {
  const role = req.user?.role;

  if (role === 'admin' || role === 'user') {
    return next();
  }

  return res.status(403).json({ message: 'No tienes permisos para editar productos' });
}

router.get('/', async function (req, res) {
  try {
    await ensureProductsTable();
    const [rows] = await pool.query('SELECT * FROM product ORDER BY id ASC');

    return res.json(rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description || '',
      category: row.category || 'General',
      price: Number(row.price),
      stock: Number(row.stock),
      status: row.status || (Number(row.stock) > 0 ? 'Disponible' : 'Agotado')
    })));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al obtener productos' });
  }
});

router.post('/', requireManageProducts, async function (req, res) {
  const { name, description, category, price, stock } = req.body;

  if (!name || price === undefined || stock === undefined) {
    return res.status(400).json({ message: 'Nombre, precio y stock son obligatorios' });
  }

  try {
    await ensureProductsTable();
    const safeStock = Number(stock) || 0;
    const safePrice = Number(price) || 0;
    const status = safeStock > 0 ? 'Disponible' : 'Agotado';

    const [result] = await pool.query(
      'INSERT INTO product (name, description, category, price, stock, status) VALUES (?, ?, ?, ?, ?, ?)',
      [name, description || '', category || 'General', safePrice, safeStock, status]
    );

    return res.status(201).json({
      id: result.insertId,
      name,
      description: description || '',
      category: category || 'General',
      price: safePrice,
      stock: safeStock,
      status
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al crear producto' });
  }
});

router.put('/:id', requireManageProducts, async function (req, res) {
  const { id } = req.params;
  const { name, description, category, price, stock } = req.body;

  try {
    await ensureProductsTable();

    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }

    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }

    if (category !== undefined) {
      updates.push('category = ?');
      values.push(category);
    }

    if (price !== undefined) {
      updates.push('price = ?');
      values.push(Number(price));
    }

    if (stock !== undefined) {
      updates.push('stock = ?');
      values.push(Number(stock));
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'No hay datos para actualizar' });
    }

    const safeStock = stock === undefined ? null : Number(stock);
    if (safeStock !== null) {
      updates.push('status = ?');
      values.push(safeStock > 0 ? 'Disponible' : 'Agotado');
    }

    values.push(id);
    await pool.query(`UPDATE product SET ${updates.join(', ')} WHERE id = ?`, values);
    return res.json({ message: 'Producto actualizado' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al actualizar producto' });
  }
});

router.delete('/:id', requireManageProducts, async function (req, res) {
  const { id } = req.params;

  try {
    await ensureProductsTable();
    await pool.query('DELETE FROM product WHERE id = ?', [id]);
    return res.json({ message: 'Producto eliminado' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al eliminar producto' });
  }
});

module.exports = router;

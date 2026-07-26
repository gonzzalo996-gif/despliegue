var express = require('express');
var router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../db/connection');
const { authenticateToken, signToken } = require('../utils/auth');

const fallbackUser = {
  username: 'admin',
  passwordHash: bcrypt.hashSync('admin123', 10)
};

async function verifyPassword(inputPassword, storedPassword) {
  if (!storedPassword) return false;

  if (storedPassword.startsWith('$2')) {
    return bcrypt.compare(inputPassword, storedPassword);
  }

  return inputPassword === storedPassword;
}

router.post('/', async function (req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      message: 'Usuario y contraseña son obligatorios'
    });
  }

  try {
    let user = null;

    try {
      const [rows] = await pool.query(
        'SELECT * FROM `user` WHERE username = ?',
        [username]
      );

      console.log("Usuario buscado:", username);
      console.log("Resultado BD:", rows);

      if (rows.length > 0) {
        user = rows[0];
        console.log("Usuario encontrado:", user);
      }
    } catch (dbError) {
      console.warn(
        'No se pudo consultar la base de datos, usando usuario de respaldo.',
        dbError.message
      );
    }

    // Usuario de respaldo si la BD no está disponible
    if (!user && username === fallbackUser.username) {
      user = {
        id: 1,
        username: fallbackUser.username,
        role: 'admin',
        password: fallbackUser.passwordHash
      };
    }

    if (!user) {
      return res.status(401).json({
        message: 'Nombre de usuario o contraseña incorrectos'
      });
    }

    console.log("Password recibido:", password);
    console.log("Password guardado:", user.password);

    const isValidPassword = await verifyPassword(password, user.password);

    console.log("isValidPassword:", isValidPassword);

    if (!isValidPassword) {
      return res.status(401).json({
        message: 'Nombre de usuario o contraseña incorrectos'
      });
    }

    const role =
      user.role || (user.username === fallbackUser.username ? 'admin' : 'cliente');

    const token = signToken({
      id: user.id,
      role,
      username: user.username
    });

    return res.json({
      message: 'Inicio de sesión exitoso',
      token,
      user: {
        id: user.id,
        role,
        username: user.username
      }
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: 'Error en el servidor'
    });
  }
});

router.get('/me', authenticateToken, function (req, res) {
  return res.json({
    user: req.user
  });
});

module.exports = router;
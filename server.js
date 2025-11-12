require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.FRONT_ORIGIN || "http://localhost:4200" }));

// Conexión a MariaDB
const mysqlUri = process.env.MYSQL_URI;
const table = process.env.TABLE_NAME;

// Conexíon a la bd local
let db;
(async () => {
  try {
    db = await mysql.createConnection(mysqlUri);
    await db.ping();
    console.log("✅ Conectado a MariaDB");
  } catch (err) {
    console.error("❌ Error al conectar a MariaDB:", err.message);
    process.exit(1);
  }
})();

// Endopoint de bienvenida
app.get("/", async (req, res) => {
  res.send("API FUNCIONANDO");
});

// Endpoint para recuperar todas las tecnologias
app.get("/api/tecnologies", async (req, res) => {
  try {
    // Consulata para recuperar todas las tecnologias
    const [tecnologies] = await db.execute(`SELECT id, name, category, rating FROM ${table} ORDER BY id ASC`)
    // Devolver todas las tecnologias de la tabla
    res.status(200).json(tecnologies);
  } catch (error) {
    res.status(500).json({ message: "Error en el servidor", error: error.message });
  }
});

// Endpoint para añadir una nueva tecnología
app.post("/api/tecnology", async (req, res) => {
  try {
    // Recuperar los campos para crear la tecnología
    const { name, category, rating } = req.body;
    // Verificar que vienen los datos
    if (!name || !category || !rating) {
      return res.status(400).json({ message: "Falta alguno de los 3 campos requeridos" });
    }

    // Consulta para crear la nueva tecnologia
    const tecnologyCreate = await db.execute(`INSERT INTO ${table} (name, category, rating) VALUES (?, ?, ?)`, [name, category, rating]);

    // Nueva tecnologia datos
    const newTecnology = {
      id: tecnologyCreate.insertId,
      name: name,
      category: category,
      rating: rating
    }
    
    // Mensaje de éxito
    res.status(201).json({ message: "Tecnología creada correctamente", tecnology: newTecnology });
  } catch (error) {
    res.status(500).json({ message: "Error en el servidor", error: error.message });
  }
});

// Endpoint para eliminar una tecnología
app.delete("/api/tecnology/:id", async (req, res) => {
  try {
    // Recuperar el id para eliminar
    const id = Number(req.params.id);
    // Verificar que viene el id
    if (!id) {
      return res.status(400).json({ message: "Falta el id para poder eliminar" });
    }

    // Consulta para eliminar una tecnología
    const tecnologyDelete = await db.execute(`DELETE FROM ${table} WHERE id = ?`, [id]);
    // Mensaje por si no se encontro la tecnología a eliminar
    if (tecnologyDelete.affectedRows === 0) {
      return res.status(404).json({ message: "Tecnología no encontrada en la base de datos" });
    }

    // Mensaje de éxito
    res.status(200).json({ message: "Tecnología eliminada correctamente", tecnology: { id } });
  } catch (error) {
    res.status(500).json({ message: "Error en el servidor", error: error.message });
  }
});

// Arrancamos el servidor
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`)
);

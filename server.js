const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
const PORT = 3000;

// --- MIDDLEWARES OBLIGATOIRES ---
app.use(cors());          // Autorise les requêtes provenant de votre jeu web
app.use(express.json());   // Permet à Express de lire le format JSON envoyé dans req.body

// --- CONNEXION BASE DE DONNÉES SQLITE ---
const db = new sqlite3.Database('./game_data.db', (err) => {
    if (err) {
        console.error("❌ Erreur de connexion SQLite :", err.message);
    } else {
        console.log("⚡ Connecté à la base SQLite (game_data.db)");
    }
});

// Initialisation de la table si elle n'existe pas encore
db.run(`
    CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pseudo TEXT NOT NULL,
        score INTEGER NOT NULL,
        date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
`);

// --- ROUTES API ---

// 1. Sauvegarder un score
app.post('/save-score', (req, res) => {
    const { pseudo, score } = req.body;

    if (!pseudo || score === undefined) {
        return res.status(400).json({ error: "Données incomplètes (pseudo ou score manquant)" });
    }

    const query = `INSERT INTO scores (pseudo, score) VALUES (?, ?)`;
    db.run(query, [pseudo, score], function (err) {
        if (err) {
            console.error("❌ Erreur lors de la sauvegarde :", err.message);
            return res.status(500).json({ error: err.message });
        }
        console.log(`✅ Score enregistré : ${pseudo} - ${score}`);
        res.json({ message: "Score enregistré avec succès !", id: this.lastID });
    });
});

// 2. Récupérer le Top 5
app.get('/leaderboard', (req, res) => {
    const query = `SELECT pseudo, score FROM scores ORDER BY score DESC LIMIT 5`;
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération :", err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// --- DÉMARRAGE DU SERVEUR ---
app.listen(PORT, () => {
    console.log(`🚀 Serveur en écoute sur http://localhost:${PORT}`);
});
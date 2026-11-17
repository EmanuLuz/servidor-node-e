const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');


const app = express();
const port = 3000;

// Use o cors
app.use(cors());

// Middleware para o Express enternder JSON no corpo da requisição (req.body)
app.use(express.json());


// 1. Configura a conexão com o MySQL
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
    password: '',
    database: 'multilingua'
});

// Conecta ao banco de dados
connection.connect((err) => {
    if (err) {
      console.error('Erro ao conectar ao MySQL: ', err.stack );
      return;
    }
    console.log('Conectado ao MySQL com sucesso!');

    // Cria a tabela 'alunos'  caso ela não exista
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS alunos(
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL
      )`;
    connection.query( createTableQuery, (err) => {
      if (err) {
        console.error('Erro ao criar tabela: ', err.stack );          
        return;
      }
   });

    // Cria a tabela 'idioma_preferido' caso ela não exista
    const createTableidiomaQuery = `
        CREATE TABLE IF NOT EXISTS idioma_preferido(
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        idioma_preferido VARCHAR(10) DEFAULT 'pt'
        )`;

    connection.query(createTableidiomaQuery, (err) => {
      if (err) {
        console.error('Erro ao criar tabela: ', err.stack);
        return;            
      }
    });

    // Cria a tabela 'progresso_aprendizado' caso ela não exista
    const createTableProgressoQuery = `
      CREATE TABLE IF NOT EXISTS progresso_aprendizado(
        id_progresso INT AUTO_INCREMENT PRIMARY KEY,
        id_usuario INT NOT NULL,
        modulo_id INT NOT NULL,
        minutos_praticados INT NOT NULL,
        licoes_concluidas INT NOT NULL,
        data_registro DATE NOT NULL
      )`;

    connection.query(createTableProgressoQuery, (err) => {
      if (err) {
        console.error('Erro ao criar tabela: ', err.stack);
        return;
      }
    });
});


app.get('/alunos', (req, res) => {
  connection.query('SELECT * FROM alunos', (err, results) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao buscar alunos'});
    }
    res.json(results);
  });
});

  app.get('/idioma_preferido', (req, res) => {
  connection.query('SELECT * FROM idioma_preferido', (err, results) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao buscar idiomas'});
    }
    res.json(results);
  });
});

  app.get('/progresso', (req, res) => {
  connection.query('SELECT * FROM progresso_aprendizado', (err, results) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao buscar progresso de aprendizado'});
    }
    res.json(results);
  });
});

app.post('/progresso', (req, res) => {
  const { id_usuario, modulo_id, minutos_praticados, licoes_concluidas, data_registro } = req.body;

  const insertQuery = `
    INSERT INTO progresso_aprendizado (id_usuario, modulo_id, minutos_praticados, licoes_concluidas, data_registro)
    VALUES (?, ?, ?, ?, ?)
  `;

  connection.query(
    insertQuery,
    [id_usuario, modulo_id, minutos_praticados, licoes_concluidas, data_registro],
    (err, results) => {
      if (err) {
        return res.status(500).json({ erro: 'Erro ao registrar progresso de aprendizado'});
      }
      res.json({
        id_progresso: results.insertId,
        id_usuario,
        modulo_id,
        minutos_praticados,
        licoes_concluidas,
        data_registro
      });
    }
  );
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}/`);
});
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();
const port = 3000;

app.use(cors());
// Middleware para o Express enternder JSON no corpo da requisição (req.body)
app.use(express.json());


// Configura a conexão com o MySQL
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

    // Cria a tabela 'usuario' caso ela não exista
    const createTableUsuarioQuery = `
      CREATE TABLE IF NOT EXISTS usuario(
        id_usuario INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL UNIQUE,
        senha_hash VARCHAR(255) NOT NULL,
        data_nascimento DATE NOT NULL,
        faixa_etaria ENUM('8_14', '15_17', 'adulto') NOT NULL,
        tipo_perfil ENUM('aluno', 'professor', 'admin') NOT NULL,
        id_turma INT,
        data_cadastro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`;

    connection.query(createTableUsuarioQuery, (err) => {
      if (err) {
        console.error('Erro ao criar tabela usuario: ', err.stack);
        return;
      }
    });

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
        id_usuario INT NOT NULL,
        nome VARCHAR(255) NOT NULL,
        idioma_preferido VARCHAR(10) DEFAULT 'pt',
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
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
        data_registro DATE NOT NULL,
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
      )`;

    connection.query(createTableProgressoQuery, (err) => {
      if (err) {
        console.error('Erro ao criar tabela: ', err.stack);
        return;
      }
    });

    // Cria a tabela 'vocabulario_recomendado' caso ela não exista
    const createTableVocabularioQuery = `
      CREATE TABLE IF NOT EXISTS vocabulario_recomendado(
        id_recomendacao INT AUTO_INCREMENT PRIMARY KEY,
        id_usuario INT NOT NULL,
        palavra_expressao VARCHAR(150) NOT NULL,
        traducao VARCHAR(150) NOT NULL,
        frequencia_uso INT DEFAULT 1,
        estilo_vocabulario VARCHAR(20) NOT NULL DEFAULT 'simples',
        tamanho_fonte INT NOT NULL DEFAULT 16,
        data_ultima_ocorrencia DATE NOT NULL,
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
      )`;

    connection.query(createTableVocabularioQuery, (err) => {
      if (err) {
        console.error('Erro ao criar tabela vocabulario: ', err.stack);
        return;
     }
    });

    // Cria a tabela 'traducoes_chat' (RF06) caso ela não exista
    const createTableTraducoesQuery = `
      CREATE TABLE IF NOT EXISTS traducoes_chat(
        id_traducao INT AUTO_INCREMENT PRIMARY KEY,
        id_usuario INT NOT NULL,
        idioma_origem VARCHAR(20) NOT NULL,
        idioma_destino VARCHAR(20) NOT NULL,
        texto_original TEXT NOT NULL,
        texto_traduzido TEXT NOT NULL,
        data_hora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
      )`;

  connection.query(createTableTraducoesQuery, (err) => {
    if (err) {
      console.error('Erro ao criar tabela traducoes_chat: ', err.stack);
      return;
    }
  });
  });
    
// Rota de Cadastro de Usuário
app.post('/api/usuarios', async (req, res) => {
  const { nome, email, senha, data_nascimento, faixa_etaria, tipo_perfil } = req.body;

  if (!nome || !email || !senha || !data_nascimento || !faixa_etaria || !tipo_perfil) {
  return res.status(400).json({ message: 'Preencha todos os campos obrigatórios.' });
}

  try {
    // Gera o hash criptografado da senha (salt rounds = 10)
    const senhaHash = await bcrypt.hash(senha, 10);

    const insertQuery = `
      INSERT INTO usuario (nome, email, senha_hash, data_nascimento, faixa_etaria, tipo_perfil)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    connection.query(
      insertQuery,
      [nome, email, senhaHash, data_nascimento, faixa_etaria, tipo_perfil],
      (err, results) => {
        if (err) {
          if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Este e-mail já está cadastrado.' });
          }
          console.error('Erro ao cadastrar usuário:', err);
          return res.status(500).json({ message: 'Erro ao cadastrar usuário no banco de dados.' });
        }

        res.status(201).json({
          message: 'Conta criada com sucesso!',
          id_usuario: results.insertId
        });
      }
    );
  } catch (err) {
    console.error('Erro ao criptografar senha:', err);
    res.status(500).json({ message: 'Erro interno ao processar senha.' });
  }
});

// Rota de Login
app.post('/api/login', (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ message: 'Informe e-mail e senha.' });
  }

  const selectQuery = `
    SELECT id_usuario, nome, email, senha_hash, faixa_etaria, tipo_perfil 
    FROM usuario 
    WHERE email = ?
  `;

  connection.query(selectQuery, [email], async (err, results) => {
    if (err) {
      console.error('Erro no login:', err);
      return res.status(500).json({ message: 'Erro ao consultar usuário no servidor.' });
    }

    if (results.length === 0) {
      return res.status(401).json({ message: 'E-mail ou senha inválidos.' });
    }

    const usuario = results[0];

    // Compara a senha digitada com o hash criptografado do banco
    const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);

    if (!senhaValida) {
      return res.status(401).json({ message: 'E-mail ou senha inválidos.' });
    }

    // Remove o hash antes de devolver os dados do usuário para o front-end
    delete usuario.senha_hash;

    res.json({
      message: 'Login realizado com sucesso!',
      usuario
    });
  });
});

// app.get('/alunos', (req, res) => {
//   connection.query('SELECT * FROM alunos', (err, results) => {
//     if (err) {
//       return res.status(500).json({ erro: 'Erro ao buscar alunos'});
//     }
//     res.json(results);
//   });
// });

app.get('/api/progresso/:id_usuario', (req, res) => {
  const { id_usuario } = req.params;
  connection.query(
    'SELECT * FROM progresso_aprendizado WHERE id_usuario = ? ORDER BY data_registro DESC',
    [id_usuario],
    (err, results) => {
      if (err) {
        return res.status(500).json({ erro: 'Erro ao buscar progresso de aprendizado' });
      }
      res.json(results);
    }
  );
});

app.post('/api/progresso', (req, res) => {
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
        return res.status(500).json({ erro: 'Erro ao registrar progresso de aprendizado' });
      }
      res.status(201).json({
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

app.delete('/api/progresso/:id_progresso', (req, res) => {
  const { id_progresso } = req.params;
  connection.query(
    'DELETE FROM progresso_aprendizado WHERE id_progresso = ?',
    [id_progresso],
    (err) => {
      if (err) {
        return res.status(500).json({ message: 'Erro ao excluir registro.' });
      }
      res.json({ message: 'Registro excluído com sucesso!' });
    }
  );
});

// Rota para o vocabulario
app.get('/api/vocabulario/:id_usuario', (req, res) => {
  const { id_usuario } = req.params;
  connection.query(
    'SELECT * FROM vocabulario_recomendado WHERE id_usuario = ? ORDER BY id_recomendacao DESC',
    [id_usuario],
    (err, results) => {
      if (err) {
        console.error('Erro ao buscar vocabulário:', err);
        return res.status(500).json({ erro: 'Erro ao buscar vocabulário' });
      }
      res.json(results);
    }
  );
});

app.post('/api/vocabulario', (req, res) => {
  const {
    id_usuario,
    palavra_expressao,
    traducao,
    frequencia_uso,
    estilo_vocabulario,
    tamanho_fonte
  } = req.body;
  const dataHoje = new Date().toISOString().split('T')[0];

  const insertQuery = `
    INSERT INTO vocabulario_recomendado 
      (id_usuario, palavra_expressao, traducao, frequencia_uso, estilo_vocabulario, tamanho_fonte, data_ultima_ocorrencia)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  connection.query(
    insertQuery,
    [
      id_usuario,
      palavra_expressao,
      traducao,
      frequencia_uso || 1,
      estilo_vocabulario || 'simples',
      tamanho_fonte || 16,
      dataHoje
    ],
    (err, results) => {
      if (err) {
        console.error('Erro ao salvar vocabulário:', err);
        return res.status(500).json({ erro: 'Erro ao salvar vocabulário' });
      }
      res.status(201).json({
        id_recomendacao: results.insertId,
        id_usuario,
        palavra_expressao,
        traducao,
        frequencia_uso: frequencia_uso || 1,
        estilo_vocabulario: estilo_vocabulario || 'simples',
        tamanho_fonte: tamanho_fonte || 16,
        data_ultima_ocorrencia: dataHoje
      });
    }
  );
});

app.put('/api/vocabulario/preferencias/:id_usuario', (req, res) => {
  const { id_usuario } = req.params;
  const { estilo_vocabulario, tamanho_fonte } = req.body;

  connection.query(
    'UPDATE vocabulario_recomendado SET estilo_vocabulario = ?, tamanho_fonte = ? WHERE id_usuario = ?',
    [estilo_vocabulario || 'simples', tamanho_fonte || 16, id_usuario],
    (err) => {
      if (err) {
        console.error('Erro ao atualizar preferências:', err);
        return res.status(500).json({ message: 'Erro ao atualizar preferências.' });
      }
      res.json({ message: 'Preferências atualizadas com sucesso!' });
    }
  );
});

app.delete('/api/vocabulario/:id_recomendacao', (req, res) => {
  const { id_recomendacao } = req.params;
  connection.query(
    'DELETE FROM vocabulario_recomendado WHERE id_recomendacao = ?',
    [id_recomendacao],
    (err) => {
      if (err) {
        console.error('Erro ao excluir palavra:', err);
        return res.status(500).json({ message: 'Erro ao excluir palavra.' });
      }
      res.json({ message: 'Palavra excluída com sucesso!' });
    }
  );
});
// rota para tradução
app.get('/api/traducoes/:id_usuario', (req, res) => {
  const { id_usuario } = req.params;
  connection.query(
    'SELECT * FROM traducoes_chat WHERE id_usuario = ? ORDER BY id_traducao DESC',
    [id_usuario],
    (err, results) => {
      if (err) {
        console.error('Erro ao buscar traduções:', err);
        return res.status(500).json({ erro: 'Erro ao buscar histórico de traduções.' });
      }
      res.json(results);
    }
  );
});

app.post('/api/traducoes', (req, res) => {
  const { id_usuario, idioma_origem, idioma_destino, texto_original, texto_traduzido } = req.body;

  if (!id_usuario || !texto_original || !texto_traduzido) {
    return res.status(400).json({ message: 'Dados incompletos para salvar tradução.' });
  }

  const insertQuery = `
    INSERT INTO traducoes_chat (id_usuario, idioma_origem, idioma_destino, texto_original, texto_traduzido)
    VALUES (?, ?, ?, ?, ?)
  `;

  connection.query(
    insertQuery,
    [id_usuario, idioma_origem, idioma_destino, texto_original, texto_traduzido],
    (err, results) => {
      if (err) {
        console.error('Erro ao salvar tradução:', err);
        return res.status(500).json({ erro: 'Erro ao salvar tradução no banco.' });
      }
      res.status(201).json({
        id_traducao: results.insertId,
        id_usuario,
        idioma_origem,
        idioma_destino,
        texto_original,
        texto_traduzido
      });
    }
  );
});

app.delete('/api/traducoes/usuario/:id_usuario', (req, res) => {
  const { id_usuario } = req.params;
  connection.query(
    'DELETE FROM traducoes_chat WHERE id_usuario = ?',
    [id_usuario],
    (err) => {
      if (err) {
        console.error('Erro ao limpar histórico de traduções:', err);
        return res.status(500).json({ message: 'Erro ao limpar histórico.' });
      }
      res.json({ message: 'Histórico limpo com sucesso!' });
    }
  );
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}/`);
});
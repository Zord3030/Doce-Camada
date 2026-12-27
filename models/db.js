// importa a ferramenta do PostgreSQL que permite ligar à BD
const { Pool } = require('pg');
// vai buscar os dados de ligação (host, user, password, etc.) ao ficheiro de configuração
const config = require('../config/db.config.js');
// cria e exporta a ligação à BD para poder ser usada noutros ficheiros do projeto
module.exports = new Pool(config);

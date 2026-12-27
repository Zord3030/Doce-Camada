// Guarda os dados para o projeto se ligar à base de dados
// vai buscar as informações ao ficheiro .env (passwords, users, dados)

module.exports = { host: process.env.PGHOST, port: process.env.PGPORT, user: process.env.PGUSER, password: process.env.PGPASSWORD, database: process.env.PGDATABASE };

// onde está a base de dados; a porta de ligação; nome do user; password; e nome da BD
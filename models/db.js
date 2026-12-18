const { Pool } = require('pg');
const config = require('../config/db.config.js');

module.exports = new Pool(config);

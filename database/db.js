import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: '../server/.env' });

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ai_outreach',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Auto-initialize users table
const initDb = async () => {
  try {
    const connection = await pool.getConnection();
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS leads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(255),
        email VARCHAR(255),
        company VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // In case the leads table already exists without the company column:
    try {
      await connection.query('ALTER TABLE leads ADD COLUMN company VARCHAR(255)');
    } catch (e) {
      // Column already exists, safe to ignore
    }

    await connection.query(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        template TEXT,
        tone VARCHAR(50) DEFAULT 'formal',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // In case the campaigns table already exists without the tone column:
    try {
      await connection.query('ALTER TABLE campaigns ADD COLUMN tone VARCHAR(50) DEFAULT "formal"');
    } catch (e) {
      // Column already exists, safe to ignore
    }

    await connection.query(`
      CREATE TABLE IF NOT EXISTS campaign_leads (
        campaign_id INT NOT NULL,
        lead_id INT NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        PRIMARY KEY (campaign_id, lead_id),
        FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
        FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS performance_data (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        revenue DECIMAL(15,2) DEFAULT 0,
        expenses DECIMAL(15,2) DEFAULT 0,
        leads INT DEFAULT 0,
        conversions INT DEFAULT 0,
        marketing_spend DECIMAL(15,2) DEFAULT 0,
        recorded_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS responses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        campaign_id INT NOT NULL,
        lead_id INT NOT NULL,
        message TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
        FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
      )
    `);

    console.log('Database initialized successfully.');
    connection.release();
  } catch (err) {
    console.error('Database initialization failed:', err);
  }
};
initDb();

export default pool;

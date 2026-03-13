const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

const apiRoutes = require('./routes');
const { testDatabaseConnection } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
    },
    message: '服务运行正常',
  });
});

app.use('/api', apiRoutes);
app.use(errorHandler);

async function startServer() {
  await testDatabaseConnection();

  app.listen(port, () => {
    console.log(`服务器已启动：http://localhost:${port}`);
  });
}

startServer();

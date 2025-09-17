import logger from 'jet-logger';

import ENV from '@src/common/constants/ENV';
import server from './server';
import { connectDB } from '@src/database';

const SERVER_START_MSG = (
  'Express server started on port: ' + ENV.Port.toString()
);

const startServer = async () => {
  try {
    await connectDB();
    server.listen(ENV.Port, err => {
      if (!!err) {
        logger.err(err.message);
      } else {
        logger.info(SERVER_START_MSG);
      }
    });
  } catch (error) {
    logger.err('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

import app from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  console.log(`V&C Systems – Help Desk API ejecutándose en http://localhost:${env.port}`);
});

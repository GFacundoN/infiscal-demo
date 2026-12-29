const { cargarEnv } = require('./cargar-env');

async function main() {
  const cuantas = await cargarEnv();
  console.log(`Se bajaron ${cuantas} variables del gestor`);
  console.log('SALUDO      =', process.env.SALUDO);
  console.log('DB_HOST     =', process.env.DB_HOST);
  console.log('DB_PASSWORD =', process.env.DB_PASSWORD ? '(llegó, no se imprime)' : '(falta)');
}

main().catch((e) => {
  console.error('No se pudo arrancar:', e.message);
  process.exit(1);
});

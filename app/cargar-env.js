// baja las variables de infisical y las deja en process.env, sin archivo .env.
const { InfisicalSDK } = require('@infisical/sdk');

async function cargarEnv() {
  const { INFISICAL_URL, INFISICAL_PROJECT_ID, INFISICAL_CLIENT_ID, INFISICAL_CLIENT_SECRET } = process.env;
  if (!INFISICAL_CLIENT_ID || !INFISICAL_CLIENT_SECRET) {
    throw new Error('Falta la credencial del servidor (INFISICAL_CLIENT_ID / INFISICAL_CLIENT_SECRET)');
  }

  const cliente = new InfisicalSDK({ siteUrl: INFISICAL_URL });
  await cliente.auth().universalAuth.login({
    clientId: INFISICAL_CLIENT_ID,
    clientSecret: INFISICAL_CLIENT_SECRET,
  });

  const { secrets } = await cliente.secrets().listSecrets({
    projectId: INFISICAL_PROJECT_ID,
    environment: process.env.ENTORNO || 'dev',
    secretPath: '/',
  });

  for (const s of secrets) process.env[s.secretKey] = s.secretValue;
  return secrets.length;
}

module.exports = { cargarEnv };

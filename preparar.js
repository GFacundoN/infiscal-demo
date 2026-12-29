// deja infisical listo sin hacer clics: usuario admin, proyecto, 3 variables
// y una "identidad de máquina" (la credencial con la que entra cada servidor).
// se corre una sola vez, después de levantar.sh.
const { writeFileSync } = require('node:fs');
const { randomBytes } = require('node:crypto');

const URL_BASE = 'http://localhost:8085';

async function api(ruta, body, token) {
  const res = await fetch(URL_BASE + ruta, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${ruta} -> ${res.status} ${await res.text()}`);
  return res.json();
}

async function main() {
  const email = 'admin@demo.local';
  const password = 'Demo-' + randomBytes(9).toString('base64url') + '1!';

  const inicio = await api('/api/v1/admin/bootstrap', { email, password, organization: 'Demo' });
  const admin = inicio.identity.credentials.token;
  writeFileSync('login-panel.txt', `${URL_BASE}\nusuario: ${email}\nclave: ${password}\n`, { mode: 0o600 });

  const { project } = await api('/api/v1/projects', { projectName: 'app-demo', type: 'secret-manager' }, admin);
  const projectId = project.id;
  // sumar tu usuario al proyecto; si no, en el panel no lo verías.
  await api(`/api/v1/projects/${projectId}/memberships`, { usernames: [email], roleSlugs: ['admin'] }, admin);

  const variables = {
    SALUDO: 'Hola desde Infisical',
    DB_HOST: 'db.interna.local',
    DB_PASSWORD: 'clave-de-mentira-123',
  };
  for (const [nombre, valor] of Object.entries(variables)) {
    await api(`/api/v4/secrets/${nombre}`, { projectId, environment: 'dev', secretPath: '/', secretValue: valor }, admin);
  }

  // la identidad de la app: solo puede leer este proyecto.
  const { identity } = await api('/api/v1/identities', { name: 'servidor-demo', organizationId: inicio.organization.id, role: 'no-access' }, admin);
  await api(`/api/v1/projects/${projectId}/memberships/identities/${identity.id}`, { role: 'viewer' }, admin);
  const { identityUniversalAuth } = await api(`/api/v1/auth/universal-auth/identities/${identity.id}`, {}, admin);
  const { clientSecret } = await api(`/api/v1/auth/universal-auth/identities/${identity.id}/client-secrets`, {}, admin);

  writeFileSync('credencial.sh', [
    `export INFISICAL_URL=${URL_BASE}`,
    `export INFISICAL_PROJECT_ID=${projectId}`,
    `export INFISICAL_CLIENT_ID=${identityUniversalAuth.clientId}`,
    `export INFISICAL_CLIENT_SECRET=${clientSecret}`,
    '',
  ].join('\n'), { mode: 0o600 });

  console.log('Listo. Panel: usuario y clave en login-panel.txt. Credencial de la app en credencial.sh');
}

main().catch((e) => { console.error(e.message); process.exit(1); });

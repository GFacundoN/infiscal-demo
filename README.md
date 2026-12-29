# Infisical: variables de entorno sin archivo .env

29 de diciembre de 2026

## Qué resuelve

Hoy cada servidor necesita su propio archivo `.env`, copiado a mano. Con Infisical las variables se cargan **una sola vez en un panel web**, y cada servidor las baja solo cuando arranca la aplicación.


## Cómo funciona

1. En el panel se crea un **proyecto** y se cargan las variables, separadas por entorno (Development, Staging, Production).
2. Se crea una **identidad de máquina**: la credencial de la aplicación, con permiso de solo lectura sobre ese proyecto.
3. Al arrancar, la aplicación muestra su credencial, recibe las variables y las deja en `process.env`.

El servidor solo necesita cuatro datos, que se le dan al crearlo:

| Variable | Para qué sirve |
| --- | --- |
| `INFISICAL_URL` | Dónde está el panel |
| `INFISICAL_PROJECT_ID` | Qué proyecto leer |
| `INFISICAL_CLIENT_ID` | El usuario de la máquina |
| `INFISICAL_CLIENT_SECRET` | La clave de la máquina (es secreta) |

## Levantarlo

Requisitos: Linux con Docker, Node 18 o más nuevo, `openssl` y `curl`. Usa tres contenedores: Infisical, PostgreSQL y Redis (en la prueba, cerca de 1,1 GB de RAM).

```bash
git clone <url-de-este-repo>
cd <carpeta-del-repo>
./levantar.sh                  # panel en http://localhost:8085
node preparar.js               # una sola vez: usuario, proyecto, variables y credencial
(cd app && npm install)
. ./credencial.sh              # carga la credencial en esta terminal
node app/app.js                # arranca sin .env
```

Debe mostrar `Se bajaron 3 variables del gestor`.

## Usar el panel

1. Los datos de ingreso están en `login-panel.txt`.
2. La primera vez aparece un asistente: dejar **Invite only**, continuar, confirmar y entrar con **Go to dashboard**.
3. Ir a **Secrets Management** y abrir el proyecto **app-demo**.
4. Abrir una variable, editar el valor de **Development** y guardar.

La aplicación toma el valor nuevo en el **siguiente arranque**, no mientras está corriendo.

## El código en la aplicación

Todo está en `app/cargar-env.js`, que usa la librería `@infisical/sdk`. La aplicación lo llama antes de hacer cualquier otra cosa:

```javascript
const { cargarEnv } = require('./cargar-env');

async function main() {
  await cargarEnv();              // baja las variables
  console.log(process.env.DB_HOST); // se usan como siempre
}
```

Para leer otro entorno se define `ENTORNO` (por ejemplo `prod`). Sin eso usa `dev`.

## Varios servidores

```bash
./cluster.sh
```

Simula tres servidores vacíos (tres contenedores) que reciben la misma credencial y bajan las variables cada uno por su cuenta. En un cluster real, la credencial se entrega desde la plantilla de la máquina, Docker o el CI. Varios servidores iguales pueden compartir una identidad.

## Qué se probó

Prueba local, 29 de diciembre:

- La aplicación arrancó sin `.env` y bajó las 3 variables.
- Se cambió `SALUDO` desde el panel y la aplicación tomó el valor nuevo.
- Los 3 servidores simulados recibieron el mismo valor.

En un entorno en la nube se probó además que, con Infisical apagado, la aplicación no arranca (`fetch failed`).

## Antes de usarlo en producción

- **Es una pieza crítica.** Si se cae, los servidores no pueden arrancar la aplicación. Necesita reinicio automático y respaldos.
- **Respaldar la base de datos y `ENCRYPTION_KEY`** (está en `servidor.env`). Sin la llave, el respaldo no se puede leer.
- **HTTPS**, y el panel accesible solo desde la red de la oficina o una VPN.
- Cambiar las contraseñas de la demo: la de PostgreSQL está escrita en `docker-compose.yml`.
- **Nunca subir a GitHub ni mandar** `credencial.sh`, `login-panel.txt` ni `servidor.env`.
- Una identidad por aplicación, con permiso de solo lectura.

## Costo

Instalado en servidor propio, lo básico es gratis: la [documentación de licencias](https://infisical.com/docs/self-hosting/ee) incluye usuarios, identidades, proyectos y entornos. Algunas funciones avanzadas, como roles a medida o registros de auditoría, pueden requerir licencia. La versión en la nube es gratis hasta 5 identidades; los [planes pagos](https://infisical.com/pricing) se cobran por identidad.

## Comandos útiles y problemas

| Situación | Qué hacer |
| --- | --- |
| Apagar sin perder datos | `docker compose stop` |
| Volver a prender | `./levantar.sh` |
| Borrar la demo con sus datos | `docker compose down -v && rm -f credencial.sh login-panel.txt` |
| `Falta la credencial del servidor` | Correr `. ./credencial.sh` en esa terminal |
| `all predefined address pools have been fully subnetted` | Docker no tiene rangos de red libres: definir una `subnet` fija en `docker-compose.yml` (este repo ya la trae) |

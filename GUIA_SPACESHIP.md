# Guía: Conectar `c:\laragon\www\cuida` a Spaceship (Subida Automática)

Con esta configuración, cada vez que hagas cambios aquí y ejecutes `git push`, **GitHub Actions** compilará la app de React, inyectará tus credenciales de MySQL de forma segura y subirá todo automáticamente a tu hosting en **Spaceship**.

---

## Paso 1: Crear la base de datos MySQL en Spaceship (cPanel)

1. Entra a tu cuenta de **Spaceship** → **Hosting Manager** → abre **cPanel**.
2. Ve a **MySQL Databases** (o **Manage My Databases**):
   - Crea una base de datos nueva (ej. `tuusuario_cuidafamilia`).
   - Crea un usuario MySQL nuevo con una contraseña segura (ej. `tuusuario_cuidauser`).
   - En **Add User to Database**, asigna ese usuario a la base de datos y marca **ALL PRIVILEGES**.
3. *(Opcional)* Abre **phpMyAdmin** en cPanel, selecciona tu base de datos nueva e importa el archivo `database.sql` (si no lo importas, la API PHP creará las 7 tablas automáticamente en la primera carga).

---

## Paso 2: Obtener tus datos FTP en Spaceship (cPanel)

1. En **cPanel**, abre **FTP Accounts**.
2. Crea una cuenta FTP (o usa la principal) apuntando a la carpeta de tu dominio (normalmente `public_html/` o `public_html/cuida/`).
3. Anota:
   - **FTP Server**: ej. `ftp.tudominio.com` (o la IP del servidor en Spaceship).
   - **Username**: ej. `deploy@tudominio.com`.
   - **Password**: la contraseña que elegiste.
   - **Directory**: `/` si la cuenta FTP ya apunta a `public_html/`, o `/public_html/` si apunta a la raíz de cPanel. *(Debe terminar en `/`)*

---

## Paso 3: Conectar esta carpeta a GitHub

1. Crea un repositorio nuevo (puede ser **Privado**) en [github.com/new](https://github.com/new), por ejemplo `cuidafamilia`.
2. Abre la terminal en `c:\laragon\www\cuida` y ejecuta:

```powershell
git init
git branch -M main
git add .
git commit -m "Conexion inicial a MySQL y deploy automatico a Spaceship"
git remote add origin https://github.com/TU_USUARIO/cuidafamilia.git
git push -u origin main
```

---

## Paso 4: Configurar los Secrets en GitHub

En tu repositorio de GitHub, ve a **Settings → Secrets and variables → Actions → New repository secret** y agrega estos **8 secrets**:

| Secret | Valor de ejemplo |
| :--- | :--- |
| `FTP_SERVER` | `ftp.tudominio.com` |
| `FTP_USERNAME` | `deploy@tudominio.com` |
| `FTP_PASSWORD` | `tu_clave_ftp` |
| `FTP_SERVER_DIR` | `/` (o `/public_html/` según la ruta raíz de tu usuario FTP) |
| `DB_HOST` | `localhost` |
| `DB_NAME` | `tuusuario_cuidafamilia` |
| `DB_USER` | `tuusuario_cuidauser` |
| `DB_PASS` | `tu_clave_mysql` |

---

## Paso 5: Subir cualquier cambio futuro en 1 comando

Cada vez que edites algo aquí en `c:\laragon\www\cuida`, solo ejecuta:

```powershell
git add .
git commit -m "Actualizacion"
git push
```

En ~40 segundos verás en la pestaña **Actions** de GitHub el check verde y tu web en Spaceship quedará actualizada automáticamente (sin borrar ni sobrescribir tu base de datos).

---

## Uso local en Laragon

1. Inicia **Laragon** (Apache + MySQL).
2. Crea la base de datos `cuidafamilia` en **HeidiSQL / phpMyAdmin** (en `api/config.php` ya quedó configurado `127.0.0.1`, usuario `root`, sin contraseña).
3. Para desarrollar con recarga instantánea:
   ```powershell
   npm run dev
   ```
4. O para probar la versión compilada directo en `http://cuida.test` o `http://localhost/cuida`:
   ```powershell
   npm run build
   ```

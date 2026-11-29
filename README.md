# WordQuest

App de vocabulario de inglés por carrera/área, con misiones, rachas y premios. Instalable (PWA) y funciona sin internet.

## Probarla
Necesita servirse por http(s) (el modo sin internet no funciona abriendo el archivo directo):

    python3 -m http.server 8000   # y abre http://localhost:8000

Se publica sola en GitHub Pages con cada cambio a `main` (Settings -> Pages -> Source: GitHub Actions).
Si cambias archivos, sube `VERSION` en `sw.js` para que los usuarios reciban la actualización.

## Agregar vocabulario
En `index.html`: `TOPICS` (temas y palabras) y `AREAS` (qué temas ve cada carrera/área).

## Activar cuentas (opcional)
Sin esto la app funciona igual, guardando todo en el dispositivo.
1. Crea un proyecto **nuevo** en https://console.firebase.google.com (no uses el de otras apps).
2. Authentication → Método de acceso: activa **Google** y **Correo/contraseña**; en Configuración agrega tu dominio a "Dominios autorizados".
3. Firestore Database → crea la base y en Reglas pon:

       rules_version = '2';
       service cloud.firestore {
         match /databases/{db}/documents {
           match /wordquest_users/{uid} {
             allow read, write: if request.auth != null && request.auth.uid == uid;
           }
         }
       }
4. Configuración del proyecto → Tus apps → Web: copia la config y pégala en `firebase-config.js`.

El progreso se guarda primero en el dispositivo y se sincroniza cuando hay internet (gana la copia más reciente).

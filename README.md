# Agro Market ULEAM — Versión 100% Firebase + JavaScript

## Pasos rápidos de configuración
1. Abre `public/js/firebase-config.js` y pega las credenciales de tu proyecto Firebase (`firebaseConfig`).
2. Abre `.firebaserc` y reemplaza `"TU-PROYECTO-ID-AQUI"` con tu ID de proyecto de Firebase.
3. Si no usas plan Blaze (tarjeta) en Firebase Storage, pega tu `CLOUD_NAME` y `UPLOAD_PRESET` de Cloudinary (gratis) en `public/js/firebase-config.js`.
4. En la terminal de VS Code:
   ```bash
   firebase deploy --only "firestore:rules"
   firebase serve --only hosting
   ```
5. Regístrate con tu correo `@uleam.edu.ec`, cambia tu campo `rol` a `"administrador"` en Firestore Console, recarga (`F5`), abre la consola del navegador (`F12`) y ejecuta:
   ```javascript
   cargarDatosIniciales()
   ```
6. Presiona **`Ctrl + Shift + A`** para abrir el Panel Administrador oculto.

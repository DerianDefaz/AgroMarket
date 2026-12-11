// ── 1. TUS CREDENCIALES DE FIREBASE ─────────────────────────────
// Pega aquí los valores de tu proyecto en Firebase Console → ⚙️ → Tus apps → Web
const firebaseConfig = {
  apiKey:            "PEGA_TU_API_KEY_AQUI",
  authDomain:        "TU-PROYECTO.firebaseapp.com",
  projectId:         "TU-PROYECTO-ID-AQUI",
  storageBucket:     "TU-PROYECTO.appspot.com",
  messagingSenderId: "000000000000",
  appId:             "1:000000000000:web:000000000000"
};

// ── 2. CONFIGURACIÓN DE IMÁGENES (CLOUDINARY GRATIS SIN TARJETA) ──
// Si usas Cloudinary (recomendado si tu Firebase es plan Spark gratuito):
// Regístrate gratis en cloudinary.com → Settings → Upload → Add upload preset (Unsigned)
const CLOUDINARY_CONFIG = {
  habilitado:   false, // Cambia a true cuando pongas tu cloudName y uploadPreset
  cloudName:    "TU_CLOUD_NAME",
  uploadPreset: "TU_UPLOAD_PRESET"
};

// ── 3. INICIALIZAR FIREBASE ───────────────────────────────────────
firebase.initializeApp(firebaseConfig);

const auth    = firebase.auth();
const db      = firebase.firestore();
const storage = firebase.storage();

// ── 4. CONSTANTES GLOBALES ────────────────────────────────────────
const DOMINIO_ULEAM = "@uleam.edu.ec";
const ADMIN_PRINCIPAL_EMAIL = "admin@uleam.edu.ec";



// 🔥 FIREBASE IMPORTS
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// ⚙️ TU CONFIG (PEGA LA TUYA AQUÍ)
// Import the functions you need from the SDKs you need
// import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBVtMftlIhEVzLIwuhisnZ_eoi0aLoym7o",
  authDomain: "barberia-javich.firebaseapp.com",
  projectId: "barberia-javich",
  storageBucket: "barberia-javich.firebasestorage.app",
  messagingSenderId: "40945210460",
  appId: "1:40945210460:web:a5d43918e76e532e664299"
};


import {
  getFirestore,
  collection,
  addDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
  deleteDoc,
  doc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";


// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let citaEditandoId = null;
const ADMIN_EMAILS = [
  "admin@barberiajavich.com",
  "javich@gmail.com"
];



console.log("Firebase app:", app);
console.log("Auth:", auth);




/* ===================== */
/* LOGIN */
/* ===================== */
const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", e => {
    e.preventDefault();

    const email = loginForm.querySelector("input[type='email']").value;
    const password = loginForm.querySelector("input[type='password']").value;

    signInWithEmailAndPassword(auth, email, password)
      .then(() => {
        window.location.href = "dashboard.html";
      })
      .catch(err => {
        alert("Error: " + err.message);
      });
  });
}

/* ===================== */
/* SIGN UP */
/* ===================== */
const signupForm = document.getElementById("signupForm");

if (signupForm) {
  signupForm.addEventListener("submit", e => {
    e.preventDefault();

    const email = signupForm.querySelector("input[type='email']").value;
    const password = signupForm.querySelector("input[type='password']").value;

    createUserWithEmailAndPassword(auth, email, password)
      .then(() => {
        alert("Cuenta creada correctamente");
        window.location.href = "index.html";
      })
      .catch(err => {
        alert("Error: " + err.message);
      });
  });
}

/* ===================== */
/* LOGOUT */
/* ===================== */
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    signOut(auth).then(() => {
      window.location.href = "index.html";
    });
  });
}

/* ===================== */
/* PROTECCIÓN DE RUTAS */
/* ===================== */
onAuthStateChanged(auth, user => {
  const isDashboard = window.location.pathname.includes("dashboard.html");

if (isDashboard && user) {
  if (esAdmin(user)) {
    document.getElementById("adminLabel").style.display = "block";
  }
  cargarCitas();
}
});

/* ===================== */
/* CREAR CITA */
/* ===================== */
const citaForm = document.getElementById("citaForm");

if (citaForm) {
  citaForm.addEventListener("submit", async e => {
    e.preventDefault();

    const inputs = citaForm.querySelectorAll("input, select");
    const cliente = inputs[0].value;
    const fecha = inputs[1].value;
    const hora = inputs[2].value;
    const servicio = inputs[3].value;

    const user = auth.currentUser;
    if (!user) return;

    try {
      if (citaEditandoId) {
        // ✏️ EDITAR
        await updateDoc(doc(db, "citas", citaEditandoId), {
          cliente,
          fecha,
          hora,
          servicio
        });

        citaEditandoId = null;
        citaForm.querySelector("button").textContent = "Crear cita";

      } else {
        // ➕ CREAR
        await addDoc(collection(db, "citas"), {
          cliente,
          clienteId: user.uid,
          clienteEmail: user.email,
          fecha,
          hora,
          servicio,
          creadoEn: serverTimestamp()
        });
      }

      citaForm.reset();
      cargarCitas();

    } catch (err) {
      alert(err.message);
    }
  });
}


/* ===================== */
/* CARGAR CITAS */
/* ===================== */
const listaCitas = document.getElementById("listaCitas");

async function cargarCitas() {
  if (!listaCitas) return;

  listaCitas.innerHTML = "";

  const user = auth.currentUser;
  if (!user) return;

  let q;

  if (esAdmin(user)) {
    // 👑 ADMIN → ve todas las citas
    q = query(collection(db, "citas"));
  } else {
    // 🙋 CLIENTE → solo las suyas
    q = query(
      collection(db, "citas"),
      where("clienteId", "==", user.uid)
    );
}

  const querySnapshot = await getDocs(q);

  querySnapshot.forEach(docSnap => {
    const data = docSnap.data();
    const citaId = docSnap.id;

    const li = document.createElement("li");
    li.innerHTML = `
  <strong>${data.cliente}</strong><br>
  ${data.fecha} — ${data.hora}<br>
  ${data.servicio}<br>
  <small>${data.clienteEmail}</small><br><br>

  <button class="btn-edit">Editar</button>
  <button class="btn-delete">Eliminar</button>
`;


    // ✏️ EDITAR
    li.querySelector(".btn-edit").addEventListener("click", () => {
      const inputs = citaForm.querySelectorAll("input, select");

      inputs[0].value = data.cliente;
      inputs[1].value = data.fecha;
      inputs[2].value = data.hora;
      inputs[3].value = data.servicio;

      citaEditandoId = citaId;
      citaForm.querySelector("button").textContent = "Guardar cambios";
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // 🗑️ ELIMINAR
    li.querySelector(".btn-delete").addEventListener("click", async () => {
      const confirmar = confirm("¿Eliminar esta cita?");
      if (!confirmar) return;

      await deleteDoc(doc(db, "citas", citaId));
      cargarCitas();
    });

    listaCitas.appendChild(li);
  });
}

function esAdmin(user) {
  return ADMIN_EMAILS.includes(user.email);
}

import { initializeApp } from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut
} from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc
} from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// STUDENT ELEMENTS
const loginForm = document.querySelector("#loginForm");
const identity = document.querySelector("#identity");
const studentName = document.querySelector("#studentName");
const password = document.querySelector("#password");
const message = document.querySelector("#message");

// HOST ELEMENTS
const hostDialog = document.querySelector("#hostDialog");
const openHostLogin = document.querySelector("#openHostLogin");
const closeHostLogin = document.querySelector("#closeHostLogin");
const hostLoginForm = document.querySelector("#hostLoginForm");
const hostEmail = document.querySelector("#hostEmail");
const hostPassword = document.querySelector("#hostPassword");
const hostMessage = document.querySelector("#hostMessage");

// OPEN AND CLOSE HOST LOGIN
openHostLogin.addEventListener("click", () => {
  hostDialog.showModal();
});

closeHostLogin.addEventListener("click", () => {
  hostDialog.close();
});

hostDialog.addEventListener("click", (event) => {
  if (event.target === hostDialog) {
    hostDialog.close();
  }
});

// STUDENT LOGIN
loginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  const button = loginForm.querySelector(".primary");

  button.disabled = true;
  message.textContent = "Signing in...";

  try {

    const vhNumber = identity.value.trim();

    const email =
      `${vhNumber.toLowerCase()}@vip.local`;

    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password.value
    );

    const profile = await getDoc(
      doc(db, "students", credential.user.uid)
    );

    if (!profile.exists()) {
      await signOut(auth);
      throw new Error(
        "Student profile not found. Please contact the host."
      );
    }

    const profileData = profile.data();

    message.textContent =
      `Welcome, ${profileData.name || studentName.value.trim()}!`;

    // Connect your student test page here.

  } catch (error) {

    message.textContent =
      error.message || "Unable to sign in.";

  } finally {

    button.disabled = false;

  }

});

// HOST LOGIN
hostLoginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  const button = hostLoginForm.querySelector(".primary");

  button.disabled = true;
  hostMessage.textContent = "Verifying host access...";

  try {

    const credential = await signInWithEmailAndPassword(
      auth,
      hostEmail.value.trim(),
      hostPassword.value
    );

    const token =
      await credential.user.getIdTokenResult(true);

    if (token.claims.host !== true) {

      await signOut(auth);

      throw new Error(
        "Access denied. This account is not authorised as a host."
      );

    }

    hostMessage.textContent = "Host login successful.";

    // Connect your host dashboard here.
    // Example after creating the dashboard:
    // window.location.href = "host-dashboard.html";

  } catch (error) {

    hostMessage.textContent =
      error.message || "Host login failed.";

  } finally {

    button.disabled = false;

  }

});

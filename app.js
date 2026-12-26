
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let mode = "student";

// HTML elements
const studentTab = document.querySelector("#studentTab");
const hostTab = document.querySelector("#hostTab");

const identity = document.querySelector("#identity");
const identityLabel = document.querySelector("#identityLabel");

const studentNameField = document.querySelector("#studentNameField");
const studentName = document.querySelector("#studentName");

const password = document.querySelector("#password");
const passwordLabel = document.querySelector('label[for="password"]');

const message = document.querySelector("#message");
const loginForm = document.querySelector("#loginForm");
const loginButton = loginForm.querySelector(".primary");

// Switch between Student and Host
function setMode(next) {

  mode = next;

  studentTab.classList.toggle("active", mode === "student");
  hostTab.classList.toggle("active", mode === "host");

  if (mode === "student") {

    identityLabel.textContent = "VH Number";
    identity.placeholder = "Enter your VH Number";
    identity.type = "text";

    studentNameField.style.display = "block";
    studentName.required = true;

    passwordLabel.textContent = "Test Passcode";
    loginButton.textContent = "Start Test";

  } else {

    identityLabel.textContent = "Host Email";
    identity.placeholder = "Enter your registered email";
    identity.type = "email";

    studentNameField.style.display = "none";
    studentName.required = false;

    passwordLabel.textContent = "Host Password";
    loginButton.textContent = "Host Login";

  }

  identity.value = "";
  studentName.value = "";
  password.value = "";
  message.textContent = "";
}

// Tab events
studentTab.addEventListener("click", () => setMode("student"));
hostTab.addEventListener("click", () => setMode("host"));

// Login
loginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  message.textContent = "Signing in...";
  loginButton.disabled = true;

  try {

    const raw = identity.value.trim();

    const email = mode === "student"
      ? `${raw.toLowerCase()}@vip.local`
      : raw;

    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password.value
    );

    if (mode === "student") {

      const profile = await getDoc(
        doc(db, "students", credential.user.uid)
      );

      if (!profile.exists()) {
        throw new Error(
          "Student profile was not found. Please contact the host."
        );
      }

      const profileName = profile.data().name || "Student";

      message.textContent = `Welcome, ${profileName}!`;

      // Continue to your existing student test flow here.

    } else {

      const token = await credential.user.getIdTokenResult(true);

      if (token.claims.host !== true) {

        await auth.signOut();

        throw new Error(
          "This account is not authorised as a host."
        );

      }

      message.textContent = "Host sign-in successful.";

      // Continue to your existing host dashboard flow here.

    }

  } catch (error) {

    message.textContent =
      error.message || "Unable to sign in. Please check your details.";

  } finally {

    loginButton.disabled = false;

  }

});

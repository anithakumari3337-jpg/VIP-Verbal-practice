import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let mode = "student";
const studentTab = document.querySelector("#studentTab");
const hostTab = document.querySelector("#hostTab");
const identity = document.querySelector("#identity");
const identityLabel = document.querySelector("#identityLabel");
const password = document.querySelector("#password");
const message = document.querySelector("#message");

function setMode(next) {
  mode = next;
  studentTab.classList.toggle("active", mode === "student");
  hostTab.classList.toggle("active", mode === "host");
  identityLabel.textContent = mode === "student" ? "VH Number" : "Host email";
  identity.placeholder = mode === "student" ? "Enter your VH Number" : "Enter your email";
}
studentTab.addEventListener("click", () => setMode("student"));
hostTab.addEventListener("click", () => setMode("host"));

document.querySelector("#loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "Signing in…";
  try {
    const raw = identity.value.trim();
    const email = mode === "student" ? `${raw.toLowerCase()}@vip.local` : raw;
    const credential = await signInWithEmailAndPassword(auth, email, password.value);
    if (mode === "student") {
      const profile = await getDoc(doc(db, "students", credential.user.uid));
      if (!profile.exists()) throw new Error("Student profile was not found. Please contact the host.");
      message.textContent = `Welcome, ${profile.data().name || "student"}!`;
    } else {
      const token = await credential.user.getIdTokenResult(true);
      if (token.claims.host !== true) {
        await auth.signOut();
        throw new Error("This account is not authorised as a host.");
      }
      message.textContent = "Host sign-in successful.";
    }
  } catch (error) {
    message.textContent = error.message || "Unable to sign in. Please check your details.";
  }
});

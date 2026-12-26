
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

// =====================================
// FIREBASE INITIALIZATION
// =====================================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

console.log("VIP Firebase Project:", app.options.projectId);

// =====================================
// PAGE ELEMENTS
// =====================================

const homePage = document.querySelector("#homePage");
const hostDashboard = document.querySelector("#hostDashboard");

// STUDENT ELEMENTS
const loginForm = document.querySelector("#loginForm");
const identity = document.querySelector("#identity");
const studentName = document.querySelector("#studentName");
const password = document.querySelector("#password");
const message = document.querySelector("#loginMessage");

// HOST ELEMENTS
const hostDialog = document.querySelector("#hostDialog");
const openHostLogin = document.querySelector("#openHostLogin");
const closeHostLogin = document.querySelector("#closeHostLogin");
const hostLoginForm = document.querySelector("#hostLoginForm");
const hostEmail = document.querySelector("#hostEmail");
const hostPassword = document.querySelector("#hostPassword");
const hostMessage = document.querySelector("#hostMessage");
const hostLogout = document.querySelector("#hostLogout");

// =====================================
// MOTIVATIONAL QUOTES
// =====================================

const motivationalQuotes = [
  "Success is the sum of small efforts repeated daily.",
  "Every mistake is a lesson. Every lesson is progress.",
  "Your confidence grows with every practice session.",
  "Great communication begins with consistent practice.",
  "Believe in yourself. Your improvement starts today.",
  "Learning never stops. Every day is a new opportunity.",
  "Practice today. Shine tomorrow.",
  "Small improvements lead to remarkable achievements.",
  "Your words have power. Learn to use them confidently.",
  "Do not fear mistakes. They are stepping stones to success.",
  "Every question you answer makes you a better learner.",
  "Consistency is the key to excellence."
];

let lastQuoteIndex = -1;

function changeMotivationalQuotes() {
  const quoteCards = document.querySelectorAll(".quote-card");

  if (quoteCards.length === 0) return;

  let newIndex;

  do {
    newIndex = Math.floor(
      Math.random() * motivationalQuotes.length
    );
  } while (
    motivationalQuotes.length > 1 &&
    newIndex === lastQuoteIndex
  );

  lastQuoteIndex = newIndex;

  const secondIndex =
    (newIndex + 1) % motivationalQuotes.length;

  const selectedQuotes = [
    motivationalQuotes[newIndex],
    motivationalQuotes[secondIndex]
  ];

  quoteCards.forEach((card, index) => {
    const paragraph = card.querySelector("p");

    if (paragraph) {
      paragraph.textContent = selectedQuotes[index];
    }
  });
}

// =====================================
// OPEN AND CLOSE HOST LOGIN
// =====================================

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

// =====================================
// STUDENT LOGIN
// =====================================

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

    changeMotivationalQuotes();

    // Student test functionality will be connected next.

  } catch (error) {
    console.error("Student login error:", error);

    message.textContent =
      error.message || "Unable to sign in.";

  } finally {
    button.disabled = false;
  }
});

// =====================================
// HOST LOGIN
// =====================================

hostLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = hostLoginForm.querySelector(".primary");

  button.disabled = true;
  hostMessage.textContent = "Verifying host access...";

  try {
    const email = hostEmail.value.trim();

    // TEMPORARY DIAGNOSTIC INFORMATION
    console.log("HOST EMAIL:", email);
    console.log("FIREBASE PROJECT:", app.options.projectId);
    console.log("AUTH DOMAIN:", app.options.authDomain);

    // FIREBASE AUTHENTICATION
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      hostPassword.value
    );

    console.log("HOST AUTHENTICATION SUCCESSFUL");

    // REFRESH TOKEN AND CHECK HOST PERMISSION
    const token =
      await credential.user.getIdTokenResult(true);

    console.log("HOST CLAIM:", token.claims.host);

    if (token.claims.host !== true) {
      await signOut(auth);

      throw new Error(
        "Access denied. This account is not authorised as a host."
      );
    }

    // OPEN HOST DASHBOARD
    hostMessage.textContent = "Host login successful.";

    hostDialog.close();

    homePage.hidden = true;
    hostDashboard.hidden = false;

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    hostLoginForm.reset();

  } catch (error) {
    console.error("Host login error:", error);

    hostMessage.textContent =
      error.message || "Host login failed.";

  } finally {
    button.disabled = false;
  }
});

// =====================================
// HOST LOGOUT
// =====================================

hostLogout.addEventListener("click", async () => {
  hostLogout.disabled = true;

  try {
    await signOut(auth);

    hostDashboard.hidden = true;
    homePage.hidden = false;

    hostMessage.textContent = "";
    hostLoginForm.reset();

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  } catch (error) {
    console.error("Host logout error:", error);

    alert("Logout failed. Please try again.");

  } finally {
    hostLogout.disabled = false;
  }
});

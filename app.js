
import { initializeApp } from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signInWithPopup,
  linkWithPopup,
  GoogleAuthProvider,
  signOut,
  unlink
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

const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  login_hint: "anithakumari3337@gmail.com"
});

console.log("VIP Firebase Project:", app.options.projectId);

// =====================================
// AUTHORISED HOST EMAIL
// =====================================

const AUTHORISED_HOST_EMAIL =
  "anithakumari3337@gmail.com";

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
const googleHostLogin = document.querySelector("#googleHostLogin");

const hostLinkForm = document.querySelector("#hostLinkForm");
const hostLinkEmail = document.querySelector("#hostLinkEmail");
const hostLinkPassword = document.querySelector("#hostLinkPassword");

const hostMessage = document.querySelector("#hostMessage");
const hostLinkMessage = document.querySelector("#hostLinkMessage");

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

  if (!quoteCards.length) return;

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

  const selectedQuotes = [
    motivationalQuotes[newIndex],
    motivationalQuotes[
      (newIndex + 1) % motivationalQuotes.length
    ]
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

  } catch (error) {
    console.error("Student login error:", error);

    message.textContent =
      error.message || "Unable to sign in.";

  } finally {
    button.disabled = false;
  }
});

// =====================================
// FIRST-TIME GOOGLE ACCOUNT CONNECTION
// =====================================

hostLinkForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = hostLinkForm.querySelector(
    "button[type='submit']"
  );

  button.disabled = true;

  hostLinkMessage.textContent =
    "Connecting your Google account...";

  try {
    const email = hostLinkEmail.value
      .trim()
      .toLowerCase();

    if (email !== AUTHORISED_HOST_EMAIL) {
      throw new Error(
        "Only the authorised Host email can be linked."
      );
    }

    // Sign in to the existing Host Firebase account.
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      hostLinkPassword.value
    );

    // Link Google to the same Firebase account.
    const result = await linkWithPopup(
      credential.user,
      googleProvider
    );

    const linkedEmail = result.user.providerData.find(
      provider => provider.providerId === "google.com"
    )?.email?.toLowerCase();

    if (linkedEmail !== email) {
      await unlink(result.user, "google.com");
      await signOut(auth);

      throw new Error(
        "Please select the authorised Google account: " + email
      );
    }

    await signOut(auth);

    hostLinkPassword.value = "";

    hostLinkMessage.textContent =
      "Google account connected successfully! You can now use Continue with Google.";

    console.log("Google account linked successfully.");

  } catch (error) {
    console.error("Google linking error:", error);

    hostLinkMessage.textContent =
      error.message || "Unable to connect Google account.";

  } finally {
    button.disabled = false;
  }
});

// =====================================
// GOOGLE HOST LOGIN
// =====================================

googleHostLogin.addEventListener("click", async () => {
  googleHostLogin.disabled = true;

  hostMessage.textContent =
    "Verifying Google account...";

  try {
    const result = await signInWithPopup(
      auth,
      googleProvider
    );

    const email = result.user.email?.toLowerCase();

    if (email !== AUTHORISED_HOST_EMAIL) {
      await signOut(auth);

      throw new Error(
        "Access denied. Please use the authorised Host Google account."
      );
    }

    // Verify Host permission.
    const token = await result.user.getIdTokenResult(true);

    if (token.claims.host !== true) {
      await signOut(auth);

      throw new Error(
        "Host permission not found. Please contact the administrator."
      );
    }

    hostDialog.close();

    homePage.hidden = true;
    hostDashboard.hidden = false;

    hostMessage.textContent = "";

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    console.log("Google Host Login successful.");

  } catch (error) {
    console.error("Google Host Login error:", error);

    hostMessage.textContent =
      error.message || "Google login failed.";

  } finally {
    googleHostLogin.disabled = false;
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

    hostLoginFormReset();

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  } catch (error) {
    console.error("Logout error:", error);

    alert("Logout failed. Please try again.");

  } finally {
    hostLogout.disabled = false;
  }
});

// =====================================
// RESET FIRST-TIME HOST SETUP FORM
// =====================================

function hostLoginFormReset() {
  hostLinkForm.reset();
}

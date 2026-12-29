
import { initializeApp } from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  signInWithPopup,
  signInWithCustomToken,
  signOut,
  GoogleAuthProvider
} from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp
} from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
  getFunctions,
  httpsCallable
} from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-functions.js";

import { firebaseConfig } from "./firebase-config.js";

// =====================================
// FIREBASE INITIALIZATION
// =====================================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app);

const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  login_hint: "anithakumari3337@gmail.com"
});

const verifyStudentLogin = httpsCallable(
  functions,
  "verifyStudentLogin"
);

const AUTHORISED_HOST_EMAIL =
  "anithakumari3337@gmail.com";

// =====================================
// PAGE ELEMENTS
// =====================================

const $ = id => document.getElementById(id);

const homePage = $("homePage");
const hostDashboard = $("hostDashboard");

const loginForm = $("loginForm");
const identity = $("identity");
const studentName = $("studentName");
const password = $("password");
const loginMessage = $("loginMessage");

const hostDialog = $("hostDialog");
const openHostLogin = $("openHostLogin");
const closeHostLogin = $("closeHostLogin");
const googleHostLogin = $("googleHostLogin");
const hostMessage = $("hostMessage");
const hostLogout = $("hostLogout");

const createTestForm = $("createTestForm");
const createTestMessage = $("createTestMessage");
const uploadQuestions = $("uploadQuestions");
const questionFile = $("questionFile");
const uploadMessage = $("uploadMessage");

let currentUser = null;
let currentTest = null;

// =====================================
// MESSAGES
// =====================================

function showMessage(element, text, success = false) {
  if (!element) return;

  element.textContent = text;
  element.style.color = success ? "#168044" : "#c0392b";
}

// =====================================
// HOST LOGIN WINDOW
// =====================================

openHostLogin.addEventListener("click", () => {
  hostDialog.showModal();
});

closeHostLogin.addEventListener("click", () => {
  hostDialog.close();
});

hostDialog.addEventListener("click", event => {
  if (event.target === hostDialog) {
    hostDialog.close();
  }
});

// =====================================
// STUDENT LOGIN
// =====================================

loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  const button = loginForm.querySelector(
    'button[type="submit"]'
  );

  button.disabled = true;
  showMessage(loginMessage, "Verifying student details...");

  try {
    const vhNumber = identity.value.trim().toUpperCase();
    const name = studentName.value.trim();
    const passcode = password.value.trim();

    if (!vhNumber || !name || !passcode) {
      throw new Error("Please enter all login details.");
    }

    // Server verifies VH number, name and test passcode.
    const result = await verifyStudentLogin({
      vhNumber,
      studentName: name,
      passcode
    });

    const data = result.data;

    if (!data || !data.customToken) {
      throw new Error("Student login verification failed.");
    }

    // Sign in using the secure token issued by the server.
    const credential = await signInWithCustomToken(
      auth,
      data.customToken
    );

    currentUser = credential.user;
    currentTest = data.testId || null;

    showMessage(
      loginMessage,
      `Welcome, ${data.studentName || name}!`,
      true
    );

    // Open the student test when a test interface is available.
    if (typeof window.openStudentTest === "function") {
      await window.openStudentTest(data);
    } else {
      showMessage(
        loginMessage,
        "Login successful. Student test interface needs to be connected.",
        true
      );
    }

  } catch (error) {
    console.error("Student login error:", error);

    showMessage(
      loginMessage,
      error.message || "Unable to log in. Please contact your trainer."
    );

  } finally {
    button.disabled = false;
  }
});

// =====================================
// GOOGLE HOST LOGIN
// =====================================

googleHostLogin.addEventListener("click", async () => {
  googleHostLogin.disabled = true;

  showMessage(hostMessage, "Checking host account...");

  try {
    const result = await signInWithPopup(
      auth,
      googleProvider
    );

    const user = result.user;

    if (user.email?.toLowerCase() !== AUTHORISED_HOST_EMAIL) {
      await signOut(auth);
      throw new Error("Access denied. Use your authorised Google account.");
    }

    const teacherDoc = await getDoc(
      doc(db, "teachers", user.uid)
    );

    if (
      !teacherDoc.exists() ||
      teacherDoc.data().active !== true
    ) {
      await signOut(auth);
      throw new Error("Teacher permission not found.");
    }

    currentUser = user;

    hostDialog.close();
    homePage.hidden = true;
    hostDashboard.hidden = false;

    showMessage(hostMessage, "");
    await loadTests();
    await loadResults();

    window.scrollTo({ top: 0, behavior: "smooth" });

  } catch (error) {
    console.error("Host login error:", error);

    showMessage(
      hostMessage,
      error.message || "Host login failed."
    );

  } finally {
    googleHostLogin.disabled = false;
  }
});

// =====================================
// CHECK HOST PERMISSION
// =====================================

async function requireTeacher() {
  const user = auth.currentUser;

  if (!user || user.email?.toLowerCase() !== AUTHORISED_HOST_EMAIL) {
    throw new Error("Please log in as the authorised teacher.");
  }

  const teacherDoc = await getDoc(
    doc(db, "teachers", user.uid)
  );

  if (
    !teacherDoc.exists() ||
    teacherDoc.data().active !== true
  ) {
    throw new Error("Teacher permission is not active.");
  }

  return user;
}

// =====================================
// CREATE TEST
// =====================================

createTestForm.addEventListener("submit", async event => {
  event.preventDefault();

  const button = createTestForm.querySelector(
    'button[type="submit"]'
  );

  button.disabled = true;

  showMessage(createTestMessage, "Creating test...");

  try {
    const user = await requireTeacher();

    const title = $("testTitle").value.trim();
    const passcode = $("testPasscode").value.trim();
    const duration = Number($("testDuration").value);

    if (!title || !passcode || duration < 1) {
      throw new Error("Enter valid test details.");
    }

    const testRef = await addDoc(
      collection(db, "tests"),
      {
        title,
        passcode,
        duration,
        published: false,
        createdBy: user.uid,
        createdAt: serverTimestamp()
      }
    );

    createTestForm.reset();

    showMessage(
      createTestMessage,
      `Test created successfully. ID: ${testRef.id}`,
      true
    );

    await loadTests();

  } catch (error) {
    console.error("Create test error:", error);
    showMessage(createTestMessage, error.message);

  } finally {
    button.disabled = false;
  }
});

// =====================================
// LOAD TESTS
// =====================================

async function loadTests() {
  const list = $("testList");
  if (!list) return;

  try {
    await requireTeacher();

    const snapshot = await getDocs(
      collection(db, "tests")
    );

    list.replaceChildren();

    if (snapshot.empty) {
      list.textContent = "No tests available yet.";
      return;
    }

    snapshot.forEach(item => {
      const test = item.data();

      const row = document.createElement("div");
      row.style.padding = "10px";
      row.style.borderBottom = "1px solid #ddd";

      const heading = document.createElement("strong");
      heading.textContent = test.title || "Untitled test";

      const status = document.createElement("p");
      status.textContent = test.published
        ? "Published"
        : "Draft";

      const id = document.createElement("small");
      id.textContent = `Test ID: ${item.id}`;

      row.append(heading, status, id);
      list.appendChild(row);
    });

  } catch (error) {
    console.error("Load tests error:", error);
    list.textContent = error.message;
  }
}

// =====================================
// BULK CSV QUESTION UPLOAD
// Expected columns: testId, question, ans1, ans2,
// ans3, explanation, difficulty, topic_name
// =====================================

uploadQuestions.addEventListener("click", async () => {
  uploadQuestions.disabled = true;

  try {
    await requireTeacher();

    const file = questionFile.files[0];

    if (!file) {
      throw new Error("Please select a CSV file.");
    }

    const text = await file.text();
    const rows = parseCSV(text);

    if (rows.length < 2) {
      throw new Error("The CSV file has no questions.");
    }

    const headers = rows[0].map(h => h.trim());

    const required = [
      "testId",
      "question",
      "ans1"
    ];

    for (const field of required) {
      if (!headers.includes(field)) {
        throw new Error(`Missing CSV column: ${field}`);
      }
    }

    const records = rows.slice(1)
      .filter(row => row.some(value => value.trim()));

    for (const row of records) {
      const item = Object.fromEntries(
        headers.map((header, index) => [
          header,
          row[index] || ""
        ])
      );

      if (!item.testId || !item.question || !item.ans1) {
        throw new Error("A question is missing required data.");
      }

      const testRef = doc(db, "tests", item.testId);
      const testSnap = await getDoc(testRef);

      if (!testSnap.exists()) {
        throw new Error(`Test not found: ${item.testId}`);
      }

      if (testSnap.data().published === true) {
        throw new Error("Cannot upload questions to a published test.");
      }

      await addDoc(collection(db, "questionBank"), {
        ...item,
        testId: item.testId,
        createdAt: serverTimestamp()
      });
    }

    showMessage(
      uploadMessage,
      `${records.length} questions uploaded successfully.`,
      true
    );

    questionFile.value = "";

  } catch (error) {
    console.error("CSV upload error:", error);
    showMessage(uploadMessage, error.message);

  } finally {
    uploadQuestions.disabled = false;
  }
});

// =====================================
// CSV PARSER
// =====================================

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && quoted && next === '"') {
      cell += '"';
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i++;

      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell);
  rows.push(row);

  return rows;
}

// =====================================
// STUDENT RESULTS
// =====================================

async function loadResults() {
  const container = $("studentResults");
  if (!container) return;

  try {
    await requireTeacher();

    const snapshot = await getDocs(
      collection(db, "responses")
    );

    container.replaceChildren();

    if (snapshot.empty) {
      container.textContent = "No student responses available yet.";
      return;
    }

    snapshot.forEach(item => {
      const response = item.data();

      const row = document.createElement("div");
      row.style.padding = "10px";
      row.style.borderBottom = "1px solid #ddd";

      const name = document.createElement("strong");
      name.textContent = response.studentName ||
        response.studentId || "Student";

      const test = document.createElement("p");
      test.textContent = `Test: ${response.testId || "Unknown"}`;

      const score = document.createElement("p");
      score.textContent =
        `Score: ${response.score ?? "Not evaluated"}`;

      row.append(name, test, score);
      container.appendChild(row);
    });

  } catch (error) {
    console.error("Results error:", error);
    container.textContent = error.message;
  }
}

// =====================================
// HOST LOGOUT
// =====================================

hostLogout.addEventListener("click", async () => {
  hostLogout.disabled = true;

  try {
    await signOut(auth);

    currentUser = null;
    currentTest = null;

    hostDashboard.hidden = true;
    homePage.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });

  } catch (error) {
    console.error("Logout error:", error);
    alert("Logout failed. Please try again.");

  } finally {
    hostLogout.disabled = false;
  }
});

// =====================================
// INITIAL PAGE SETUP
// =====================================

console.log(
  "VIP Verbal Assessment initialized:",
  app.options.projectId
);

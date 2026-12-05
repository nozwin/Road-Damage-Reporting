/* =====================================================
   ROAD DAMAGE REPORTING SYSTEM - script.js
   Parts:  1. Data   2. Pages & Menu   3. Register/Login
           4. Report damage   5. Show reports   6. Admin
   ===================================================== */


/* ---------- 1. DATA ---------- */
// Get saved data from the browser. If nothing is saved, use the default value after ||
var users = JSON.parse(localStorage.getItem("users")) ||
            [{ name: "Admin", email: "admin@city.gov", password: "admin123", role: "admin" }];
var reports = JSON.parse(localStorage.getItem("reports")) || [];
var alertsList = JSON.parse(localStorage.getItem("alerts")) || [];
var currentUser = JSON.parse(localStorage.getItem("currentUser")) || null;

var photo = "";   // stores the chosen photo

// Save all data into the browser
function saveData() {
  localStorage.setItem("users", JSON.stringify(users));
  localStorage.setItem("reports", JSON.stringify(reports));
  localStorage.setItem("alerts", JSON.stringify(alertsList));
  localStorage.setItem("currentUser", JSON.stringify(currentUser));
}


/* ---------- 2. PAGES AND MENU ---------- */
// Show one page and hide all other pages
function showPage(pageId) {
  var pages = document.getElementsByClassName("page");
  for (var i = 0; i < pages.length; i++) {
    pages[i].style.display = "none";
  }
  document.getElementById(pageId).style.display = "block";

  // Fill the page with data when it opens
  if (pageId == "pHome")   { document.getElementById("totalCount").innerHTML = reports.length; }
  if (pageId == "pMine")   { showMyReports(); }
  if (pageId == "pAdmin")  { showAdmin(); }
  if (pageId == "pAlerts") { showAlerts(); }
}

// Show only the menu buttons that make sense for the person
function updateMenu() {
  var loggedIn = (currentUser != null);
  var isAdmin = loggedIn && currentUser.role == "admin";

  document.getElementById("nLogin").style.display    = loggedIn ? "none" : "inline";
  document.getElementById("nRegister").style.display = loggedIn ? "none" : "inline";
  document.getElementById("nLogout").style.display   = loggedIn ? "inline" : "none";
  document.getElementById("nReport").style.display   = (loggedIn && !isAdmin) ? "inline" : "none";
  document.getElementById("nMine").style.display     = (loggedIn && !isAdmin) ? "inline" : "none";
  document.getElementById("nAdmin").style.display    = isAdmin ? "inline" : "none";
  document.getElementById("nAlerts").style.display   = loggedIn ? "inline" : "none";
}


/* ---------- 3. REGISTER, LOGIN, LOGOUT ---------- */
function register() {
  var name = document.getElementById("regName").value;
  var email = document.getElementById("regEmail").value;
  var password = document.getElementById("regPass").value;

  // Check that nothing is empty
  if (name == "" || email == "" || password == "") {
    alert("Please fill all fields");
    return;
  }
  // Check that the email is not already used
  for (var i = 0; i < users.length; i++) {
    if (users[i].email == email) {
      alert("Email already registered");
      return;
    }
  }
  users.push({ name: name, email: email, password: password, role: "user" });
  saveData();
  alert("Registered successfully. Please login.");
  showPage("pLogin");
}

function login() {
  var email = document.getElementById("loginEmail").value;
  var password = document.getElementById("loginPass").value;

  // Look through all users for a matching email and password
  for (var i = 0; i < users.length; i++) {
    if (users[i].email == email && users[i].password == password) {
      currentUser = users[i];
      saveData();
      updateMenu();
      if (currentUser.role == "admin") { showPage("pAdmin"); }
      else { showPage("pMine"); }
      return;
    }
  }
  alert("Wrong email or password");
}

function logout() {
  currentUser = null;
  saveData();
  updateMenu();
  showPage("pHome");
}


/* ---------- 4. REPORT DAMAGE ---------- */
// Read the chosen photo and show a small preview
function readPhoto() {
  var file = document.getElementById("repPhoto").files[0];
  if (file.size > 300000) {
    alert("Photo is too big. Choose a photo smaller than 300 KB.");
    document.getElementById("repPhoto").value = "";
    return;
  }
  var reader = new FileReader();
  reader.onload = function () {
    photo = reader.result;                                  // photo as text
    document.getElementById("preview").src = photo;
  };
  reader.readAsDataURL(file);
}

// Get the GPS location of the user
function getLocation() {
  navigator.geolocation.getCurrentPosition(
    function (position) {
      document.getElementById("repLocation").value =
        position.coords.latitude + ", " + position.coords.longitude;
    },
    function () { alert("Could not get location. Please type it."); }
  );
}

function submitReport() {
  var desc = document.getElementById("repDesc").value;
  var location = document.getElementById("repLocation").value;
  if (desc == "" || location == "") {
    alert("Please enter description and location");
    return;
  }

  // Create one report (an object) and add it to the reports list
  var report = {
    id: reports.length + 1,
    owner: currentUser.email,
    type: document.getElementById("repType").value,
    desc: desc,
    location: location,
    photo: photo,
    status: "Pending",      // new reports start as Pending
    priority: "Low",
    team: "Not assigned"
  };
  reports.push(report);
  alertsList.push({ to: currentUser.email, msg: "Report #" + report.id + " submitted." });
  alertsList.push({ to: "admin", msg: "New report #" + report.id + " received." });
  saveData();

  // Clear the form
  document.getElementById("repDesc").value = "";
  document.getElementById("repLocation").value = "";
  document.getElementById("preview").src = "";
  photo = "";
  alert("Report submitted!");
  showPage("pMine");
}


/* ---------- 5. SHOW REPORTS ---------- */
// Makes the HTML for one report
function reportBox(r) {
  var html = "<div class='box'>";
  html += "<b>#" + r.id + " - " + r.type + "</b><br>";
  html += r.desc + "<br>";
  html += "Location: " + r.location + "<br>";
  html += "Status: <b class='" + r.status.replace(" ", "") + "'>" + r.status + "</b><br>";
  html += "Priority: " + r.priority + " | Team: " + r.team + "<br>";
  if (r.photo != "") { html += "<img src='" + r.photo + "'>"; }
  return html;   // the box is closed later (so admin can add more inside)
}

// My Reports page: only reports of the logged-in user
function showMyReports() {
  var html = "";
  for (var i = 0; i < reports.length; i++) {
    if (reports[i].owner == currentUser.email) {
      html += reportBox(reports[i]) + "</div>";
    }
  }
  if (html == "") { html = "<div class='box'>No reports yet.</div>"; }
  document.getElementById("myList").innerHTML = html;
}

// Notifications page
function showAlerts() {
  var who = (currentUser.role == "admin") ? "admin" : currentUser.email;
  var html = "";
  for (var i = alertsList.length - 1; i >= 0; i--) {       // newest first
    if (alertsList[i].to == who) {
      html += "<div class='box'>" + alertsList[i].msg + "</div>";
    }
  }
  if (html == "") { html = "<div class='box'>No notifications.</div>"; }
  document.getElementById("alertList").innerHTML = html;
}


/* ---------- 6. ADMIN PANEL ---------- */
// Helper: makes a dropdown with a list of options
function makeDropdown(id, list, selected) {
  var html = "<select id='" + id + "'>";
  for (var i = 0; i < list.length; i++) {
    var sel = (list[i] == selected) ? " selected" : "";
    html += "<option" + sel + ">" + list[i] + "</option>";
  }
  return html + "</select>";
}

function showAdmin() {
  // Count reports by status
  var pending = 0, working = 0, resolved = 0;
  for (var i = 0; i < reports.length; i++) {
    if (reports[i].status == "Pending") { pending++; }
    else if (reports[i].status == "Resolved") { resolved++; }
    else { working++; }
  }
  document.getElementById("stats").innerHTML =
    "Total: " + reports.length + " | Pending: " + pending +
    " | In Progress: " + working + " | Resolved: " + resolved;

  // Show every report with edit controls
  var html = "";
  for (var j = 0; j < reports.length; j++) {
    var r = reports[j];
    html += reportBox(r);
    html += "<hr>Status: " + makeDropdown("st" + j, ["Pending", "In Progress", "Resolved"], r.status);
    html += "Priority: " + makeDropdown("pr" + j, ["Low", "Medium", "High"], r.priority);
    html += "Assign team: " + makeDropdown("tm" + j, ["Not assigned", "Team A", "Team B", "Team C"], r.team);
    html += "<button onclick='updateReport(" + j + ")'>Save</button></div>";
  }
  if (html == "") { html = "<div class='box'>No reports yet.</div>"; }
  document.getElementById("adminList").innerHTML = html;
}

// Save the admin's changes for report number j
function updateReport(j) {
  reports[j].status   = document.getElementById("st" + j).value;
  reports[j].priority = document.getElementById("pr" + j).value;
  reports[j].team     = document.getElementById("tm" + j).value;

  // Notify the citizen
  alertsList.push({ to: reports[j].owner,
    msg: "Report #" + reports[j].id + " is now " + reports[j].status + "." });
  saveData();
  alert("Updated!");
  showAdmin();
}


/* ---------- START: runs when the page opens ---------- */
updateMenu();
showPage("pHome");

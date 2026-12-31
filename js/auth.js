// ========================================
// NERIMETLA VILLAGE - SUPABASE AUTHENTICATION
// ========================================

// HTML elements
const entryForm = document.getElementById("entry");
const gateScreen = document.getElementById("gate");
const villageScreen = document.getElementById("site");
const adminScreen = document.getElementById("admin");
const messageElement = document.getElementById("msg");


// ========================================
// COMMON FUNCTIONS
// ========================================

function showMessage(message, isError = false) {
    if (messageElement) {
        messageElement.textContent = message;
        messageElement.style.color = isError ? "red" : "green";
    }
}

function showLoginScreen() {
    if (gateScreen) gateScreen.hidden = false;
    if (villageScreen) villageScreen.hidden = true;
    if (adminScreen) adminScreen.hidden = true;
}

function showVillagerScreen() {
    if (gateScreen) gateScreen.hidden = true;
    if (villageScreen) villageScreen.hidden = false;
    if (adminScreen) adminScreen.hidden = true;
}

function showAdminScreen() {
    if (gateScreen) gateScreen.hidden = true;
    if (villageScreen) villageScreen.hidden = true;
    if (adminScreen) adminScreen.hidden = false;
}


// ========================================
// REGISTER USER - EMAIL OR MOBILE
// ========================================

async function registerUser(identifier, password, fullName = "") {

    const value = identifier.trim();
    const isEmail = value.includes("@");

    if (!isEmail && !/^\+[1-9]\d{7,14}$/.test(value)) {
        showMessage(
            "Enter your mobile number with country code. Example: +919876543210",
            true
        );
        return;
    }

    const credentials = {
        password: password,
        options: {
            data: {
                full_name: fullName.trim()
            }
        }
    };

    if (isEmail) {
        credentials.email = value;
        credentials.options.emailRedirectTo =
            window.location.origin + window.location.pathname;
    } else {
        credentials.phone = value;
    }

    try {
        const { data, error } =
            await supabaseClient.auth.signUp(credentials);

        if (error) throw error;

        if (isEmail) {

            showMessage(
                "Registration successful! Please check your email and verify your account."
            );

        } else {

            showMessage("OTP sent to your mobile number.");

            // Ask for the OTP sent by Supabase
            const otp = prompt("Enter the OTP sent to your mobile number:");

            if (!otp) {
                showMessage("OTP verification is pending.");
                return data;
            }

            await verifyMobileOTP(value, otp);
        }

        return data;

    } catch (error) {
        console.error("Registration error:", error);
        showMessage(error.message, true);
    }
}


// ========================================
// VERIFY MOBILE OTP
// ========================================

async function verifyMobileOTP(phone, otp) {

    try {
        const { data, error } =
            await supabaseClient.auth.verifyOtp({
                phone: phone.trim(),
                token: otp.trim(),
                type: "sms"
            });

        if (error) throw error;

        showMessage("Mobile number verified successfully!");

        await loadUserProfile();

        return data;

    } catch (error) {
        console.error("OTP verification error:", error);
        showMessage(error.message, true);
    }
}


// ========================================
// LOGIN - EMAIL OR MOBILE
// ========================================

async function loginUser(identifier, password) {

    const value = identifier.trim();
    const isEmail = value.includes("@");

    if (!isEmail && !/^\+[1-9]\d{7,14}$/.test(value)) {
        showMessage(
            "Enter your mobile number with country code. Example: +919876543210",
            true
        );
        return;
    }

    const credentials = isEmail
        ? { email: value, password: password }
        : { phone: value, password: password };

    try {
        const { data, error } =
            await supabaseClient.auth.signInWithPassword(credentials);

        if (error) throw error;

        await loadUserProfile();

        return data;

    } catch (error) {
        console.error("Login error:", error);
        showMessage(error.message, true);
    }
}


// ========================================
// LOAD USER PROFILE AND CHECK APPROVAL
// ========================================

async function loadUserProfile() {

    try {
        const {
            data: { user },
            error: userError
        } = await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!user) {
            showLoginScreen();
            return;
        }

        const { data: profile, error } = await supabaseClient
            .from("profiles")
            .select("id, full_name, role, is_approved")
            .eq("id", user.id)
            .maybeSingle();

        if (error) throw error;

        if (!profile) {
            await supabaseClient.auth.signOut();

            showLoginScreen();

            showMessage(
                "Your profile was not created. Please contact the administrator.",
                true
            );

            return;
        }

        if (!profile.is_approved) {

            await supabaseClient.auth.signOut();

            showLoginScreen();

            showMessage(
                "Your account is not approved yet. Please complete verification or contact the administrator.",
                true
            );

            return;
        }

        console.log("Logged-in profile:", profile);

        // Show the appropriate website section
        if (profile.role === "admin") {

            showVillagerScreen();

            const adminButton = document.getElementById("toadmin");

            if (adminButton) {
                adminButton.hidden = false;
            }

            console.log("Admin access granted.");

        } else {

            showVillagerScreen();

            const adminButton = document.getElementById("toadmin");

            if (adminButton) {
                adminButton.hidden = true;
            }

            console.log("Villager access granted.");
        }

        return profile;

    } catch (error) {
        console.error("Profile loading error:", error);
        showMessage(error.message, true);
    }
}


// ========================================
// LOGIN / SIGNUP FORM SUBMISSION
// ========================================

if (entryForm) {

    entryForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const submitButton = event.submitter;
        const action = submitButton?.value;

        const identifier =
            entryForm.elements.contact.value.trim();

        const password =
            entryForm.elements.password.value;

        const fullName =
            entryForm.elements.fullname.value.trim();

        if (!identifier || !password) {
            showMessage("Please enter your email/mobile and password.", true);
            return;
        }

        const buttons = entryForm.querySelectorAll("button");

        buttons.forEach(button => button.disabled = true);

        try {

            if (action === "signup") {

                await registerUser(
                    identifier,
                    password,
                    fullName
                );

            } else if (action === "login") {

                await loginUser(
                    identifier,
                    password
                );

            } else {

                showMessage("Please select Login or Create Account.", true);
            }

        } finally {

            buttons.forEach(button => button.disabled = false);
        }
    });
}


// ========================================
// ADMIN NAVIGATION
// ========================================

const adminButton = document.getElementById("toadmin");
const backButton = document.getElementById("back");

if (adminButton) {
    adminButton.addEventListener("click", async function () {

        const { data: { user } } =
            await supabaseClient.auth.getUser();

        if (!user) {
            showLoginScreen();
            return;
        }

        const { data: profile, error } = await supabaseClient
            .from("profiles")
            .select("role, is_approved")
            .eq("id", user.id)
            .maybeSingle();

        if (error || !profile ||
            profile.role !== "admin" ||
            !profile.is_approved) {

            showMessage("Admin access is not permitted.", true);
            return;
        }

        showAdminScreen();
        await loadAllComplaints();
    });
}

if (backButton) {
    backButton.addEventListener("click", function () {
        showVillagerScreen();
    });
}


// ========================================
// LOGOUT
// ========================================

async function logoutUser() {

    try {
        const { error } = await supabaseClient.auth.signOut();

        if (error) throw error;

        showLoginScreen();

        if (entryForm) entryForm.reset();

        showMessage("You have successfully logged out.");

    } catch (error) {
        console.error("Logout error:", error);
        showMessage(error.message, true);
    }
}

// Attach logout to common logout button IDs, if present.
["logout", "logoutBtn", "logout-button"].forEach(id => {
    const button = document.getElementById(id);

    if (button) {
        button.addEventListener("click", logoutUser);
    }
});


// ========================================
// RESTORE EXISTING LOGIN SESSION
// ========================================

document.addEventListener("DOMContentLoaded", async function () {

    showLoginScreen();

    const { data, error } =
        await supabaseClient.auth.getSession();

    if (error) {
        console.error("Session error:", error);
        return;
    }

    if (data.session) {
        await loadUserProfile();
    }
});


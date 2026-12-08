const nativeFetch = window.fetch.bind(window);
const loginForm = document.getElementById("login-form");
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

function escapeHtml(value) {
    return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

if (loginForm) {
    let signupMode = false;
    const title = document.getElementById("auth-title");
    const description = document.getElementById("auth-description");
    const kicker = document.getElementById("auth-kicker");
    const emailField = document.getElementById("email-field");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const submitButton = document.getElementById("auth-submit");
    const modeToggle = document.getElementById("auth-mode-toggle");
    const modePrompt = document.getElementById("auth-mode-prompt");
    const modeAction = document.getElementById("auth-mode-action");
    const result = document.getElementById("result");
    const consent = document.getElementById("auth-consent");
    const consentInput = document.getElementById("terms-consent");

    function setSignupMode(enabled) {
        signupMode = enabled;
        title.textContent = signupMode ? "Join your community." : "Good to see you.";
        description.textContent = signupMode
            ? "Create an account to share stories and take part."
            : "Log in to reconnect with your community.";
        kicker.lastChild.textContent = signupMode ? " JOIN CHORWET" : " WELCOME BACK";
        emailField.hidden = !signupMode;
        emailInput.required = signupMode;
        consent.hidden = !signupMode;
        consentInput.required = signupMode;
        passwordInput.autocomplete = signupMode ? "new-password" : "current-password";
        passwordInput.placeholder = signupMode ? "At least 12 characters" : "Your password";
        submitButton.firstChild.textContent = signupMode ? "Create account " : "Log in ";
        modePrompt.textContent = signupMode ? "Already a member?" : "New to Chorwet?";
        modeAction.textContent = signupMode ? "Log in" : "Create an account";
        result.textContent = "";
        result.className = "auth-result";
    }

    modeToggle.addEventListener("click", () => {
        setSignupMode(!signupMode);
        document.getElementById("username").focus();
    });

    if (window.location.hash === "#join") setSignupMode(true);

    loginForm.addEventListener("submit", async event => {
        event.preventDefault();
        result.textContent = "";
        result.className = "auth-result";
        submitButton.disabled = true;
        submitButton.firstChild.textContent = signupMode ? "Creating account..." : "Signing in...";

        const username = document.getElementById("username").value.trim();
        const password = passwordInput.value;
        const payload = signupMode
            ? {
                username,
                email: emailInput.value.trim(),
                password,
                termsAccepted: consentInput.checked
            }
            : { identifier: username, password };

        try {
            const response = await nativeFetch(signupMode ? "/api/register" : "/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Please check your details and try again.");
            result.textContent = signupMode ? "Welcome to Chorwet. Taking you to your community..." : "You’re signed in. Taking you to your community...";
            result.className = "auth-result success";
            window.location.href = "/dashboard";
        } catch (error) {
            result.textContent = error.message || "Unable to reach the server. Please try again.";
        } finally {
            submitButton.disabled = false;
            submitButton.firstChild.textContent = signupMode ? "Create account " : "Log in ";
        }
    });
} else {
    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            const open = navLinks.classList.toggle("open");
            menuToggle.setAttribute("aria-expanded", String(open));
            menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        });
        navLinks.addEventListener("click", event => {
            if (!event.target.closest("a")) return;
            navLinks.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open menu");
        });
    }

    async function loadHomeContent() {
        const circlesContainer = document.getElementById("home-circles");
        const postsContainer = document.getElementById("latest-posts");
        const results = await Promise.allSettled([
            nativeFetch("/api/circles").then(response => response.json()),
            nativeFetch("/api/stats").then(response => response.json()),
            nativeFetch("/api/posts").then(response => response.json())
        ]);

        if (results[0].status === "fulfilled" && results[0].value.success) {
            circlesContainer.innerHTML = results[0].value.circles.map((circle, index) => `
                <article class="circle-card circle-tone-${index % 3}">
                    <span class="circle-number">0${index + 1} / COMMUNITY CIRCLE</span>
                    <h3>${escapeHtml(circle.name)}</h3>
                    <p>${escapeHtml(circle.description)}</p>
                    <a href="/login.html#join">Find out more <span aria-hidden="true">→</span></a>
                </article>`).join("");
        } else {
            circlesContainer.innerHTML = '<p class="empty-note">Community circles will appear here soon.</p>';
        }

        if (results[1].status === "fulfilled" && results[1].value.success) {
            const stats = results[1].value.stats;
            document.getElementById("member-count").textContent = Number(stats.members).toLocaleString();
            document.getElementById("ideas-count").textContent = Number(stats.stories_shared).toLocaleString();
        }

        if (results[2].status === "fulfilled" && results[2].value.success) {
            const posts = results[2].value.posts.slice(0, 3);
            postsContainer.innerHTML = posts.length
                ? posts.map(post => `
                    <article class="latest-card">
                        <p class="post-byline">Shared by ${escapeHtml(post.username)} <span>·</span> ${escapeHtml(post.created_at)}</p>
                        <p class="post-copy">${escapeHtml(post.content || "Shared a community photo or video.")}</p>
                        <a href="/login.html">Join this conversation <span aria-hidden="true">→</span></a>
                    </article>`).join("")
                : '<p class="empty-note">Be one of the first to share something with your community.</p>';
        } else {
            postsContainer.innerHTML = '<p class="empty-note">Community stories are temporarily unavailable.</p>';
        }
    }

    loadHomeContent();
}

let currentUser = null;
let csrfToken = null;
const nativeFetch = window.fetch.bind(window);

function escapeHtml(value) {
    return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

async function getCsrfToken() {
    if (csrfToken) return csrfToken;
    const response = await nativeFetch("/api/csrf");
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "Could not start a secure session.");
    csrfToken = data.csrfToken;
    return csrfToken;
}

async function api(url, options = {}) {
    const headers = new Headers(options.headers || {});
    const method = String(options.method || "GET").toUpperCase();
    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
        headers.set("X-CSRF-Token", await getCsrfToken());
    }
    const response = await nativeFetch(url, { ...options, headers });
    const data = await response.json();
    if (!response.ok) {
        const error = new Error(data.message || "The request could not be completed.");
        error.status = response.status;
        throw error;
    }
    return data;
}

function showAlert(message, isError = false) {
    const alert = document.getElementById("dashboard-alert");
    alert.textContent = message;
    alert.classList.toggle("error", isError);
    alert.classList.add("visible");
    window.clearTimeout(showAlert.timeout);
    showAlert.timeout = window.setTimeout(() => alert.classList.remove("visible"), 5000);
}

function formatDate(value) {
    const date = new Date(value.replace(" ", "T"));
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function renderPosts(posts) {
    const feed = document.getElementById("feed-list");
    feed.innerHTML = posts.length ? posts.map(post => {
        const mediaUrl = typeof post.media_url === "string" && /^\/uploads\/[A-Za-z0-9._-]+$/.test(post.media_url)
            ? post.media_url
            : "";
        const media = mediaUrl && post.media_type?.startsWith("video/")
            ? `<video class="post-media" controls preload="metadata" src="${escapeHtml(mediaUrl)}"></video>`
            : mediaUrl
                ? `<img class="post-media" src="${escapeHtml(mediaUrl)}" alt="Photo shared by ${escapeHtml(post.username)}" loading="lazy">`
                : "";
        return `<article class="feed-card panel">
            <div class="feed-author"><span class="user-avatar small">${escapeHtml(post.username.slice(0, 1).toUpperCase())}</span>
                <div><strong>${escapeHtml(post.username)}</strong><time>${escapeHtml(formatDate(post.created_at))}</time></div>
            </div>
            ${post.content ? `<p class="feed-copy">${escapeHtml(post.content)}</p>` : ""}
            ${media}
        </article>`;
    }).join("") : '<p class="empty-note panel">No posts yet. Share the first story with your community.</p>';
}

async function loadPosts() {
    const data = await api("/api/posts");
    renderPosts(data.posts);
}

async function loadEvents() {
    const data = await api("/api/events");
    const container = document.getElementById("event-list");
    container.innerHTML = data.events.length ? data.events.map(event => `
        <article class="event-card panel">
            <div class="event-date"><span>${escapeHtml(formatDate(event.event_date))}</span><b>${escapeHtml(event.category)}</b></div>
            <div class="event-details"><h3>${escapeHtml(event.title)}</h3><p>${escapeHtml(event.description)}</p><span>⌖ ${escapeHtml(event.location)} · ${Number(event.attendees)} attending</span></div>
            <button class="button ${event.attending ? "button-outline" : "button-dark"}" type="button" data-rsvp="${Number(event.id)}">${event.attending ? "Cancel RSVP" : "I’ll be there"}</button>
        </article>`).join("") : '<p class="empty-note panel">No upcoming gatherings yet. Suggest one below.</p>';
}

async function loadCulture() {
    const [culture, announcements] = await Promise.all([
        api("/api/culture"),
        api("/api/announcements")
    ]);
    document.getElementById("culture-grid").innerHTML = culture.stories.map((story, index) => `
        <article class="culture-card culture-tone-${index % 4}">
            <span>${escapeHtml(story.category)}</span><h3>${escapeHtml(story.title)}</h3><p>${escapeHtml(story.description)}</p>
        </article>`).join("");
    const announcementContainer = document.getElementById("announcements-list");
    announcementContainer.innerHTML = announcements.announcements.length
        ? announcements.announcements.map(item => `<article class="announcement">
            <span>${escapeHtml(item.category)} · ${escapeHtml(formatDate(item.published_at))}</span>
            <h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.content)}</p>
        </article>`).join("")
        : '<p class="empty-note">No community notes at the moment.</p>';
}

function renderPeople(containerId, people, showFollow) {
    const container = document.getElementById(containerId);
    container.innerHTML = people.length ? people.map(person => `
        <article class="person-card panel">
            <span class="user-avatar small">${escapeHtml(person.username.slice(0, 1).toUpperCase())}</span>
            <strong>${escapeHtml(person.username)}</strong>
            ${showFollow ? `<button type="button" class="button button-outline" data-follow="${Number(person.id)}">Follow</button>` : ""}
        </article>`).join("") : '<p class="empty-note">No one here just yet.</p>';
}

async function loadPeople() {
    const data = await api("/api/network");
    renderPeople("following-list", data.following, false);
    renderPeople("suggestions-list", data.suggestions, true);
}

async function loadProfile() {
    const data = await api(`/api/profile/${currentUser.id}`);
    const profile = data.profile;
    document.getElementById("profile-avatar").textContent = profile.display_name.slice(0, 1).toUpperCase();
    document.getElementById("profile-display-name").textContent = profile.display_name;
    document.getElementById("profile-username").textContent = `@${profile.username}`;
    document.getElementById("profile-bio-preview").textContent = profile.bio || "Add a little introduction about yourself.";
    document.getElementById("profile-name-input").value = profile.display_name;
    document.getElementById("profile-location-input").value = profile.location;
    document.getElementById("profile-bio-input").value = profile.bio;
}

async function initialize() {
    try {
        const data = await api("/api/me");
        currentUser = data.user;
        document.getElementById("dashboard-greeting").textContent = `Welcome, ${currentUser.username}`;
        document.getElementById("dashboard-avatar").textContent = currentUser.username.slice(0, 1).toUpperCase();
        await Promise.all([loadPosts(), loadEvents(), loadCulture(), loadPeople(), loadProfile()]);
    } catch (error) {
        if (error.status === 401) {
            window.location.href = "/login.html";
        } else {
            showAlert(error.message, true);
        }
    }
}

document.querySelectorAll(".dashboard-nav-item").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".dashboard-nav-item").forEach(item => item.classList.remove("active"));
        document.querySelectorAll(".dashboard-view").forEach(view => view.classList.remove("active"));
        button.classList.add("active");
        document.getElementById(`view-${button.dataset.view}`).classList.add("active");
        document.getElementById("dashboard-title").textContent = {
            feed: "Your community, your place.",
            events: "Make time to come together.",
            culture: "Keep our stories alive.",
            people: "Meet the people of Chorwet.",
            profile: "Let the community know you."
        }[button.dataset.view];
    });
});

document.getElementById("post-media").addEventListener("change", event => {
    document.getElementById("file-name").textContent =
        event.target.files[0]?.name || "Up to 500 characters";
});

document.getElementById("post-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
        const data = await api("/api/posts", { method: "POST", body: new FormData(form) });
        form.reset();
        document.getElementById("file-name").textContent = "Up to 500 characters";
        await loadPosts();
        showAlert(data.message);
    } catch (error) {
        showAlert(error.message, true);
    } finally {
        submit.disabled = false;
    }
});

document.getElementById("event-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
        const values = Object.fromEntries(new FormData(form));
        await api("/api/events", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values)
        });
        form.reset();
        await loadEvents();
        showAlert("Your gathering suggestion has been added.");
    } catch (error) {
        showAlert(error.message, true);
    } finally {
        submit.disabled = false;
    }
});

document.getElementById("event-list").addEventListener("click", async event => {
    const button = event.target.closest("[data-rsvp]");
    if (!button) return;
    button.disabled = true;
    try {
        const data = await api(`/api/events/${button.dataset.rsvp}/rsvp`, { method: "POST" });
        await loadEvents();
        showAlert(data.message);
    } catch (error) {
        showAlert(error.message, true);
        button.disabled = false;
    }
});

document.getElementById("suggestions-list").addEventListener("click", async event => {
    const button = event.target.closest("[data-follow]");
    if (!button) return;
    button.disabled = true;
    try {
        const data = await api(`/api/follow/${button.dataset.follow}`, { method: "POST" });
        await loadPeople();
        showAlert(data.message);
    } catch (error) {
        showAlert(error.message, true);
        button.disabled = false;
    }
});

document.getElementById("profile-form").addEventListener("submit", async event => {
    event.preventDefault();
    const result = document.getElementById("profile-result");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
        const data = await api("/api/profile", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values)
        });
        result.textContent = data.message;
        await loadProfile();
    } catch (error) {
        result.textContent = error.message;
    }
});

async function logout(button) {
    button.disabled = true;
    try {
        await api("/api/logout", { method: "POST" });
        window.location.href = "/";
    } catch (error) {
        button.disabled = false;
        showAlert(error.message, true);
    }
}

document.getElementById("dashboard-logout").addEventListener("click", event => logout(event.currentTarget));
document.getElementById("dashboard-logout-mobile").addEventListener("click", event => logout(event.currentTarget));

initialize();

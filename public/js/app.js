// client/app.ts
var API_BASE = window.DEVCONNECT_API_BASE || "";
var token = localStorage.getItem("dc_token");
if (!token)
  location.replace("/");
var currentUser = null;
var $ = (selector) => document.querySelector(selector);
var api = async (url, options = {}) => {
  const response = await fetch(`${API_BASE}${url}`, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers || {} } });
  const result = await response.json();
  if (!response.ok || !result.success)
    throw new Error(result.message || "Request failed.");
  return result.data;
};
var escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var initials = (name) => name.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
var toast = (text) => {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
};
var dateLabel = (date) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
async function init() {
  try {
    const data = await api("/api/auth/me");
    currentUser = data.user;
    $("#topName").textContent = currentUser.name;
    $("#topInitial").textContent = initials(currentUser.name);
    $("#railName").textContent = currentUser.name;
    $("#railInitial").textContent = initials(currentUser.name);
    $("#railBio").textContent = currentUser.bio || "Add a short bio to introduce yourself.";
    $("#railFollowers").textContent = String(currentUser.followersCount || 0);
    $("#railFollowing").textContent = String(currentUser.followingCount || 0);
    $("#todayLabel").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
    await Promise.all([loadFeed(), loadProjects(), loadSuggested()]);
  } catch {
    localStorage.removeItem("dc_token");
    localStorage.removeItem("dc_user");
    location.replace("/");
  }
}
$("#logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("dc_token");
  localStorage.removeItem("dc_user");
  location.href = "/";
});
function showView(view) {
  document.querySelectorAll(".content-view").forEach((el) => el.classList.add("hidden"));
  $(`#${view}View`).classList.remove("hidden");
  document.querySelectorAll(".side-link").forEach((el) => el.classList.toggle("active", el.getAttribute("data-view") === view));
  const labels = { feed: ["Your developer feed", "Fresh ideas and updates from your community."], projects: ["Explore projects", "Discover what the community is creating."], people: ["Discover developers", "Find people to learn from and build with."], profile: ["Your profile", "Your work, skills and community presence."] };
  $("#pageTitle").textContent = labels[view][0];
  $("#pageDescription").textContent = labels[view][1];
  $("#statsRow").classList.toggle("hidden", view !== "feed");
  if (view === "people")
    loadPeople();
  if (view === "profile")
    loadProfile();
  if (view === "projects")
    loadProjects();
}
document.querySelectorAll("[data-view]").forEach((el) => el.addEventListener("click", () => showView(el.dataset.view || "feed")));
$("#newPostBtn").addEventListener("click", () => {
  $("#composer").classList.remove("hidden");
  $("#postContent").focus();
});
$("#sidebarPost").addEventListener("click", () => {
  showView("feed");
  $("#composer").classList.remove("hidden");
  $("#postContent").focus();
});
$("#closeComposer").addEventListener("click", () => $("#composer").classList.add("hidden"));
$("#publishBtn").addEventListener("click", async () => {
  const content = $("#postContent").value.trim();
  const tags = $("#postTags").value.split(",").map((x) => x.trim()).filter(Boolean);
  if (!content)
    return toast("Write something first.");
  try {
    await api("/api/posts", { method: "POST", body: JSON.stringify({ content, tags }) });
    $("#postContent").value = "";
    $("#postTags").value = "";
    $("#composer").classList.add("hidden");
    toast("Your post is live!");
    await loadFeed();
  } catch (e) {
    toast(e.message);
  }
});
async function loadFeed() {
  try {
    const { posts } = await api("/api/posts");
    $("#feedList").innerHTML = posts.length ? posts.map((p) => `
      <article class="post-card" data-post="${p._id}">
        <div class="post-head"><div class="post-avatar">${escapeHtml(initials(p.author?.name || "D"))}</div><div><div class="post-author">${escapeHtml(p.author?.name || "Developer")}</div><div class="post-meta">${dateLabel(p.createdAt)} · Developer community</div></div></div>
        <div class="post-content">${escapeHtml(p.content).replace(/\n/g, "<br>")}</div>
        <div class="tag-row">${(p.tags || []).map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`).join("")}</div>
        <div class="post-actions"><button class="like-btn ${(p.likes || []).some((x) => String(x) === currentUser?.id) ? "liked" : ""}" data-id="${p._id}">♡ ${p.likes?.length || 0} likes</button><button class="comment-toggle" data-id="${p._id}">◯ ${p.comments?.length || 0} comments</button>${p.author?._id === currentUser?.id || p.author?.id === currentUser?.id ? `<button class="delete-post" data-id="${p._id}">Delete</button>` : ""}</div>
        <div class="comment-list">${(p.comments || []).slice(-3).map((c) => `<p><b>${escapeHtml(c.author?.name || "Member")}:</b> ${escapeHtml(c.text)}</p>`).join("")}</div>
        <div class="comment-area hidden" id="comment-${p._id}"><input id="commentInput-${p._id}" placeholder="Write a comment..."><button class="send-comment" data-id="${p._id}">Send</button></div>
      </article>`).join("") : `<div class="empty-state">It's quiet here. Be the first to share an idea with the community.</div>`;
    $("#statPosts").textContent = String(posts.length);
    $("#feedList").querySelectorAll(".like-btn").forEach((btn) => btn.addEventListener("click", async () => {
      try {
        await api(`/api/posts/${btn.dataset.id}/like`, { method: "POST" });
        await loadFeed();
      } catch (e) {
        toast(e.message);
      }
    }));
    $("#feedList").querySelectorAll(".comment-toggle").forEach((btn) => btn.addEventListener("click", () => $(`#comment-${btn.dataset.id}`).classList.toggle("hidden")));
    $("#feedList").querySelectorAll(".send-comment").forEach((btn) => btn.addEventListener("click", async () => {
      const input = $(`#commentInput-${btn.dataset.id}`);
      try {
        await api(`/api/posts/${btn.dataset.id}/comments`, { method: "POST", body: JSON.stringify({ text: input.value }) });
        await loadFeed();
      } catch (e) {
        toast(e.message);
      }
    }));
    $("#feedList").querySelectorAll(".delete-post").forEach((btn) => btn.addEventListener("click", async () => {
      if (!confirm("Delete this post?"))
        return;
      try {
        await api(`/api/posts/${btn.dataset.id}`, { method: "DELETE" });
        await loadFeed();
      } catch (e) {
        toast(e.message);
      }
    }));
  } catch (e) {
    $("#feedList").innerHTML = `<div class="empty-state">${escapeHtml(e.message)}</div>`;
  }
}
async function loadProjects() {
  try {
    const { projects } = await api("/api/projects");
    $("#projectsList").innerHTML = projects.length ? projects.map((p) => `<article class="project-card"><div class="tag-row">${(p.techStack || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}</div><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.description || "No description added yet.")}</p><small class="post-meta">By ${escapeHtml(p.owner?.name || "Community member")}</small><div style="margin-top:12px">${p.repositoryUrl ? `<a href="${escapeHtml(p.repositoryUrl)}" target="_blank" rel="noreferrer">Repository ↗</a>` : ""}${p.liveUrl ? `<a href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noreferrer">Live demo ↗</a>` : ""}</div></article>`).join("") : `<div class="empty-state">No projects yet. Add the first one!</div>`;
    const mine = await api("/api/projects/mine");
    $("#statProjects").textContent = String(mine.projects.length);
  } catch {
    $("#projectsList").innerHTML = `<div class="empty-state">Could not load projects.</div>`;
  }
}
$("#newProjectBtn").addEventListener("click", () => $("#projectForm").classList.remove("hidden"));
$("#closeProject").addEventListener("click", () => $("#projectForm").classList.add("hidden"));
$("#projectFormElement").addEventListener("submit", async (event) => {
  event.preventDefault();
  const value = (id) => $(`#${id}`).value.trim();
  try {
    await api("/api/projects", { method: "POST", body: JSON.stringify({ title: value("projectTitle"), description: value("projectDescription"), techStack: value("projectTech").split(","), repositoryUrl: value("projectRepo"), liveUrl: value("projectLive") }) });
    $("#projectFormElement").reset();
    $("#projectForm").classList.add("hidden");
    toast("Project added!");
    await loadProjects();
  } catch (e) {
    toast(e.message);
  }
});
async function loadSuggested() {
  try {
    const { users } = await api("/api/users/suggested");
    $("#suggestedList").innerHTML = users.map((u) => `<div class="suggested-item"><div class="post-avatar">${escapeHtml(initials(u.name))}</div><div><b>${escapeHtml(u.name)}</b><small>${escapeHtml((u.skills || []).slice(0, 2).join(" · ") || "Developer")}</small></div></div>`).join("") || `<p class="muted">You're among the first here!</p>`;
  } catch {
    $("#suggestedList").innerHTML = "";
  }
}
async function loadPeople(query = "") {
  try {
    const { users } = await api(query ? `/api/users/search?q=${encodeURIComponent(query)}` : "/api/users/suggested");
    $("#peopleList").innerHTML = users.map((u) => `<article class="person-card"><div class="person-top"><div class="post-avatar">${escapeHtml(initials(u.name))}</div><div><h3>${escapeHtml(u.name)}</h3><span class="post-meta">${escapeHtml((u.skills || []).slice(0, 3).join(" · ") || "Community member")}</span></div></div><p>${escapeHtml(u.bio || "Building, learning and sharing with the community.")}</p><button class="btn btn-outline follow-btn" data-id="${u.id}">View profile →</button></article>`).join("") || `<div class="empty-state">No developers found. Try another search.</div>`;
    $("#peopleList").querySelectorAll(".follow-btn").forEach((b) => b.addEventListener("click", () => viewUser(b.dataset.id)));
  } catch (e) {
    toast(e.message);
  }
}
async function viewUser(id) {
  try {
    const { user, projects } = await api(`/api/users/${id}`);
    $("#profileContent").innerHTML = `<div class="profile-header"><div class="profile-banner"></div><div class="rail-avatar">${escapeHtml(initials(user.name))}</div><h2>${escapeHtml(user.name)}</h2><p>${escapeHtml(user.bio || "Developer in the DevConnect community.")}</p><p>${user.followersCount} followers · ${user.followingCount} following</p><button id="followProfile" class="btn btn-primary">${user.isFollowing ? "Following · Unfollow" : "＋ Follow"}</button></div><div class="section-head"><h2>Projects</h2></div><div class="project-grid">${projects.map((p) => `<article class="project-card"><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.description)}</p></article>`).join("") || "<p class='muted'>No projects shared yet.</p>"}</div>`;
    $("#followProfile").addEventListener("click", async () => {
      await api(`/api/users/${id}/follow`, { method: "POST" });
      await viewUser(id);
    });
  } catch (e) {
    toast(e.message);
  }
}
async function loadProfile() {
  try {
    const { user } = await api(`/api/users/${currentUser.id}`);
    $("#profileContent").innerHTML = `<div class="profile-header"><div class="profile-banner"></div><div class="rail-avatar">${escapeHtml(initials(user.name))}</div><h2>${escapeHtml(user.name)}</h2><p>${escapeHtml(user.email)} · ${user.followersCount} followers · ${user.followingCount} following</p></div><div class="composer-card"><h3>Edit your profile</h3><form id="profileForm" class="profile-edit"><input id="editName" value="${escapeHtml(user.name)}" placeholder="Your name"><textarea id="editBio" maxlength="240" placeholder="Short bio">${escapeHtml(user.bio || "")}</textarea><input id="editSkills" value="${escapeHtml((user.skills || []).join(", "))}" placeholder="Skills separated by commas"><button class="btn btn-primary">Save profile →</button></form></div>`;
    $("#profileForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      await api("/api/users/profile/me", { method: "PUT", body: JSON.stringify({ name: $("#editName").value, bio: $("#editBio").value, skills: $("#editSkills").value.split(",") }) });
      toast("Profile updated.");
      await init();
      await loadProfile();
    });
  } catch (e) {
    toast(e.message);
  }
}
$("#searchInput").addEventListener("input", async () => {
  const q = $("#searchInput").value.trim();
  const box = $("#searchResults");
  if (q.length < 2) {
    box.classList.add("hidden");
    return;
  }
  try {
    const { users } = await api(`/api/users/search?q=${encodeURIComponent(q)}`);
    box.innerHTML = users.map((u) => `<div class="search-result" data-id="${u.id}">${escapeHtml(u.name)} <span class="muted">· ${escapeHtml((u.skills || []).slice(0, 2).join(", "))}</span></div>`).join("") || `<div class="search-result">No matches found</div>`;
    box.classList.remove("hidden");
    box.querySelectorAll("[data-id]").forEach((el) => el.addEventListener("click", () => {
      box.classList.add("hidden");
      showView("profile");
      viewUser(el.dataset.id);
    }));
  } catch {
    box.classList.add("hidden");
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".top-search"))
    $("#searchResults").classList.add("hidden");
});
init();

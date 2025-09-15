

// pages/notes.js
// ---------------------------
// Main page for listing / creating / editing notes,
// inviting users, and showing the plan upgrade UI.
// ---------------------------

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/router";

/**
 * Helper: return axios instance with token from localStorage
 */
function api() {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return axios.create({ headers: { Authorization: `Bearer ${token}` } });
}

/**
 * UpgradeCard – small reusable UI block showing current plan
 * and Upgrade button for Admins.
 */
function UpgradeCard({ plan, role, onUpgrade }) {
  const isAdmin = role?.toLowerCase() === "admin";
  const upgraded = plan === "pro"; // <== changed

  return (
    <div
      style={{
        background: upgraded ? "#ecfdf5" : "#f0f9ff",
        padding: 20,
        borderRadius: 12,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 10,
        boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
        marginBottom: 15,
      }}
    >
      <div style={{ fontSize: 16 }}>
        <strong>Current Plan: </strong>
        <span
          style={{
            padding: "4px 10px",
            borderRadius: 6,
            background: upgraded ? "#34d399" : "#f87171",
            color: "#fff",
            fontWeight: "bold",
          }}
        >
          {plan.toUpperCase()}
        </span>
      </div>

      {isAdmin && (
        <button
          disabled={upgraded}
          onClick={onUpgrade}
          style={{
            background: upgraded ? "#9ca3af" : "#2563eb",
            opacity: upgraded ? 0.6 : 1,
            color: "#fff",
            border: "none",
            padding: "10px 20px",
            borderRadius: 8,
            cursor: upgraded ? "not-allowed" : "pointer",
            fontWeight: 600,
          }}
        >
          {upgraded ? "Already Upgraded" : "Upgrade Plan"}
        </button>
      )}
    </div>
  );
}

export default function NotesPage() {
  const router = useRouter();

  // ---------------------------
  // States
  // ---------------------------
  const [notes, setNotes] = useState([]);

  // Create form
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  // Info / error messages
  const [info, setInfo] = useState("");

  // Tenant / role from localStorage
  const [tenant, setTenant] = useState("");
  const [role, setRole] = useState("");

  // Plan info
  const [plan, setPlan] = useState("free");

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  const [total, setTotal] = useState(null);

  // Editing form
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  // Invite form (Admin)
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePassword, setInvitePassword] = useState("password");
  const [inviteRole, setInviteRole] = useState("Member");
  const [inviteResult, setInviteResult] = useState("");

  // ---------------------------
  // Initial load: get tenant/role from localStorage & fetch notes
  // ---------------------------
  useEffect(() => {
    const storedTenant = localStorage.getItem("tenant");
    const storedRole = localStorage.getItem("role");
    setTenant(storedTenant);
    setRole(storedRole);

    if (storedTenant) {
      // call backend to get current tenant info
      api()
        .get(`/api/tenants/${storedTenant}`)
        .then((r) => {
          setPlan(r.data.plan);
        })
        .catch((err) => {
          console.error("Error fetching tenant info", err);
        });
    }

    fetchNotes(1);
  }, []);

  useEffect(() => {
    setTenant(localStorage.getItem("tenant"));
    setRole(localStorage.getItem("role"));
    setPlan(localStorage.getItem("plan") || "free"); // optional persist
    fetchNotes(1);
  }, []);

  // ---------------------------
  // API calls
  // ---------------------------

  // Fetch paginated notes
  async function fetchNotes(pageToLoad = 1) {
    try {
      const r = await api().get("/api/notes", {
        params: { page: pageToLoad, limit },
      });
      if (Array.isArray(r.data)) {
        // if server returns plain array
        setNotes(r.data);
        setTotal(r.data.length);
        setPage(1);
      } else {
        setNotes(r.data.notes || []);
        setTotal(r.data.total ?? r.data.notes.length);
        setPage(r.data.page || pageToLoad);
      }
      setInfo("");
    } catch (e) {
      setInfo(e?.response?.data?.error || "Error fetching");
    }
  }

  // Create note
  async function createNote(e) {
    e?.preventDefault();
    try {
      await api().post("/api/notes", { title, content });
      setTitle("");
      setContent("");
      fetchNotes(1);
    } catch (err) {
      setInfo(err?.response?.data?.error || "Create failed");
    }
  }

  // Delete note
  async function deleteNote(id) {
    if (!confirm("Delete note?")) return;
    try {
      await api().delete(`/api/notes/${id}`);
      fetchNotes(page);
    } catch (e) {
      setInfo(e?.response?.data?.error || "Delete failed");
    }
  }

  // Start editing
  function startEdit(n) {
    setEditingId(n._id);
    setEditTitle(n.title || "");
    setEditContent(n.content || "");
    setInfo("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTitle("");
    setEditContent("");
  }

  // Save edit
  async function saveEdit(e) {
    e?.preventDefault();
    if (!editingId) return;
    try {
      await api().put(`/api/notes/${editingId}`, {
        title: editTitle,
        content: editContent,
      });
      setInfo("Note updated");
      cancelEdit();
      fetchNotes(page);
    } catch (err) {
      setInfo(err?.response?.data?.error || "Update failed");
    }
  }

  async function upgradePlan() {
    try {
      const r = await api().post(`/api/tenants/${tenant}/upgrade`);
      setPlan(r.data.plan);
      alert("Plan upgraded successfully!");
    } catch (e) {
      alert(e?.response?.data?.error || "Error upgrading plan");
    }
  }

  // Invite user (Admin)
  async function inviteUser(e) {
    e?.preventDefault();
    setInviteResult("");
    try {
      const r = await api().post(`/api/tenants/${tenant}/users`, {
        email: inviteEmail,
        password: invitePassword,
        role: inviteRole,
        name: "",
      });
      setInviteResult(`User created: ${r.data.email} (${r.data.role})`);
      setInviteEmail("");
      setInvitePassword("password");
      setInviteRole("Member");
    } catch (err) {
      setInviteResult(err?.response?.data?.error || "Invite failed");
    }
  }

  function logout() {
    localStorage.clear();
    router.push("/");
  }

  // Pagination helpers
  function prevPage() {
    if (page <= 1) return;
    fetchNotes(page - 1);
  }
  function nextPage() {
    const pages = total ? Math.ceil(total / limit) : null;
    if (pages && page >= pages) return;
    fetchNotes(page + 1);
  }

  // ---------------------------
  // Render
  // ---------------------------

  return (
    <div style={{ maxWidth: 900, margin: "20px auto", padding: 20 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h2>
          Notes — Tenant: {tenant} (You: {role})
        </h2>
        <div>
          <button onClick={logout}>Logout</button>
        </div>
      </div>

      {/* Info / Error */}
      {info && <div style={{ color: "red", marginTop: 8 }}>{info}</div>}

      {/* Plan & Upgrade */}
      {/* <UpgradeCard plan={plan} role={role} onUpgrade={upgradePlan} /> */}
      {role === "Admin" && (
        <button
          onClick={upgradePlan}
          disabled={plan === "pro"}
          style={{
            background: plan === "pro" ? "#9ca3af" : "#2563eb",
            color: "#fff",
            border: "none",
            padding: "8px 16px",
            borderRadius: 6,
            cursor: plan === "pro" ? "not-allowed" : "pointer",
          }}
        >
          {plan === "pro" ? "Already Upgraded" : "Upgrade Plan"}
        </button>
      )}

      {/* Create / Edit Form */}
      {editingId ? (
        <form
          onSubmit={saveEdit}
          style={{ marginTop: 10, border: "1px solid #ddd", padding: 10 }}
        >
          <h3>Edit note</h3>
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="title"
            style={{ width: "100%" }}
          />
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            placeholder="content"
            style={{ width: "100%", marginTop: 8 }}
          />
          <div style={{ marginTop: 8 }}>
            <button type="submit">Save</button>
            <button
              type="button"
              onClick={cancelEdit}
              style={{ marginLeft: 8 }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={createNote} style={{ marginTop: 10 }}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="title"
            style={{ width: "100%" }}
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="content"
            style={{ width: "100%", marginTop: 8 }}
          />
          <button type="submit">Create Note</button>
        </form>
      )}

      {/* Invite users (Admin only) */}
      {role === "Admin" && (
        <div
          style={{
            marginTop: 20,
            border: "1px dashed #aaa",
            padding: 12,
            borderRadius: 8,
          }}
        >
          <h3>Invite / Create user (Admin)</h3>
          <form onSubmit={inviteUser}>
            <div>
              <input
                placeholder="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                style={{ width: 300 }}
              />
            </div>
            <div style={{ marginTop: 8 }}>
              <input
                placeholder="password"
                value={invitePassword}
                onChange={(e) => setInvitePassword(e.target.value)}
                style={{ width: 300 }}
              />
            </div>
            <div style={{ marginTop: 8 }}>
              <label>Role: </label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
              >
                <option>Member</option>
                <option>Admin</option>
              </select>
            </div>
            <div style={{ marginTop: 8 }}>
              <button type="submit">Invite / Create</button>
            </div>
            {inviteResult && <div style={{ marginTop: 8 }}>{inviteResult}</div>}
          </form>
        </div>
      )}

      {/* Notes list */}
      <div style={{ marginTop: 20 }}>
        <h3>Your notes</h3>
        {notes.length === 0 && <div>No notes yet</div>}
        <ul
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: 12,
            paddingLeft: 0,
            listStyle: "none",
          }}
        >
          {notes.map((n) => {
            const userId = localStorage.getItem("_id");
            const canEditDelete =
              // role === "Admin" || (userId && n.authorId === userId);
              role === "Admin" || role === "Member" ;
            return (
              <li
                key={n._id}
                style={{
                  background: "#fff",
                  borderRadius: 8,
                  padding: 12,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                }}
              >
                <strong style={{ fontSize: 16 }}>{n.title}</strong>
                <p style={{ fontSize: 14 }}>{n.content}</p>
                <small style={{ color: "#6b7280" }}>by {n.authorEmail}</small>
                {canEditDelete && (
                  <div style={{ marginTop: 6, display: "flex", gap: 8 }}>
                    <button onClick={() => startEdit(n)}>Edit</button>
                    <button onClick={() => deleteNote(n._id)}>Delete</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {/* Pagination controls */}
        <div
          style={{
            marginTop: 12,
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <button onClick={prevPage} disabled={page <= 1}>
            Prev
          </button>
          <div>
            Page {page}
            {total ? ` of ${Math.max(1, Math.ceil(total / limit))}` : ""}
          </div>
          <button
            onClick={nextPage}
            disabled={total ? page >= Math.ceil(total / limit) : false}
          >
            Next
          </button>
          {total !== null && (
            <div style={{ marginLeft: 12 }}>{total} notes</div>
          )}
        </div>
      </div>
    </div>
  );
}
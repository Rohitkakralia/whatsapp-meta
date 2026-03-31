import { useState, useCallback } from "react";

const BASE_URL = "/api/contactAPI";

// ─── Helper ───────────────────────────────────────────────────────────────────
const request = async (url, options = {}) => {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const error = new Error(data?.message || `Request failed with status ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export const useContactAPI = () => {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const run = useCallback(async (fn) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fn();
      return result;
    } catch (err) {
      let errorMessage = err.message || "Something went wrong";
      
      // Handle specific error cases
      if (err.status === 409 && err.data?.errors) {
        // Return the specific field errors for 409 conflicts
        return { error: true, fieldErrors: err.data.errors, message: err.message };
      }
      
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // ── GET all contacts ──────────────────────────────────────────────────────
  // GET /api/contactAPI
 // wherever your request/fetchContacts is defined

const fetchContacts = useCallback(() => {
  const token = localStorage.getItem("access_token");

  return run(() =>
    fetch(BASE_URL, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    }).then((res) => res.json())
  );
}, [run]);

  // ── GET single contact ────────────────────────────────────────────────────
  // GET /api/contactAPI/:id
  const fetchContactById = useCallback((id) =>
    run(() => request(`${BASE_URL}/${id}`)),
  [run]);

  // ── POST — add single contact manually ───────────────────────────────────
  // POST /api/contactAPI
  // body: { name, phone, source }
 const addContactManually = useCallback((form) => {
    const token = localStorage.getItem("access_token");

    return run(() =>
      fetch(`${BASE_URL}/addManually`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` }),  // ← token from localStorage
        },
        body: JSON.stringify({
          name:   form.name,
          phone:  form.phone,
          source: form.source,
        }),
        // ← user_id is NOT sent here, backend reads it from token
      }).then((res) => res.json())
    );
  }, [run]);

  // ── POST — bulk import contacts from CSV ──────────────────────────────────
  // POST /api/contactAPI/import
  // body: { contacts: [...] }
  // Send token in Authorization header
const importContacts = async (importedData) => {
  const token = localStorage.getItem("access_token");

  // API call inline — no separate useCallback needed
  const result = await run(() =>
    fetch(`${BASE_URL}/importContact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ contacts: importedData }),
    }).then((res) => res.json())
  );

  // Token expired or missing
  if (result?.message === "Unauthorized.") {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    window.location.href = "/login";
    return;
  }

  if (result?.success) {
    await loadContacts();
    closeModal();

    if (result.summary.imported > 0) {
      showToast(result.message);
    } else {
      showToast(result.message, "error");
    }
  } else {
    showToast(result?.message || "Import failed.", "error");
  }
};


  // ── PUT — update a contact ────────────────────────────────────────────────
  // PUT /api/contactAPI/:id
  // body: { name, phone, source }
  const updateContact = useCallback((id, form) =>
    run(() =>
      request(`${BASE_URL}/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          name:   form.name,
          phone:  form.phone,
          source: form.source,
        }),
      })
    ),
  [run]);

  // ── DELETE — remove a contact ─────────────────────────────────────────────
  // DELETE /api/contactAPI/:id
  const deleteContact = useCallback((id) =>
    run(() =>
      request(`${BASE_URL}/${id}`, { method: "DELETE" })
    ),
  [run]);

  // ── DELETE — bulk delete contacts ─────────────────────────────────────────
  // DELETE /api/contactAPI
  // body: { ids: [...] }
  const deleteContacts = useCallback((ids) =>
    run(() =>
      request(BASE_URL, {
        method: "DELETE",
        body: JSON.stringify({ ids }),
      })
    ),
  [run]);

  return {
    // state
    loading,
    error,
    clearError: () => setError(null),

    // methods
    fetchContacts,
    fetchContactById,
    addContactManually,
    importContacts,
    updateContact,
    deleteContact,
    deleteContacts,
  };
};
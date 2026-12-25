/**
 * Stand-in for src/lib/supabase.js, used ONLY by the reel's UI-capture build
 * (motion/capture/vite.capture.config.mjs). The real app code runs unchanged
 * — AuthProvider, finance store, pages — but its backend is this in-memory
 * client holding the synthetic demo data. No network, no real account.
 */
import { DEMO_GOALS, DEMO_PROFILE, DEMO_USER, demoTransactions } from "../src/data/demoData.js";

export const isSupabaseConfigured = true;
export const initialUrlHash = "";

const scenario = (() => {
  try {
    return localStorage.getItem("demo:scenario") || "full";
  } catch {
    return "full";
  }
})();

// "demo:budget" = "on": Rani has a monthly budget (the Android-update film shows it).
const withBudget = (() => {
  try {
    return localStorage.getItem("demo:budget") === "on";
  } catch {
    return false;
  }
})();
export const DEMO_BUDGET = { total: 2_500_000, categories: { food: 300_000, transportation: 200_000, shopping: 200_000, bills: 1_200_000 } };

const db = {
  transactions: demoTransactions({ includeVoiceDemo: scenario !== "pre-voice" }).map((r) => ({ ...r })),
  savings_goals: DEMO_GOALS.map((g) => ({ ...g })),
  profiles: [{ ...DEMO_PROFILE }],
};

const session = {
  access_token: "demo",
  token_type: "bearer",
  user: { id: DEMO_USER.id, email: DEMO_USER.email, user_metadata: { full_name: DEMO_USER.full_name, ...(withBudget ? { budget: DEMO_BUDGET } : {}) } },
};

let nextId = 1;
const delay = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 30));

class Query {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.orders = [];
    this.mode = "select";
    this.payload = null;
    this.one = null; // "single" | "maybe"
  }
  select() {
    if (this.mode === "select") this.mode = "select";
    this.returning = true;
    return this;
  }
  eq(col, value) {
    this.filters.push([col, value]);
    return this;
  }
  order(col, { ascending = true } = {}) {
    this.orders.push([col, ascending]);
    return this;
  }
  insert(rows) {
    this.mode = "insert";
    this.payload = rows;
    return this;
  }
  upsert(rows) {
    this.mode = "upsert";
    this.payload = rows;
    return this;
  }
  update(changes) {
    this.mode = "update";
    this.payload = changes;
    return this;
  }
  delete() {
    this.mode = "delete";
    return this;
  }
  single() {
    this.one = "single";
    return this;
  }
  maybeSingle() {
    this.one = "maybe";
    return this;
  }
  match(row) {
    return this.filters.every(([c, v]) => String(row[c]) === String(v));
  }
  run() {
    const table = db[this.table] || (db[this.table] = []);
    const now = new Date().toISOString();
    let rows;
    if (this.mode === "insert" || this.mode === "upsert") {
      const list = (Array.isArray(this.payload) ? this.payload : [this.payload]).map((r) => {
        const existing = this.mode === "upsert" ? table.find((x) => x.id === r.id) : null;
        if (existing) return Object.assign(existing, r, { updated_at: now });
        const row = { id: `00000000-0000-4000-b000-${String(nextId++).padStart(12, "0")}`, created_at: now, updated_at: now, ...r };
        table.unshift(row);
        return row;
      });
      rows = list;
    } else if (this.mode === "update") {
      rows = table.filter((r) => this.match(r)).map((r) => Object.assign(r, this.payload, { updated_at: now }));
    } else if (this.mode === "delete") {
      rows = table.filter((r) => this.match(r));
      db[this.table] = table.filter((r) => !this.match(r));
    } else {
      rows = table.filter((r) => this.match(r));
      for (const [col, asc] of [...this.orders].reverse()) {
        rows = [...rows].sort((a, b) => (String(a[col]) < String(b[col]) ? -1 : String(a[col]) > String(b[col]) ? 1 : 0) * (asc ? 1 : -1));
      }
    }
    rows = rows.map((r) => ({ ...r }));
    if (this.one === "single") return { data: rows[0] ?? null, error: rows[0] ? null : { message: "not found", code: "PGRST116" } };
    if (this.one === "maybe") return { data: rows[0] ?? null, error: null };
    return { data: rows, error: null };
  }
  then(resolve, reject) {
    return delay(this.run()).then(resolve, reject);
  }
}

const listeners = new Set();
const client = {
  from: (table) => new Query(table),
  auth: {
    getSession: () => delay({ data: { session }, error: null }),
    onAuthStateChange(cb) {
      listeners.add(cb);
      return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
    },
    signOut: () => delay({ error: null }),
    // Like Supabase: `data` merges into user_metadata and USER_UPDATED reaches every listener.
    updateUser(changes) {
      if (changes?.data) session.user = { ...session.user, user_metadata: { ...session.user.user_metadata, ...changes.data } };
      setTimeout(() => listeners.forEach((cb) => cb("USER_UPDATED", session)), 0);
      return delay({ data: { user: session.user }, error: null });
    },
    signInWithPassword: () => delay({ error: null }),
    signUp: () => delay({ data: { session }, error: null }),
    resetPasswordForEmail: () => delay({ error: null }),
  },
  functions: { invoke: () => delay({ data: null, error: { message: "disabled in demo" } }) },
};

export function getSupabase() {
  return Promise.resolve(client);
}

export function appUrl(path = "") {
  return `${window.location.origin}/${path.replace(/^\//, "")}`;
}

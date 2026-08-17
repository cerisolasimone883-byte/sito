import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import api, { apiErrorMessage } from "@/lib/api";

const inputCls =
  "w-full border border-white/15 bg-transparent px-4 py-3 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[#CBA365]";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("cc_admin_token", data.token);
      navigate("/admin");
    } catch (err) {
      setError(apiErrorMessage(err, "Accesso non riuscito."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main data-testid="admin-login-page" className="flex min-h-screen items-center justify-center bg-[#050505] px-6">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <p className="font-serif text-2xl text-white">Canepa Cerisola</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.35em] text-[#CBA365]">Area Riservata</p>
        </div>
        <form data-testid="admin-login-form" onSubmit={submit} className="mt-10 flex flex-col gap-4 border border-white/10 bg-[#0A0A0A] p-8">
          <div className="flex items-center gap-3 text-zinc-400">
            <Lock className="h-4 w-4" strokeWidth={1.5} />
            <span className="text-xs uppercase tracking-[0.25em]">Accesso amministratore</span>
          </div>
          <input
            data-testid="admin-login-email-input"
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
          <input
            data-testid="admin-login-password-input"
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
          {error && (
            <p data-testid="admin-login-error" className="text-xs text-red-400">
              {error}
            </p>
          )}
          <button
            data-testid="admin-login-submit-button"
            disabled={loading}
            className="mt-2 bg-[#CBA365] px-8 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-black transition-colors hover:bg-white disabled:opacity-50"
          >
            {loading ? "Accesso…" : "Accedi"}
          </button>
        </form>
        <Link to="/" data-testid="admin-login-back-home" className="mt-6 block text-center text-xs uppercase tracking-[0.25em] text-zinc-500 transition-colors hover:text-white">
          Torna al sito
        </Link>
      </div>
    </main>
  );
}

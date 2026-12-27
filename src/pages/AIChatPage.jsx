import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, Mic, Send, Square, XCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFinance } from "../context/FinanceContext";
import TransactionEditor from "../components/transactions/TransactionEditor";
import Button from "../components/ui/Button";
import { useSpeechCapture } from "../hooks/useSpeechCapture";
import { parseTransactionText } from "../lib/finance/parseTransaction";
import { answerQuestion, SUPPORTED_QUESTIONS } from "../lib/finance/questions";
import { answerGuide, GUIDE_OVER_TRANSACTION } from "../lib/finance/guide";
import { useBudget } from "../hooks/useBudget";
import { isNativeApp } from "../lib/native";
import { formatSigned } from "../lib/finance/format";
import { categoryLabel } from "../lib/finance/categories";
import { isAIParserEnabled, parseWithAI } from "../services/aiService";
import { asset } from "../lib/assets";
import { EXAMPLE_PHRASES } from "../lib/finance/examples";

const SUGGESTIONS = [EXAMPLE_PHRASES[3], SUPPORTED_QUESTIONS[1], SUPPORTED_QUESTIONS[3], "Cara mengosongkan saldo?"];

/**
 * "Asisten MAUNG" — honest about what it does: it turns sentences into
 * transaction drafts (saved only after the user confirms) and answers a fixed
 * set of questions computed from the user's own records.
 */
export default function AIChatPage() {
  const { displayName } = useAuth();
  const { transactions, goals, addTransaction } = useFinance();
  const { budget } = useBudget();
  const location = useLocation();
  const navigate = useNavigate();
  const nextId = useRef(1);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState(() => [
    {
      id: 0,
      role: "assistant",
      kind: "text",
      text: `Halo${displayName ? ` ${displayName.split(" ")[0]}` : ""}! Aku bisa mencatat transaksi dari kalimat sehari-hari (“beli bensin goceng”, “gajian dua juta setengah”) dan menjawab pertanyaan tentang catatanmu — total per periode, kategori, transaksi terakhir, rata-rata harian, sampai perbandingan dengan bulan lalu. Tanya juga cara memakai SI-MAUNG, misalnya “cara mengosongkan saldo” atau “cara hapus transaksi”.`,
    },
  ]);

  const push = useCallback((msg) => {
    const id = nextId.current++;
    setMessages((list) => [...list, { ...msg, id }]);
    return id;
  }, []);
  const patch = useCallback((id, changes) => setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...changes } : m))), []);

  const respond = useCallback(
    async (raw) => {
      const input = raw.trim();
      if (!input) return;
      push({ role: "user", kind: "text", text: input });
      setBusy(true);
      const parsed = parseTransactionText(input);
      const guide = answerGuide(input, { native: isNativeApp });

      if (guide && (parsed.intent !== "transaction" || GUIDE_OVER_TRANSACTION.has(guide.kind))) {
        push({ role: "assistant", kind: "text", text: guide.answer, items: guide.items, link: guide.link });
      } else if (parsed.intent === "transaction") {
        const review = Object.fromEntries(parsed.issues.map((i) => [i.field, i.message]));
        push({
          role: "assistant",
          kind: "proposal",
          text: parsed.choices.length ? "Nominalnya bisa dibaca lebih dari satu cara. Pilih yang benar, lalu simpan:" : "Ini yang kutangkap. Periksa dulu, lalu simpan:",
          draft: parsed.draft,
          review,
          choices: parsed.choices,
          status: "pending",
          source: "text",
        });
      } else if (parsed.intent === "savings") {
        push({ role: "assistant", kind: "text", text: "Setoran tabungan dicatat langsung di tujuan tabunganmu.", link: { to: "/savings", label: "Buka Tabungan" } });
      } else {
        const answer = answerQuestion(input, { transactions, goals, budget });
        if (answer.handled) {
          push({ role: "assistant", kind: "text", text: answer.answer, basis: answer.basis, items: answer.items, link: answer.link });
        } else if (isAIParserEnabled) {
          const ai = await parseWithAI(input);
          if (ai.ok) push({ role: "assistant", kind: "proposal", text: "Dibaca oleh AI dan dicek ulang parser. Periksa semua isian:", draft: ai.draft, review: { amount: ai.note || "Hasil AI, mohon periksa." }, choices: ai.choices, status: "pending", source: "ai" });
          else push({ role: "assistant", kind: "text", text: "Maaf, aku belum mengerti. Coba sebutkan transaksi dengan nominalnya, atau tanyakan ringkasan catatanmu.", examples: true });
        } else {
          push({
            role: "assistant",
            kind: "text",
            text: "Maaf, aku belum mengerti itu. Aku bisa mencatat transaksi, menjawab pertanyaan tentang catatanmu, dan menjelaskan cara memakai SI-MAUNG. Coba salah satu ini:",
            examples: true,
          });
        }
      }
      setBusy(false);
    },
    [push, transactions, goals, budget]
  );

  const send = (e) => {
    e?.preventDefault();
    if (busy || !text.trim()) return;
    const value = text;
    setText("");
    respond(value);
  };

  const onFinal = useCallback((heard) => respond(heard), [respond]);
  const speech = useSpeechCapture({ onFinal });
  const listening = speech.state === "listening" || speech.state === "starting";

  // A question handed over from the capture sheet.
  useEffect(() => {
    const q = location.state?.question;
    if (!q) return;
    navigate(location.pathname, { replace: true, state: null });
    const t = setTimeout(() => respond(q), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "end" });
  }, [messages]);

  const save = async (msg, value) => {
    const { data, error } = await addTransaction(value, msg.source === "ai" ? "ai" : "text");
    if (error) return { error };
    patch(msg.id, { status: "saved", saved: data });
    return {};
  };

  return (
    <div className="page chat-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Asisten</p>
          <h1 className="page-head__title">Tanya & catat</h1>
          <p className="page-head__desc">Jawaban dihitung dari catatanmu sendiri. Percakapan tidak disimpan setelah halaman ditutup.</p>
        </div>
      </header>

      <div className="chat" role="log" aria-live="polite" aria-relevant="additions">
        {messages.map((m) => (
          <div key={m.id} className={`msg msg--${m.role}`}>
            {m.role === "assistant" && <img className="msg__avatar" src={asset("images/logo-simang-192.webp")} alt="" width="36" height="32" />}
            <div className="msg__bubble">
              <p>{m.text}</p>
              {m.items?.length > 0 && (
                <ul className="msg__list">
                  {m.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {m.basis && <p className="msg__basis">Dasar: {m.basis}</p>}
              {m.link && (
                <Link to={m.link.to} className="link-btn">
                  {m.link.label}
                </Link>
              )}
              {m.examples && (
                <div className="row" style={{ gap: "var(--sp-2)", marginTop: "var(--sp-2)" }}>
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" className="chip" onClick={() => respond(s)} disabled={busy}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {m.kind === "proposal" && m.status === "pending" && (
                <div className="msg__card">
                  <TransactionEditor
                    initial={m.draft}
                    review={m.review}
                    choices={m.choices}
                    onSubmit={(value) => save(m, value)}
                    secondary={
                      <Button onClick={() => patch(m.id, { status: "cancelled" })}>
                        Batal
                      </Button>
                    }
                  />
                </div>
              )}
              {m.kind === "proposal" && m.status === "saved" && (
                <p className="msg__status msg__status--ok">
                  <CheckCircle2 size={16} aria-hidden="true" /> Tersimpan: {m.saved.description} · {formatSigned(m.saved.amount, m.saved.type)} · {categoryLabel(m.saved.category)}
                </p>
              )}
              {m.kind === "proposal" && m.status === "cancelled" && (
                <p className="msg__status">
                  <XCircle size={16} aria-hidden="true" /> Dibatalkan, tidak ada yang disimpan.
                </p>
              )}
            </div>
          </div>
        ))}
        {messages.length === 1 && (
          <div className="row chat__starters">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => respond(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        {busy && (
          <p className="msg__typing" aria-label="MAUNG sedang membaca">
            <span />
            <span />
            <span />
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form className="chat__composer" onSubmit={send}>
        {speech.error && (
          <p className="field__error" role="alert" style={{ gridColumn: "1 / -1" }}>
            {speech.error}
            {speech.errorCode === "service-not-allowed" && speech.canFixPermission && (
              <>
                {" "}
                <button type="button" className="link-btn" onClick={speech.fixService}>
                  Buka izin pengenal suara
                </button>
              </>
            )}
            {speech.state === "denied" && speech.canFixPermission && (
              <>
                {" "}
                <button type="button" className="link-btn" onClick={speech.fixPermission}>
                  Izinkan mikrofon
                </button>
              </>
            )}
          </p>
        )}
        <label htmlFor="chat-input" className="sr-only">
          Tulis pesan
        </label>
        <textarea
          ref={inputRef}
          id="chat-input"
          className="textarea chat__input"
          rows={1}
          maxLength={300}
          placeholder={listening ? speech.transcript || "Mendengarkan…" : "Tulis pesan…"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) send(e);
          }}
          enterKeyHint="send"
        />
        {speech.supported && (
          <button
            type="button"
            className={`icon-btn chat__mic ${listening ? "is-on" : ""}`}
            onClick={listening ? speech.stop : speech.start}
            aria-label={listening ? "Selesai bicara" : "Bicara"}
            aria-pressed={listening}
          >
            {listening ? <Square size={18} aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}
          </button>
        )}
        <Button type="submit" variant="primary" disabled={busy || !text.trim()} aria-label="Kirim" className="chat__send">
          <Send size={18} aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}

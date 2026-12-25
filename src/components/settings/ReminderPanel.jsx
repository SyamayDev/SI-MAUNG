import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import Switch from "../ui/Switch";
import Input from "../ui/Input";
import Button from "../ui/Button";
import { useToast } from "../../context/ToastContext";
import { setPreference, usePreferences } from "../../lib/preferences";
import { formatTime } from "../../lib/reminderPlan";
import { reminderPermission, requestReminderPermission, sendTestReminder } from "../../lib/nativeReminders";
import { openAppSettings } from "../../lib/nativeSpeech";

/** Android app: the daily "sudah catat hari ini?" reminder (scheduling lives in lib/nativeApp.js). */
export default function ReminderPanel() {
  const prefs = usePreferences();
  const showToast = useToast();
  const [permission, setPermission] = useState(null); // granted | denied | prompt | prompt-with-rationale

  // Re-read when coming back from Android settings.
  useEffect(() => {
    const read = () => reminderPermission().then(setPermission).catch(() => setPermission("denied"));
    read();
    const onVisible = () => document.visibilityState === "visible" && read();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const granted = permission === "granted";
  const on = prefs.reminder && granted;

  const toggle = async (next) => {
    if (!next) {
      setPreference("reminder", false);
      return;
    }
    let state = permission;
    if (state !== "granted") {
      state = await requestReminderPermission().catch(() => "denied");
      setPermission(state);
    }
    if (state === "granted") {
      setPreference("reminder", true);
      showToast(`Pengingat aktif setiap hari pukul ${formatTime(prefs.reminderTime)}.`, { type: "success" });
    } else {
      showToast("Izin notifikasi belum diberikan, jadi pengingat belum bisa dinyalakan.", { type: "error" });
    }
  };

  const test = async () => {
    try {
      await sendTestReminder(5);
      showToast("Pengingat uji muncul dalam 5 detik. Coba tutup aplikasinya.", { type: "info" });
    } catch {
      showToast("Pengingat uji gagal dikirim.", { type: "error" });
    }
  };

  return (
    <>
      <p className="panel__sub" style={{ marginBottom: "var(--sp-2)" }}>
        Satu pengingat sehari supaya tidak lupa mencatat. Hari ketika kamu sudah mencatat, pengingatnya tidak muncul.
      </p>
      <Switch checked={on} onChange={toggle} label="Ingatkan aku mencatat" description={on ? `Setiap hari pukul ${formatTime(prefs.reminderTime)}.` : "Mati."} disabled={permission === null} />
      <Input
        id="reminder-time"
        type="time"
        label="Jam pengingat"
        value={prefs.reminderTime}
        onChange={(e) => e.target.value && setPreference("reminderTime", e.target.value)}
        disabled={!on}
        fieldClassName="reminder-time"
        hint="Android bisa sedikit menunda notifikasinya untuk menghemat baterai."
      />
      {permission === "denied" && (
        <p className="callout callout--warn" style={{ marginTop: "var(--sp-3)" }}>
          <span className="grow">Notifikasi SI-MAUNG dimatikan di pengaturan HP.</span>
          <button type="button" className="link-btn" onClick={() => openAppSettings().catch(() => {})}>
            Buka pengaturan
          </button>
        </p>
      )}
      <div style={{ marginTop: "var(--sp-3)" }}>
        <Button onClick={test} disabled={!granted}>
          <BellRing size={16} aria-hidden="true" /> Kirim pengingat uji
        </Button>
      </div>
    </>
  );
}

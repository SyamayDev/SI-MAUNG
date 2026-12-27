package io.github.syamaydev.simaung;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

/**
 * Pengenalan suara untuk aplikasi Android. WebView tidak punya Web Speech API, jadi
 * src/lib/nativeSpeech.js memakai plugin ini lewat event yang meniru SpeechRecognition:
 * "start" → "partial" {text}* → "result" {text} | "error" {error} → "end".
 * Setiap event membawa "token" dari start({token}); halaman mengabaikan event milik sesi lain.
 * Kode error memakai nama Web Speech (not-allowed, no-speech, network, …) agar pesan di
 * aplikasi tetap sama. Audio tidak disimpan: hanya teks yang dikirim ke halaman.
 * Semua status hanya diubah di main thread (syarat SpeechRecognizer).
 *
 * Banyak HP (terutama dengan layanan suara bawaan merek) menolak SpeechRecognizer di latar
 * walaupun izin mikrofon SI-MAUNG sudah diberikan: layanan pengenal suaranya sendiri tidak
 * punya izin mikrofon, terputus, atau tidak pernah menjawab. Kode error itu dibedakan
 * ("service-not-allowed", "unavailable") dan halaman lalu memakai dialog suara bawaan
 * Android lewat dialog({lang}), yang mengurus izinnya sendiri.
 */
@CapacitorPlugin(name = "Speech", permissions = { @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone") })
public class SpeechPlugin extends Plugin {

    private final Handler main = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    /** Sesi yang sedang mendengar (null bila tidak ada). */
    private Session active;

    private final class Session {

        final String token;
        String lastPartial = "";
        boolean ended = false;
        boolean ready = false;
        boolean stopping = false;

        Session(String token) {
            this.token = token;
        }

        void emit(String event, String key, String value) {
            JSObject data = new JSObject();
            data.put("token", token);
            if (key != null) data.put(key, value);
            notifyListeners(event, data);
        }

        /** Kirim error (boleh null) lalu "end" — tepat sekali per sesi. */
        void finish(String error) {
            if (ended) return;
            ended = true;
            if (error != null) emit("error", "error", error);
            emit("end", null, null);
            if (active == this) {
                active = null;
                destroyRecognizer();
            }
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "micPermission");
            return;
        }
        begin(call);
    }

    @PermissionCallback
    private void micPermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            begin(call);
            return;
        }
        Session s = new Session(call.getString("token", ""));
        call.resolve();
        main.post(() -> s.finish("not-allowed"));
    }

    private void begin(PluginCall call) {
        Session s = new Session(call.getString("token", ""));
        String lang = call.getString("lang", "id-ID");
        boolean partial = Boolean.TRUE.equals(call.getBoolean("partialResults", true));
        main.post(() -> {
            if (active != null) active.finish("aborted");
            call.resolve();
            if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                s.finish("unavailable");
                return;
            }
            active = s;
            recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new Listener(s));
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, partial);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
            try {
                recognizer.startListening(intent);
            } catch (RuntimeException e) {
                s.finish("busy");
                return;
            }
            main.postDelayed(() -> {
                if (active == s && !s.ready) s.finish("unavailable"); // layanan tidak menjawab
            }, 5000);
        });
    }

    /**
     * Dialog suara bawaan Android ("Bicara sekarang") — cadangan saat pengenal suara di latar
     * ditolak/terputus. Menghasilkan {text} (kosong bila dibatalkan); ditolak bila HP tidak
     * punya aplikasi pengenal suara sama sekali.
     */
    @PluginMethod
    public void dialog(PluginCall call) {
        String lang = call.getString("lang", "id-ID");
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Ucapkan transaksimu, misalnya “beli kopi 25 ribu”");
        if (intent.resolveActivity(getContext().getPackageManager()) == null) {
            call.unavailable("Tidak ada aplikasi pengenal suara");
            return;
        }
        try {
            startActivityForResult(call, intent, "dialogResult");
        } catch (RuntimeException e) {
            call.unavailable("Dialog suara tidak bisa dibuka");
        }
    }

    @ActivityCallback
    private void dialogResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject out = new JSObject();
        String text = "";
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> list = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (list != null && !list.isEmpty() && list.get(0) != null) text = list.get(0).trim();
        }
        out.put("text", text);
        out.put("cancelled", result.getResultCode() != Activity.RESULT_OK);
        call.resolve(out);
    }

    /** Halaman izin aplikasi pengenal suara HP (mis. Google), agar mikrofonnya bisa dinyalakan. */
    @PluginMethod
    public void openRecognizerSettings(PluginCall call) {
        String pkg = null;
        String service = Settings.Secure.getString(getContext().getContentResolver(), "voice_recognition_service");
        if (service != null && !service.isEmpty()) {
            ComponentName cn = ComponentName.unflattenFromString(service);
            if (cn != null) pkg = cn.getPackageName();
        }
        if (pkg == null) pkg = "com.google.android.googlequicksearchbox";
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", pkg, null));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getActivity().startActivity(intent);
            JSObject out = new JSObject();
            out.put("package", pkg);
            call.resolve(out);
        } catch (RuntimeException e) {
            call.reject("Pengaturan pengenal suara tidak bisa dibuka");
        }
    }

    /** Berhenti mendengar; yang sudah terdengar tetap dikirim sebagai hasil. */
    @PluginMethod
    public void stop(PluginCall call) {
        String token = call.getString("token", "");
        main.post(() -> {
            if (recognizer != null && active != null && active.token.equals(token)) {
                active.stopping = true;
                recognizer.stopListening();
            }
            call.resolve();
        });
    }

    /** Batalkan tanpa hasil (hanya sesi dengan token itu). */
    @PluginMethod
    public void abort(PluginCall call) {
        String token = call.getString("token", "");
        main.post(() -> {
            if (active != null && active.token.equals(token)) active.finish("aborted");
            call.resolve();
        });
    }

    @Override
    protected void handleOnPause() {
        // Jangan biarkan mikrofon terbuka saat aplikasi ditinggalkan.
        main.post(() -> {
            if (active != null) active.finish("aborted");
        });
    }

    /**
     * Halaman info aplikasi (Izin → Mikrofon). Dipakai bila izin mikrofon sudah ditolak permanen:
     * Android tidak lagi menampilkan dialog izin, jadi pengguna dibawa langsung ke tempat menyalakannya.
     */
    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Pengaturan aplikasi tidak bisa dibuka");
        }
    }

    @Override
    protected void handleOnDestroy() {
        main.post(this::destroyRecognizer);
    }

    private void destroyRecognizer() {
        if (recognizer == null) return;
        try {
            recognizer.cancel();
            recognizer.destroy();
        } catch (RuntimeException ignored) {
            // sudah dilepas
        }
        recognizer = null;
    }

    private static String firstText(Bundle results) {
        if (results == null) return "";
        ArrayList<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return list == null || list.isEmpty() || list.get(0) == null ? "" : list.get(0).trim();
    }

    static String errorCode(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                // izin SI-MAUNG sudah dicek sebelum mulai: yang menolak adalah layanan pengenal suaranya
                return "service-not-allowed";
            case 10: // ERROR_TOO_MANY_REQUESTS (API 31)
            case 11: // ERROR_SERVER_DISCONNECTED (API 31)
                return "unavailable";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
            case SpeechRecognizer.ERROR_SERVER:
                return "network";
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "no-speech";
            case SpeechRecognizer.ERROR_AUDIO:
                return "audio-capture";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "busy";
            case SpeechRecognizer.ERROR_CLIENT:
                return "aborted"; // dihentikan dari sisi aplikasi
            case 12: // ERROR_LANGUAGE_NOT_SUPPORTED (API 31)
            case 13: // ERROR_LANGUAGE_UNAVAILABLE (API 31)
                return "language-not-supported";
            default:
                return "error";
        }
    }

    private final class Listener implements RecognitionListener {

        private final Session s;

        Listener(Session s) {
            this.s = s;
        }

        private boolean stale() {
            return active != s;
        }

        @Override
        public void onReadyForSpeech(Bundle params) {
            if (stale()) return;
            s.ready = true;
            s.emit("start", null, null);
        }

        @Override
        public void onPartialResults(Bundle partialResults) {
            if (stale()) return;
            String text = firstText(partialResults);
            if (!text.isEmpty()) {
                s.lastPartial = text;
                s.emit("partial", "text", text);
            }
        }

        @Override
        public void onResults(Bundle results) {
            if (stale()) return;
            String text = firstText(results);
            if (text.isEmpty()) text = s.lastPartial;
            if (text.isEmpty()) {
                s.finish("no-speech");
            } else {
                s.emit("result", "text", text);
                s.finish(null);
            }
        }

        @Override
        public void onError(int error) {
            if (stale()) return;
            // Beberapa mesin melapor "tidak cocok" setelah stop() padahal sebagian kalimat sudah terdengar.
            boolean silent = error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT;
            if (silent && !s.lastPartial.isEmpty()) {
                s.emit("result", "text", s.lastPartial);
                s.finish(null);
            } else if (error == SpeechRecognizer.ERROR_CLIENT && !s.stopping) {
                // tidak dibatalkan oleh aplikasi: layanan pengenal suaranya yang gagal
                s.finish("unavailable");
            } else {
                s.finish(errorCode(error));
            }
        }

        @Override
        public void onBeginningOfSpeech() {}

        @Override
        public void onRmsChanged(float rmsdB) {}

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {}

        @Override
        public void onEvent(int eventType, Bundle params) {}
    }
}

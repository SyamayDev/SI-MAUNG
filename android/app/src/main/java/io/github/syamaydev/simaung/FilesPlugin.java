package io.github.syamaydev.simaung;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Ekspor file dari aplikasi (CSV transaksi). WebView Capacitor tidak mengunduh blob: URL,
 * jadi halaman mengirim teksnya ke sini:
 *   saveToDownloads({name, mime, text}) → folder Download/SI-MAUNG (Android 10+, tanpa izin penyimpanan)
 *   share({name, mime, text, title})    → lembar Bagikan (Drive, WhatsApp, email, …) lewat FileProvider
 */
@CapacitorPlugin(name = "Files")
public class FilesPlugin extends Plugin {

    private static final String FOLDER = Environment.DIRECTORY_DOWNLOADS + "/SI-MAUNG";

    @PluginMethod
    public void saveToDownloads(PluginCall call) {
        String name = safeName(call.getString("name", "SI-MAUNG.csv"));
        String mime = call.getString("mime", "text/csv");
        String text = call.getString("text", "");
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            // Android 9 ke bawah butuh izin penyimpanan; halaman memakai share() sebagai gantinya.
            call.unavailable("Simpan ke Download butuh Android 10 atau lebih baru");
            return;
        }
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        values.put(MediaStore.MediaColumns.RELATIVE_PATH, FOLDER);
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = null;
        try {
            uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new IOException("MediaStore menolak berkas");
            try (OutputStream out = resolver.openOutputStream(uri)) {
                if (out == null) throw new IOException("Berkas tidak bisa ditulis");
                out.write(text.getBytes(StandardCharsets.UTF_8));
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.MediaColumns.IS_PENDING, 0);
            resolver.update(uri, done, null, null);
            JSObject result = new JSObject();
            result.put("location", FOLDER + "/" + name);
            result.put("uri", uri.toString());
            call.resolve(result);
        } catch (IOException | RuntimeException e) {
            if (uri != null) resolver.delete(uri, null, null);
            call.reject("Berkas gagal disimpan: " + e.getMessage());
        }
    }

    @PluginMethod
    public void share(PluginCall call) {
        String name = safeName(call.getString("name", "SI-MAUNG.csv"));
        String mime = call.getString("mime", "text/csv");
        String text = call.getString("text", "");
        String title = call.getString("title", "Bagikan berkas");
        try {
            File dir = new File(getContext().getCacheDir(), "exports");
            if (!dir.exists() && !dir.mkdirs()) throw new IOException("Folder sementara tidak bisa dibuat");
            File file = new File(dir, name);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(text.getBytes(StandardCharsets.UTF_8));
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.putExtra(Intent.EXTRA_SUBJECT, name);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent chooser = Intent.createChooser(send, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(chooser);
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("Berkas gagal dibagikan: " + e.getMessage());
        }
    }

    /** Nama berkas tanpa garis miring atau karakter yang ditolak sistem berkas. */
    private static String safeName(String name) {
        String clean = name.replaceAll("[\\\\/:*?\"<>|]", "-").trim();
        return clean.isEmpty() ? "SI-MAUNG.csv" : clean;
    }
}

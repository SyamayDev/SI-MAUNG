package io.github.syamaydev.simaung;

import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Warna di belakang status bar & navigation bar mengikuti tema halaman (krem/terang atau navy/gelap).
 * WebView dipasang di antara kedua bar (SystemBars insetsHandling "native"), jadi yang terlihat di
 * area bar adalah latar jendela; ikon bar diatur halaman lewat SystemBars.setStyle.
 */
@CapacitorPlugin(name = "SystemColors")
public class SystemColorsPlugin extends Plugin {

    @PluginMethod
    public void setBackground(PluginCall call) {
        int color;
        try {
            color = Color.parseColor(call.getString("color", "#0d1436"));
        } catch (IllegalArgumentException e) {
            call.reject("Warna tidak valid");
            return;
        }
        getActivity().runOnUiThread(() -> {
            Window window = getActivity().getWindow();
            // Android 15+ (edge-to-edge): bar transparan, yang tampak latar jendela.
            View decor = window.getDecorView();
            decor.setBackgroundColor(color);
            // Android ≤ 14: warna bar itu sendiri.
            if (Build.VERSION.SDK_INT < 35) {
                window.setStatusBarColor(color);
                window.setNavigationBarColor(color);
            }
            call.resolve();
        });
    }
}

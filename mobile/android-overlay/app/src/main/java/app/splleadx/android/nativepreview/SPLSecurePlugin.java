package app.splleadx.android.nativepreview;

import android.app.Activity;
import android.content.Intent;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "SPLSecure")
public final class SPLSecurePlugin extends Plugin {
    private static final String KEY_ALIAS = "spl_leadx_auth_aes_v1";
    private static final String KEY_PREFIX = "sb-iquauabpgpacfzsajkdf-auth-token";
    private static final int MAX_BYTES = 10 * 1024 * 1024;

    @PluginMethod public void notificationsEnabled(PluginCall call) {
        JSObject result = new JSObject();
        result.put("enabled", androidx.core.app.NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        call.resolve(result);
    }

    private boolean allowedKey(String key) {
        return key != null && key.length() <= 120
            && (key.equals("spl_leadx_trusted_device_v2") || key.startsWith(KEY_PREFIX))
            && key.matches("[a-zA-Z0-9_-]+");
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("spl_secure_auth", Context.MODE_PRIVATE);
    }

    private synchronized SecretKey getKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(KEY_ALIAS)) return (SecretKey) ks.getKey(KEY_ALIAS, null);
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).build());
        return generator.generateKey();
    }

    @PluginMethod public void getItem(PluginCall call) {
        String key = call.getString("key");
        if (!allowedKey(key)) { call.reject("Invalid auth storage key."); return; }
        try {
            String encoded = prefs().getString(key, null);
            JSObject result = new JSObject();
            if (encoded == null) { result.put("value", JSONObject.NULL); call.resolve(result); return; }
            String[] parts = encoded.split(":", 2);
            if (parts.length != 2) throw new IllegalStateException();
            byte[] iv = Base64.decode(parts[0], Base64.NO_WRAP);
            byte[] ciphertext = Base64.decode(parts[1], Base64.NO_WRAP);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, getKey(), new GCMParameterSpec(128, iv));
            cipher.updateAAD(key.getBytes(StandardCharsets.UTF_8));
            result.put("value", new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8));
            call.resolve(result);
        } catch (Exception e) {
            // Corrupted or invalidated Keystore data must never fall back to plaintext.
            prefs().edit().remove(key).apply();
            call.reject("Protected session could not be read. Sign in again.");
        }
    }

    @PluginMethod public void setItem(PluginCall call) {
        String key = call.getString("key");
        String value = call.getString("value");
        if (!allowedKey(key) || value == null || value.length() > 256 * 1024) {
            call.reject("Invalid auth storage data."); return;
        }
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, getKey());
            cipher.updateAAD(key.getBytes(StandardCharsets.UTF_8));
            byte[] encrypted = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
            String stored = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + ":" +
                Base64.encodeToString(encrypted, Base64.NO_WRAP);
            if (!prefs().edit().putString(key, stored).commit()) throw new IllegalStateException();
            call.resolve();
        } catch (Exception e) { call.reject("Protected session could not be saved."); }
    }

    @PluginMethod public void removeItem(PluginCall call) {
        String key = call.getString("key");
        if (!allowedKey(key)) { call.reject("Invalid auth storage key."); return; }
        if (!prefs().edit().remove(key).commit()) { call.reject("Protected session could not be removed."); return; }
        call.resolve();
    }

    @Override public Boolean shouldOverrideLoad(Uri uri) {
        // Permit HTTPS navigation handling by Capacitor only. The runtime opens non-local
        // origins in the system browser because no external allowNavigation host is configured.
        return "https".equals(uri.getScheme()) ? null : Boolean.TRUE;
    }

    @PluginMethod public void saveDocument(PluginCall call) {
        String filename = call.getString("filename");
        String mime = call.getString("mimeType");
        String data = call.getString("data");
        if (filename == null || filename.startsWith(".") || !filename.matches("[A-Za-z0-9_.-]{1,100}\\.(png|pdf)") ||
            data == null || data.length() > (MAX_BYTES * 4L / 3L + 8) ||
            !("image/png".equals(mime) && filename.endsWith(".png") || "application/pdf".equals(mime) && filename.endsWith(".pdf"))) {
            call.reject("Invalid card file."); return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mime);
        intent.putExtra(Intent.EXTRA_TITLE, filename);
        try { startActivityForResult(call, intent, "documentResult"); }
        catch (Exception e) { call.reject("No document picker is available."); }
    }

    @ActivityCallback private void documentResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            JSObject status = new JSObject(); status.put("saved", false); call.resolve(status); return;
        }
        try {
            byte[] data = Base64.decode(call.getString("data"), Base64.DEFAULT);
            if (data.length > MAX_BYTES) throw new IllegalArgumentException();
            try (OutputStream stream = getContext().getContentResolver().openOutputStream(result.getData().getData(), "w")) {
                if (stream == null) throw new IllegalStateException();
                stream.write(data);
            }
            JSObject status = new JSObject(); status.put("saved", true); call.resolve(status);
        } catch (Exception e) { call.reject("Card could not be saved."); }
    }
}

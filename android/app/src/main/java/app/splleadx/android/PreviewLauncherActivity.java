package app.splleadx.android;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsIntent;

/**
 * A native, recoverable entry screen for the unassociated preview package.
 * The official HTTPS origin is fixed; no URL from an exported Intent is trusted.
 * Credentials, camera permissions and website storage stay with the system browser.
 */
public final class PreviewLauncherActivity extends Activity {
    private static final int BACKGROUND = Color.rgb(8, 14, 28);
    private static final int GOLD = Color.rgb(231, 199, 108);
    private static final int MUTED = Color.rgb(169, 189, 202);
    private static final String ATTEMPTED = "attempted";
    private TextView status;
    private boolean attempted;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        attempted = savedInstanceState != null && savedInstanceState.getBoolean(ATTEMPTED);
        createScreen();
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && !attempted && !isFinishing() && !isDestroyed()) {
            attempted = true;
            status.post(() -> {
                if (!isFinishing() && !isDestroyed() && hasWindowFocus()) openWebsite(true);
            });
        }
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        state.putBoolean(ATTEMPTED, true);
        super.onSaveInstanceState(state);
    }

    private void openWebsite(boolean customTab) {
        attempted = true;
        Uri url = Uri.parse(getString(R.string.start_url));
        if (!"https".equals(url.getScheme()) || !"splleadx.vercel.app".equals(url.getHost())) {
            status.setText("The official website address is invalid. Please contact support.");
            return;
        }
        if (customTab) {
            try {
                CustomTabColorSchemeParams colors = new CustomTabColorSchemeParams.Builder()
                        .setToolbarColor(BACKGROUND).setNavigationBarColor(BACKGROUND).build();
                CustomTabsIntent tab = new CustomTabsIntent.Builder()
                        .setDefaultColorSchemeParams(colors).setShowTitle(true).build();
                tab.launchUrl(this, url);
                status.setText("If the site did not open, try Open in browser.");
                return;
            } catch (ActivityNotFoundException | SecurityException ignored) {
                // Browser may be missing, disabled, or unable to handle Custom Tabs.
            } catch (RuntimeException ignored) {
                // Recover from vendor-specific launch failures, without bypassing browser security.
            }
        }
        try {
            Intent browser = new Intent(Intent.ACTION_VIEW, url);
            browser.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(browser);
            status.setText("If the site did not open, check your internet connection and try again.");
        } catch (RuntimeException ignored) {
            status.setText("No compatible browser is available. Enable or update your Android browser, then retry.");
        }
    }

    private void createScreen() {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(BACKGROUND);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(dp(28), dp(36), dp(28), dp(36));
        scroll.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        scroll.addView(root, new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.spl_leadx_icon);
        logo.setContentDescription(getString(R.string.app_name));
        root.addView(logo, new LinearLayout.LayoutParams(dp(96), dp(96)));
        TextView title = text("SPL LEADX", 28, GOLD);
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        add(root, title, 24);
        add(root, text("Your secure digital partner account", 16, Color.WHITE), 8);
        status = text(attempted ? "Tap Open SPL LEADX to continue." : "Opening the official SPL LEADX website…", 15, MUTED);
        status.setMinLines(3);
        status.setAccessibilityLiveRegion(android.view.View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(root, status, 24);
        Button open = button("Open SPL LEADX", GOLD, BACKGROUND);
        open.setOnClickListener(v -> openWebsite(true));
        add(root, open, 24);
        Button browser = button("Open in browser", Color.rgb(26, 49, 64), Color.WHITE);
        browser.setOnClickListener(v -> openWebsite(false));
        add(root, browser, 12);
        add(root, text("splleadx.vercel.app", 12, MUTED), 24);
        setContentView(scroll);
    }

    private TextView text(String value, int sp, int color) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(sp);
        view.setTextColor(color);
        view.setGravity(Gravity.CENTER);
        return view;
    }

    private Button button(String value, int background, int foreground) {
        Button button = new Button(this);
        button.setText(value);
        button.setAllCaps(false);
        button.setTextSize(16);
        button.setTextColor(foreground);
        button.setMinHeight(dp(52));
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(background);
        shape.setCornerRadius(dp(16));
        button.setBackgroundTintList(ColorStateList.valueOf(background));
        button.setBackground(shape);
        return button;
    }

    private void add(LinearLayout parent, android.view.View child, int margin) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.topMargin = dp(margin);
        parent.addView(child, params);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}

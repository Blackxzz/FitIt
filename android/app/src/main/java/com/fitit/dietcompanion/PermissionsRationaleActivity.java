package com.fitit.dietcompanion;

import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;

public class PermissionsRationaleActivity extends AppCompatActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER_VERTICAL);
        layout.setBackgroundColor(Color.parseColor("#09090B"));
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        layout.setPadding(pad, pad, pad, pad);

        TextView title = new TextView(this);
        title.setText("FIT-IT Health Connect Access");
        title.setTextColor(Color.parseColor("#F4F5F6"));
        title.setTextSize(20f);
        title.setPadding(0, 0, 0, pad / 2);

        TextView body = new TextView(this);
        body.setText(
            "FIT-IT reads steps, heart rate, SpO2, walking distance, active calories, and exercise sessions from Android Health Connect (synced from your boAt Watch / boAt Crest app).\n\n" +
            "Your data stays strictly on your phone inside localStorage to track your daily 30-day goals and post-meal walks. FIT-IT does not upload or share your health data with any third-party servers."
        );
        body.setTextColor(Color.parseColor("#9CA6A2"));
        body.setTextSize(14f);
        body.setPadding(0, 0, 0, pad);

        Button closeBtn = new Button(this);
        closeBtn.setText("Got it");
        closeBtn.setBackgroundColor(Color.parseColor("#147C5B"));
        closeBtn.setTextColor(Color.WHITE);
        closeBtn.setOnClickListener(v -> finish());

        layout.addView(title);
        layout.addView(body);
        layout.addView(closeBtn);
        setContentView(layout);
    }
}

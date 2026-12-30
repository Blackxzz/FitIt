package com.fitit.dietcompanion;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(Color.parseColor("#09090B")),
            SystemBarStyle.dark(Color.parseColor("#09090B"))
        );
        super.onCreate(savedInstanceState);
    }
}

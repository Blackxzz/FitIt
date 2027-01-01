package com.fitit.dietcompanion;

import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResultLauncher;
import androidx.health.connect.client.HealthConnectClient;
import androidx.health.connect.client.PermissionController;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Set;

@CapacitorPlugin(name = "HealthConnect")
public class HealthConnectPlugin extends Plugin {
    private ActivityResultLauncher<Set<String>> permissionLauncher;
    private PluginCall pendingPermissionCall;

    @Override
    public void load() {
        super.load();
        permissionLauncher = getActivity().registerForActivityResult(
            PermissionController.createRequestPermissionResultContract(),
            granted -> {
                if (pendingPermissionCall == null) return;
                PluginCall call = pendingPermissionCall;
                pendingPermissionCall = null;

                Set<String> required = HealthConnectHelper.INSTANCE.getREQUIRED_PERMISSIONS();
                JSObject ret = new JSObject();
                ret.put("grantedCount", granted.size());
                ret.put("requiredCount", required.size());
                ret.put("hasAny", !granted.isEmpty());
                ret.put("allGranted", granted.containsAll(required));
                call.resolve(ret);
            }
        );
    }

    @PluginMethod
    public void getAvailability(PluginCall call) {
        String status = HealthConnectHelper.getAvailabilityStatus(getContext());
        JSObject ret = new JSObject();
        ret.put("status", status);
        ret.put("available", "available".equals(status));
        call.resolve(ret);
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        String status = HealthConnectHelper.getAvailabilityStatus(getContext());
        if (!"available".equals(status)) {
            JSObject ret = new JSObject();
            ret.put("grantedCount", 0);
            ret.put("requiredCount", HealthConnectHelper.INSTANCE.getREQUIRED_PERMISSIONS().size());
            ret.put("hasAny", false);
            ret.put("allGranted", false);
            call.resolve(ret);
            return;
        }
        HealthConnectHelper.checkPermissions(getContext(), new PermissionsCallback() {
            @Override
            public void onResult(Set<String> granted, Set<String> required) {
                JSObject ret = new JSObject();
                ret.put("grantedCount", granted.size());
                ret.put("requiredCount", required.size());
                ret.put("hasAny", !granted.isEmpty());
                ret.put("allGranted", granted.containsAll(required));
                call.resolve(ret);
            }

            @Override
            public void onError(String error) {
                call.reject(error);
            }
        });
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        String status = HealthConnectHelper.getAvailabilityStatus(getContext());
        if (!"available".equals(status)) {
            call.reject("Health Connect is not available on this device (" + status + ").");
            return;
        }
        if (pendingPermissionCall != null) {
            pendingPermissionCall.reject("Superseded by a newer Health Connect permission request.");
        }
        pendingPermissionCall = call;
        Set<String> required = HealthConnectHelper.INSTANCE.getREQUIRED_PERMISSIONS();
        getActivity().runOnUiThread(() -> permissionLauncher.launch(required));
    }

    @PluginMethod
    public void readDailyMetrics(PluginCall call) {
        String date = call.getString("date", "");
        String status = HealthConnectHelper.getAvailabilityStatus(getContext());
        if (!"available".equals(status)) {
            call.reject("Health Connect is not available on this device.");
            return;
        }
        HealthConnectHelper.readDailyMetrics(getContext(), date, new MetricsCallback() {
            @Override
            public void onSuccess(HealthMetricsResult result) {
                JSObject ret = new JSObject();
                ret.put("date", result.getDate());
                ret.put("steps", result.getSteps());
                ret.put("distanceMeters", result.getDistanceMeters());
                ret.put("caloriesKcal", result.getCaloriesKcal());
                ret.put("caloriesType", result.getCaloriesType());
                if (result.getHeartRateLatestBpm() != null) {
                    ret.put("heartRateLatestBpm", result.getHeartRateLatestBpm());
                }
                if (result.getHeartRateAvgBpm() != null) {
                    ret.put("heartRateAvgBpm", result.getHeartRateAvgBpm());
                }
                if (result.getHeartRateMinBpm() != null) {
                    ret.put("heartRateMinBpm", result.getHeartRateMinBpm());
                }
                if (result.getHeartRateMaxBpm() != null) {
                    ret.put("heartRateMaxBpm", result.getHeartRateMaxBpm());
                }
                if (result.getSpo2LatestPct() != null) {
                    ret.put("spo2LatestPct", result.getSpo2LatestPct());
                }
                ret.put("exerciseMinutes", result.getExerciseMinutes());
                ret.put("lastSyncedAt", result.getLastSyncedAt());
                JSArray arr = new JSArray();
                for (String pkg : result.getSourcePackages()) {
                    arr.put(pkg);
                }
                ret.put("sourcePackages", arr);
                call.resolve(ret);
            }

            @Override
            public void onError(String error) {
                call.reject(error);
            }
        });
    }

    @PluginMethod
    public void openHealthConnectSettings(PluginCall call) {
        try {
            Intent intent = new Intent(HealthConnectHelper.getSettingsAction());
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent fallback = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.apps.healthdata"));
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
                call.resolve();
            } catch (Exception ex) {
                call.reject("Could not open Health Connect settings.");
            }
        }
    }

    @PluginMethod
    public void openBoatApp(PluginCall call) {
        try {
            Intent launch = getContext().getPackageManager().getLaunchIntentForPackage("com.coveiot.android.boat");
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(launch);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                call.resolve(ret);
                return;
            }
            JSObject ret = new JSObject();
            ret.put("opened", false);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Could not open boAt Crest app.");
        }
    }
}

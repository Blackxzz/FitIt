package com.fitit.dietcompanion

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.OxygenSaturationRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.reflect.KClass

data class HealthMetricsResult(
    val date: String,
    val steps: Long,
    val distanceMeters: Double,
    val caloriesKcal: Double,
    val caloriesType: String,
    val heartRateLatestBpm: Long?,
    val heartRateAvgBpm: Long?,
    val heartRateMinBpm: Long?,
    val heartRateMaxBpm: Long?,
    val spo2LatestPct: Double?,
    val exerciseMinutes: Int,
    val lastSyncedAt: String,
    val sourcePackages: List<String>
)

interface MetricsCallback {
    fun onSuccess(result: HealthMetricsResult)
    fun onError(error: String)
}

interface PermissionsCallback {
    fun onResult(granted: Set<String>, required: Set<String>)
    fun onError(error: String)
}

object HealthConnectHelper {
    val REQUIRED_PERMISSIONS: Set<String> = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(DistanceRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(OxygenSaturationRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class)
    )

    private val scope = CoroutineScope(Dispatchers.IO)

    @JvmStatic
    fun getSettingsAction(): String {
        return HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS
    }

    @JvmStatic
    fun getAvailabilityStatus(context: Context): String {
        return when (HealthConnectClient.getSdkStatus(context)) {
            HealthConnectClient.SDK_AVAILABLE -> "available"
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "update_required"
            else -> "unavailable"
        }
    }

    @JvmStatic
    fun checkPermissions(context: Context, callback: PermissionsCallback) {
        scope.launch {
            try {
                val client = HealthConnectClient.getOrCreate(context)
                val granted = client.permissionController.getGrantedPermissions()
                callback.onResult(granted, REQUIRED_PERMISSIONS)
            } catch (e: Exception) {
                callback.onError(e.message ?: "Failed to check Health Connect permissions.")
            }
        }
    }

    @JvmStatic
    fun readDailyMetrics(context: Context, dateStr: String, callback: MetricsCallback) {
        scope.launch {
            try {
                val client = HealthConnectClient.getOrCreate(context)
                val zone = ZoneId.systemDefault()
                val targetDate = try {
                    LocalDate.parse(dateStr)
                } catch (_: Exception) {
                    LocalDate.now(zone)
                }
                val startTime: Instant = targetDate.atStartOfDay(zone).toInstant()
                val now = Instant.now()
                val endOfDay = targetDate.plusDays(1).atStartOfDay(zone).toInstant()
                val endTime: Instant = if (endOfDay.isAfter(now) && targetDate == LocalDate.now(zone)) {
                    now
                } else {
                    endOfDay
                }
                val range = TimeRangeFilter.between(startTime, endTime)
                val sources = linkedSetOf<String>()

                val granted = client.permissionController.getGrantedPermissions()

                var steps = 0L
                if (granted.contains(HealthPermission.getReadPermission(StepsRecord::class))) {
                    val agg = client.aggregate(
                        AggregateRequest(
                            metrics = setOf(StepsRecord.COUNT_TOTAL),
                            timeRangeFilter = range
                        )
                    )
                    steps = agg[StepsRecord.COUNT_TOTAL] ?: 0L
                    agg.dataOrigins.forEach { sources.add(it.packageName) }
                }

                var distanceMeters = 0.0
                if (granted.contains(HealthPermission.getReadPermission(DistanceRecord::class))) {
                    val agg = client.aggregate(
                        AggregateRequest(
                            metrics = setOf(DistanceRecord.DISTANCE_TOTAL),
                            timeRangeFilter = range
                        )
                    )
                    distanceMeters = agg[DistanceRecord.DISTANCE_TOTAL]?.inMeters ?: 0.0
                    agg.dataOrigins.forEach { sources.add(it.packageName) }
                }

                var caloriesKcal = 0.0
                var caloriesType = "active"
                if (granted.contains(HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class))) {
                    val agg = client.aggregate(
                        AggregateRequest(
                            metrics = setOf(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL),
                            timeRangeFilter = range
                        )
                    )
                    caloriesKcal = agg[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0
                    agg.dataOrigins.forEach { sources.add(it.packageName) }
                }
                if (caloriesKcal <= 0.0 && granted.contains(HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class))) {
                    val agg = client.aggregate(
                        AggregateRequest(
                            metrics = setOf(TotalCaloriesBurnedRecord.ENERGY_TOTAL),
                            timeRangeFilter = range
                        )
                    )
                    caloriesKcal = agg[TotalCaloriesBurnedRecord.ENERGY_TOTAL]?.inKilocalories ?: 0.0
                    if (caloriesKcal > 0.0) caloriesType = "total"
                    agg.dataOrigins.forEach { sources.add(it.packageName) }
                }

                var hrLatest: Long? = null
                var hrAvg: Long? = null
                var hrMin: Long? = null
                var hrMax: Long? = null
                if (granted.contains(HealthPermission.getReadPermission(HeartRateRecord::class))) {
                    val hrRecords = readAll(client, HeartRateRecord::class, range)
                    val allSamples = hrRecords.flatMap { rec ->
                        sources.add(rec.metadata.dataOrigin.packageName)
                        rec.samples
                    }.sortedBy { it.time }
                    if (allSamples.isNotEmpty()) {
                        hrLatest = allSamples.last().beatsPerMinute
                        hrMin = allSamples.minOf { it.beatsPerMinute }
                        hrMax = allSamples.maxOf { it.beatsPerMinute }
                        hrAvg = Math.round(allSamples.map { it.beatsPerMinute }.average())
                    }
                }

                var spo2Latest: Double? = null
                if (granted.contains(HealthPermission.getReadPermission(OxygenSaturationRecord::class))) {
                    val spo2Records = readAll(client, OxygenSaturationRecord::class, range)
                    if (spo2Records.isNotEmpty()) {
                        val latest = spo2Records.maxByOrNull { it.time }
                        if (latest != null) {
                            sources.add(latest.metadata.dataOrigin.packageName)
                            spo2Latest = latest.percentage.value
                        }
                    }
                }

                var exerciseMinutes = 0
                if (granted.contains(HealthPermission.getReadPermission(ExerciseSessionRecord::class))) {
                    val sessions = readAll(client, ExerciseSessionRecord::class, range)
                    sessions.forEach { s ->
                        sources.add(s.metadata.dataOrigin.packageName)
                        val mins = Duration.between(s.startTime, s.endTime).toMinutes().toInt()
                        if (mins > 0) exerciseMinutes += mins
                    }
                }

                callback.onSuccess(
                    HealthMetricsResult(
                        date = targetDate.toString(),
                        steps = steps,
                        distanceMeters = distanceMeters,
                        caloriesKcal = caloriesKcal,
                        caloriesType = caloriesType,
                        heartRateLatestBpm = hrLatest,
                        heartRateAvgBpm = hrAvg,
                        heartRateMinBpm = hrMin,
                        heartRateMaxBpm = hrMax,
                        spo2LatestPct = spo2Latest,
                        exerciseMinutes = exerciseMinutes,
                        lastSyncedAt = Instant.now().toString(),
                        sourcePackages = sources.toList()
                    )
                )
            } catch (e: Exception) {
                callback.onError(e.message ?: "Failed to read Health Connect metrics.")
            }
        }
    }

    private suspend fun <T : androidx.health.connect.client.records.Record> readAll(
        client: HealthConnectClient,
        recordType: KClass<T>,
        range: TimeRangeFilter
    ): List<T> {
        val result = mutableListOf<T>()
        var pageToken: String? = null
        var guard = 0
        do {
            val response = client.readRecords(
                ReadRecordsRequest(
                    recordType = recordType,
                    timeRangeFilter = range,
                    pageSize = 500,
                    pageToken = pageToken
                )
            )
            result.addAll(response.records)
            pageToken = response.pageToken
            guard += 1
        } while (pageToken != null && guard < 10)
        return result
    }
}

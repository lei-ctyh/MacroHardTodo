package com.macrohardtodo.app.widget

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.os.Build
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import android.util.Log
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** JS 数据变更后触发桌面小组件即时刷新。 */
class TodoWidgetModule(
    private val context: ReactApplicationContext,
) : ReactContextBaseJavaModule(context) {

    override fun getName(): String = "TodoWidgetBridge"

    @ReactMethod
    fun refresh() {
        runCatching {
            TodoV6WidgetProvider.refresh(context)
        }.onFailure {
            Log.e("TodoWidget", "Failed to refresh widget", it)
        }
    }

    /** Only queried during user-initiated diagnostics export. Never read traces or descriptions. */
    @ReactMethod
    fun recentAbnormalExits(promise: Promise) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            promise.resolve(Arguments.createArray())
            return
        }
        try {
            val results = Arguments.createArray()
            val manager = context.getSystemService(ActivityManager::class.java)
            val exits = manager?.getHistoricalProcessExitReasons(context.packageName, 0, 32).orEmpty()
            for (exit in exits) {
                val category = when (exit.reason) {
                    ApplicationExitInfo.REASON_ANR -> "anr"
                    ApplicationExitInfo.REASON_LOW_MEMORY -> "low-memory"
                    ApplicationExitInfo.REASON_CRASH -> "crash"
                    ApplicationExitInfo.REASON_CRASH_NATIVE -> "native-crash"
                    ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> "excessive-resource"
                    ApplicationExitInfo.REASON_INITIALIZATION_FAILURE -> "initialization"
                    ApplicationExitInfo.REASON_DEPENDENCY_DIED -> "dependency"
                    else -> continue
                }
                results.pushMap(Arguments.createMap().apply {
                    putString("stage", category)
                    putDouble("timestamp", exit.timestamp.toDouble())
                    putDouble("pssKb", exit.pss.toDouble())
                    putDouble("rssKb", exit.rss.toDouble())
                })
                if (results.size() == 5) break
            }
            promise.resolve(results)
        } catch (_: Exception) {
            promise.reject("EXIT_HISTORY_UNAVAILABLE", "Android exit history unavailable")
        }
    }
}

package com.buzingbee.capture

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/**
 * Registers BBCaptureModule. Add this to the app's ReactNativeHost packages list:
 *
 *   override fun getPackages(): List<ReactPackage> =
 *     PackageList(this).packages.apply { add(BBCapturePackage()) }
 *
 * (in MainApplication.kt, which `react-native init` generates).
 */
class BBCapturePackage : ReactPackage {
    override fun createNativeModules(ctx: ReactApplicationContext): List<NativeModule> =
        listOf(BBCaptureModule(ctx))

    override fun createViewManagers(ctx: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}

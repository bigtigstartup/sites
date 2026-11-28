package com.goatcam.app

import android.app.Application
import android.util.Log
import androidx.camera.camera2.Camera2Config
import androidx.camera.core.CameraXConfig
import androidx.camera.lifecycle.ProcessCameraProvider

class GoatCamApp : Application(), CameraXConfig.Provider {
    override fun onCreate() {
        super.onCreate()
        // Inicializa o CameraX em background o mais cedo possível (não bloqueia a UI).
        ProcessCameraProvider.getInstance(this)
    }

    override fun getCameraXConfig(): CameraXConfig =
        CameraXConfig.Builder.fromConfig(Camera2Config.defaultConfig())
            .setMinimumLoggingLevel(Log.ERROR)
            .build()
}

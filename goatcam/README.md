# GoatCam

Câmera Android nativa (Kotlin) focada em abertura rápida e gravação sem atraso.

- Foto: CameraX `CAPTURE_MODE_MINIMIZE_LATENCY`.
- Vídeo 1080p30: CameraX Recorder, H.264, ~12 Mbps.
- Vídeo 1080p60: Camera2 + MediaRecorder (H.264, 20 Mbps), recorder pré-preparado para início imediato. Só habilitado se o aparelho liberar 60fps para apps de terceiros (detectado na 1ª execução, tela "Info do dispositivo", botão **i**).
- Arquivos em `DCIM/GoatCam` via MediaStore.

## Build
```
./gradlew assembleDebug
# APK: app/build/outputs/apk/debug/app-debug.apk
```
Requer JDK 17+ e Android SDK (platform 34, build-tools 34.0.0). CI: `.github/workflows/build.yml` publica o APK como artifact.

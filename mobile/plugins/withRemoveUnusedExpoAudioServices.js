const { AndroidConfig, withAndroidManifest } = require("expo/config-plugins");

const unusedAudioServices = [
  "expo.modules.audio.service.AudioControlsService",
  "expo.modules.audio.service.AudioRecordingService"
];

module.exports = function withRemoveUnusedExpoAudioServices(config) {
  return withAndroidManifest(config, (androidConfig) => {
    const manifest = androidConfig.modResults.manifest;
    manifest.$ = {
      ...manifest.$,
      "xmlns:tools": "http://schemas.android.com/tools"
    };

    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(androidConfig.modResults);
    const existingServices = application.service ?? [];

    application.service = [
      ...existingServices.filter(
        (service) => !unusedAudioServices.includes(service.$?.["android:name"])
      ),
      ...unusedAudioServices.map((serviceName) => ({
        $: {
          "android:name": serviceName,
          "tools:node": "remove"
        }
      }))
    ];

    return androidConfig;
  });
};

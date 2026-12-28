MediaPipe Tasks Vision 1.5.0 and models (Face Landmarker, Pose Landmarker Lite, Selfie Segmenter) by Google, Apache License 2.0.

- Source: https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-1.5.0.tgz and https://storage.googleapis.com/mediapipe-models/
- Changed for MEPic: `vision_bundle.mjs` no longer sends usage logs, and its fallback download address is removed. When updating, apply the same change (`flush` in the logger class).

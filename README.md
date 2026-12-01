# Quick Rescue — Agentic Disaster Assessment & Response Command (ISRO DMSP)

A production-grade prototype aligned with the **ISRO Disaster Management Support Programme (DMSP)**, featuring **Live Records Mode** (real-time Open-Meteo rainfall/weather + NASA EONET v3 global natural hazard events), **Simulation Drill Mode** (Velachery / Adyar River Basin, Ennore Coastal Surge, and Mudichur–Tambaram Flash Flood), **Live Camera / UAV Edge Video & WebM Recording**, and an in-browser **API Key & Cloud Settings Manager**.

## System Architecture

### ASCII Pipeline Overview

```text
+-----------------------------------------------------------------------------+
| 1. MULTI-TEMPORAL & MULTISOURCE INGESTION (src/ingestion/ & src/data/)      |
|    UAV RGB | Cartosat-2S/3 Optical | EOS-04 C-Band SAR | HySIS Hyperspectral|
|    Open-Meteo Live Weather | NASA EONET v3 Open Global Hazard Feed          |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
| 2. EDGE VISION & DAMAGE ASSESSMENT (src/vision/)                            |
|    MediaPipe Tasks Vision (2-5 FPS Throttled) -> person/vehicle/building/   |
|    affected_area + intact/minor/severe/destroyed_or_flooded + WebM Capture  |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
| 3. 3D PINHOLE GEOREFERENCING & <=10m MPE (src/georeferencing/)              |
|    GNSS + Intrinsics + Yaw/Pitch/Roll -> ENU Ray-Ground Intersection        |
|    Haversine Verification vs. sample_data/ground_truth.json (<= 10.0 m)     |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
| 4. 5-AGENT SEQUENTIAL AI ORCHESTRATION (src/agents/)                        |
|    VisionAgent -> DamageAgent -> SpatialAgent -> PrioritizationAgent ->     |
|    ResourceCommanderAgent (Gemini 3.8 / 3.5 / 2.5 Flash + Demo Fallback)    |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
| 5. TACTICAL MAP & GIS EXPORT (src/ui/ & src/export/)                        |
|    Leaflet + OSM + Google Maps Directions | RFC 7946 GeoJSON & Safe CSV     |
+-----------------------------------------------------------------------------+
```

### Mermaid Flow

```mermaid
flowchart LR
    EO["Multi-Temporal & Multisource Ingestion\n(UAV RGB, Cartosat Optical, EOS-04 SAR, HySIS)"] --> Vision["Edge UAV Video + MediaPipe Vision\n(2-5 FPS Throttled + WebM Export)"]
    Vision --> Damage["Damage Assessment\n(intact / minor / severe / destroyed_or_flooded)"]
    Damage --> Georef["3D Pinhole Georeferencing & <=10m MPE\n(Ray-Ground ENU + Haversine vs GCPs)"]
    Georef --> Agents["5-Agent Sequential AI Pipeline\n(Vision -> Damage -> Spatial -> Priority -> Commander)"]
    Agents --> Map["Interactive Leaflet + OSM Map\n& Google Maps Directions"]
    Agents --> Export["RFC 7946 GeoJSON & Safe CSV\n+ Firestore / Local Snapshot"]
```

## Google Services Integration (Zero-Bloat)

1. **Gemini API (`@google/genai` + Bounded REST Fallback)**: Supports `gemini-3.8-flash`, `gemini-3.5-flash`, `gemini-3.5-flash-lite`, and `gemini-2.5-flash` via runtime `sessionStorage` Settings modal or `VITE_GEMINI_API_KEY`, with automatic Demo Mode fallback and mission-hash caching.
2. **Google MediaPipe Tasks Vision (`@mediapipe/tasks-vision`)**: On-device browser object detection (`person`, `car`, `truck`, `boat`) with GPU/CPU delegate telemetry and offline edge-simulation fallback.
3. **Firebase Hosting & Optional Cloud Firestore (`firebase.json`, `src/services/firebaseService.ts`)**: Environment/session-driven Firebase config with graceful fallback to `localStorage` / in-memory persistence.
4. **Leaflet + OpenStreetMap + Google Maps Directions**: Zero-key OSM tile rendering paired with safe Google Maps Directions deep-links for every rescue allocation.
5. **Google Cloud Run Deployment**: Multi-stage `Dockerfile` + `nginx.conf` listening on port `8080`.

## ISRO Earth Observation (DMSP) Linkage

| Platform / Sensor | Spectral & Spatial Spec | Operational Role in Quick Rescue |
| :--- | :--- | :--- |
| **Tactical Quad-UAV** | RGB (400–700 nm), `0.08–0.10 m` | Edge MediaPipe person/vehicle detection & sub-10m pinhole georeferencing |
| **Cartosat-2S / 3 (IRS)** | PAN (`0.25–0.65 m`) + MX | Pre-event vs. post-event building footprint & road washout change detection |
| **EOS-04 (RISAT-1A)** | C-Band SAR (`5.4 GHz`, `1–3 m`) | All-weather, cloud-penetrating standing water & flood extent extraction |
| **HySIS** | 55 VNIR + 256 SWIR (`30 m`) | Floodwater turbidity, sewage/industrial plume contamination & soil saturation |

## 1-to-1 Problem Statement Traceability Table

| # | ISRO Deliverable / Requirement | Exact Implementation File Path(s) | Verification |
| :--- | :--- | :--- | :--- |
| 1 | Multi-temporal (before/after) & multisource ingestion (UAV, optical, SAR, hyperspectral) | `src/ingestion/multisourceIngestion.ts`, `src/ui/IngestionPanel.tsx` | `tests/ingestion.test.ts` |
| 2 | Object detection (`person`, `vehicle`, `building`, `affected_area`) | `src/vision/mediapipeDetector.ts` | Browser MediaPipe + edge fallback |
| 3 | Edge-optimized onboard UAV/camera video pipeline (2–5 FPS, WebM recording) | `src/vision/videoPipeline.ts`, `src/hooks/useCameraStream.ts`, `src/ui/VideoPipelinePanel.tsx`, `src/ui/EdgeTelemetryHud.tsx` | Live canvas HUD & WebM export |
| 4 | Infrastructure damage assessment (`intact`, `minor`, `severe`, `destroyed_or_flooded`) | `src/vision/damageAssessment.ts`, `src/ingestion/multisourceIngestion.ts` | `tests/ingestion.test.ts` |
| 5 | Real-world pinhole georeferencing (GNSS + camera intrinsics + orientation) | `src/georeferencing/georeferencer.ts` | `tests/georeferencer.test.ts` |
| 6 | <= 10m Mean Positional Error (MPE) Haversine evaluation | `src/georeferencing/accuracyEvaluator.ts`, `sample_data/ground_truth.json`, `src/ui/GeoreferencingPanel.tsx` | `tests/georeferencer.test.ts` |
| 7 | Geospatial context layers & live Open-Meteo / NASA EONET telemetry | `src/data/chennaiGeospatial.ts`, `src/data/presets/*.ts`, `src/services/openMeteoClient.ts`, `src/services/eonetClient.ts`, `src/data/liveMissionBuilder.ts` | `tests/liveTelemetry.test.ts` |
| 8 | 5 specialized sequential Agentic AI agents with JSON envelopes | `src/agents/visionAgent.ts`, `src/agents/damageAgent.ts`, `src/agents/spatialAgent.ts`, `src/agents/prioritizationAgent.ts`, `src/agents/resourceCommanderAgent.ts`, `src/agents/orchestrator.ts` | `tests/agents.test.ts` |
| 9 | Explainable emergency resource & safe route planning | `src/agents/resourceCommanderAgent.ts`, `src/ui/RescueAllocationCard.tsx`, `src/ui/AgentCommandPanel.tsx` | `tests/agents.test.ts` |
| 10 | Post-mission interactive map synchronized with video timeline | `src/ui/MissionMap.tsx`, `src/ui/map/mapLayerRenderer.ts` | `tests/accessibility.test.tsx` |
| 11 | RFC 7946 GeoJSON & formula-injection-safe CSV export | `src/export/exporters.ts`, `src/ui/ExportPanel.tsx` | `tests/exporters.test.ts` |
| 12 | Security, runtime key manager, WCAG AA accessibility & scroll animations | `src/utils/security.ts`, `src/services/runtimeKeyStore.ts`, `src/services/keyFileParser.ts`, `src/ui/SettingsModal.tsx`, `src/ui/HeaderNavBar.tsx`, `src/hooks/useScrollReveal.ts` | `tests/security.test.ts`, `tests/brandingAndSettings.test.tsx`, `tests/accessibility.test.tsx` |

## Local Setup & Verification

```bash
cp .env.example .env
npm install
npm run typecheck
npm test
npm run lint
npm run build
npm run dev
```

## Deployment

### Firebase Hosting
```bash
npm run build
npx firebase deploy --only hosting
```

### Google Cloud Run
```bash
gcloud builds submit --tag gcr.io/<PROJECT_ID>/quick-rescue-dmsp
gcloud run deploy quick-rescue-dmsp \
  --image gcr.io/<PROJECT_ID>/quick-rescue-dmsp \
  --platform managed \
  --port 8080 \
  --allow-unauthenticated
```

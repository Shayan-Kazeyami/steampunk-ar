# R9C V5 camera-off development review

This working snapshot loads all seven walls with the V5 model and its external animation sidecar. The [issue ledger](./OPEN-ISSUES.md) records the remaining Garage mechanisms, smoke, material work and Narrow corner checks.

Run this command from the repository root.

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Open [the local working review](http://127.0.0.1:8765/dev/r9c-v5-runtime/) and select **Open 3D preview**, then **Load R10 3D preview**. The [GLB specifications](./latest-glb-specs.json) list the geometry, sidecar and clock assets. This working branch is served locally and has no GitHub Pages deployment.

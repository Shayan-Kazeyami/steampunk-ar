# R12 working 3D preview

This working snapshot loads all seven walls with the V5 geometry and external animation. It includes rear depth coverage for House and Driveway. The default Garage rendering uses the verified R11 depth behavior while the expanded Garage coverage is checked. The [issue ledger](./OPEN-ISSUES.md) tracks that work.

Run this command from the repository root.

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Open [the working review](http://127.0.0.1:8765/dev/r9c-v5-runtime/) and select **Open 3D preview**, then **Load R10 3D preview**. The [GLB specifications](./latest-glb-specs.json) list the geometry, animation sidecar, and clock. This working branch runs locally.
